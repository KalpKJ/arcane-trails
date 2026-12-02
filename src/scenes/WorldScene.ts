import Phaser from 'phaser';
import { MapKey, SoundKey, TextureKey, TILESET_NAME } from '../assets';
import { CLASSES, type ClassId } from '../data/classes';
import { getItem, isItemId, type ItemId } from '../data/items';
import { Chest } from '../entities/Chest';
import { createEnemy, isEnemyId } from '../entities/enemies';
import { EnemyEvent, type Enemy } from '../entities/enemies/Enemy';
import { Pickup, type PickupContents } from '../entities/Pickup';
import { Player, PlayerEvent } from '../entities/Player';
import { Projectile, type ProjectileLaunch } from '../entities/Projectile';
import { GameEvent } from '../events';
import { playSfx } from '../systems/audio';
import { calculateDamage } from '../systems/combat';
import { InputMap } from '../systems/InputMap';
import { rollLoot } from '../systems/loot';
import { showDamageNumber } from '../ui/damageNumbers';
import { OUTLINE, TEXT } from '../ui/text';
import { distance, type Vec2 } from '../utils/vector';

export interface WorldSceneData {
  classId?: ClassId;
}

const CAMERA_LERP = 0.12;
const HITSTOP_PLAYER_MS = 70;
const MAX_PROJECTILES = 64;
/** Respawned enemies wait if the player is standing near their spawn. */
const RESPAWN_MIN_PLAYER_DISTANCE = 120;
const DEATH_FADE_MS = 600;
/** How close the player must be to a chest to open it. */
const INTERACT_RANGE = 22;
/** Gold drops are split into at most this many coins. */
const MAX_COINS_PER_DROP = 5;
const ENEMY_DEATH_TINTS = [0x6cc04a, 0x8a8f9e, 0xd4f5b0, 0xc8ccd6];
const EXPLOSION_TINTS = [0xff7a2a, 0xffd75e, 0xb8321c];
const LEVEL_UP_TINTS = [0xffd75e, 0xfff2a8, 0xe8c46a];
const TOP_DEPTH = Number.MAX_SAFE_INTEGER / 2;

/** The playable map: player, enemies, projectiles, loot, collisions and combat resolution. */
export class WorldScene extends Phaser.Scene {
  private player!: Player;
  private controls!: InputMap;
  private enemies: Enemy[] = [];
  private chests: Chest[] = [];
  private projectiles!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private satchel: Pickup | null = null;
  private interactPrompt!: Phaser.GameObjects.Text;
  private trail!: Phaser.GameObjects.Particles.ParticleEmitter;
  private spawnPoint: Vec2 = { x: 0, y: 0 };
  private frozenUntil = 0;

  constructor() {
    super('World');
  }

  create(data: WorldSceneData): void {
    const classDef = CLASSES[data.classId ?? 'arcanist'];
    const map = this.make.tilemap({ key: MapKey.TestMeadow });
    const tileset = map.addTilesetImage(TILESET_NAME, TextureKey.Tiles);
    if (!tileset) throw new Error(`Tileset "${TILESET_NAME}" not found in map`);

    const ground = map.createLayer('Ground', tileset);
    const obstacles = map.createLayer('Obstacles', tileset);
    if (!ground || !obstacles) throw new Error('Map is missing the Ground or Obstacles layer');
    ground.setCollisionByProperty({ collides: true });
    obstacles.setCollisionByProperty({ collides: true });

    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

    this.spawnPoint = this.findSpawnPoint(map);
    this.controls = new InputMap(this);
    this.player = new Player(this, this.spawnPoint.x, this.spawnPoint.y, classDef);
    this.enemies = this.createEnemies(map);
    this.chests = this.createChests(map);
    this.satchel = null;
    this.frozenUntil = 0;
    this.projectiles = this.physics.add.group({
      classType: Projectile,
      maxSize: MAX_PROJECTILES,
      runChildUpdate: false,
    });
    this.pickups = this.physics.add.group();
    this.trail = this.add.particles(0, 0, TextureKey.Pixel, {
      lifespan: 220,
      scale: { start: 0.8, end: 0 },
      alpha: { start: 0.8, end: 0 },
      emitting: false,
    });
    this.trail.setDepth(TOP_DEPTH - 1);
    this.interactPrompt = this.add
      .text(0, 0, 'E', { ...TEXT.small, ...OUTLINE, color: '#ffd75e' })
      .setOrigin(0.5, 1)
      .setDepth(TOP_DEPTH)
      .setVisible(false);

    // Walking is blocked by water and obstacles; projectiles fly over water but not through trees.
    const walls = [ground, obstacles];
    this.physics.add.collider(this.player, [...walls, ...this.chests]);
    this.physics.add.collider(this.enemies, [...walls, ...this.chests]);
    this.physics.add.collider(this.enemies, this.enemies);
    this.physics.add.collider(this.pickups, walls);
    // Phaser may pass collision pairs in either order (sprite-vs-group swaps them),
    // so identify objects by type rather than by argument position.
    this.physics.add.collider(this.projectiles, [obstacles, ...this.chests], (a, b) => {
      const projectile = a instanceof Projectile ? a : b;
      if (projectile instanceof Projectile) this.endProjectile(projectile);
    });
    this.physics.add.overlap(this.projectiles, this.enemies, (a, b) => {
      const [projectile, enemy] = a instanceof Projectile ? [a, b] : [b, a];
      this.handleProjectileHit(projectile as Projectile, enemy as Enemy);
    });
    this.physics.add.overlap(this.player, this.enemies, (_player, enemy) => {
      this.handleContact(enemy as Enemy);
    });
    this.physics.add.overlap(this.player, this.pickups, (a, b) => {
      const pickup = a instanceof Pickup ? a : b;
      if (pickup instanceof Pickup) this.collect(pickup);
    });

    this.cameras.main
      .setBounds(0, 0, map.widthInPixels, map.heightInPixels)
      .startFollow(this.player, true, CAMERA_LERP, CAMERA_LERP)
      .fadeIn(400, 0, 0, 0);
    this.input.setDefaultCursor('crosshair');

    this.player.on(PlayerEvent.Fire, this.fireProjectile, this);
    this.player.on(PlayerEvent.Hurt, this.handlePlayerHurt, this);
    this.player.on(PlayerEvent.Died, this.handlePlayerDeath, this);
    this.player.on(PlayerEvent.LevelUp, this.handleLevelUp, this);
    this.player.on(PlayerEvent.Sound, (key: SoundKey) => playSfx(this, key, 0.35));

    this.scene.launch('Hud');
    this.events.on(Phaser.Scenes.Events.RESUME, () => this.controls.reset());
  }

  override update(time: number, delta: number): void {
    if (time < this.frozenUntil) return;
    if (this.physics.world.isPaused) this.unfreeze();

    this.controls.update();
    if (this.controls.justPressed('inventory') && this.player.isAlive) {
      this.openInventory();
      return;
    }

    this.player.update(time, delta, this.controls);
    const target = this.player.isAlive ? this.player.body.center : null;
    for (const enemy of this.enemies) enemy.update(time, target);
    for (const pickup of this.pickups.getChildren()) {
      (pickup as Pickup).update(time, this.player);
    }
    this.updateProjectiles();
    this.updateInteraction();

    this.game.events.emit(GameEvent.PlayerStatus, this.player.status(time));
  }

  /** Shared by the inventory screen so it can show stats and equip items. */
  getPlayer(): Player {
    return this.player;
  }

  private openInventory(): void {
    this.player.setVelocity(0, 0);
    this.scene.pause();
    this.scene.launch('Inventory');
  }

  // --- Map objects ----------------------------------------------------------------------------

  private findSpawnPoint(map: Phaser.Tilemaps.Tilemap): Vec2 {
    const spawn = map.findObject('Objects', (obj) => obj.name === 'player-spawn');
    if (!spawn || spawn.x === undefined || spawn.y === undefined) {
      throw new Error('Map has no "player-spawn" object');
    }
    return { x: spawn.x, y: spawn.y };
  }

  private createEnemies(map: Phaser.Tilemaps.Tilemap): Enemy[] {
    return this.objectsOfType(map, 'enemy').flatMap((obj) => {
      const id = property(obj, 'enemyId');
      if (!isEnemyId(id)) {
        console.warn(`Skipping enemy object ${obj.id}: unknown enemyId`, id);
        return [];
      }
      const enemy = createEnemy(id, this, obj.x ?? 0, obj.y ?? 0);
      enemy.on(EnemyEvent.Died, this.handleEnemyDeath, this);
      return [enemy];
    });
  }

  private createChests(map: Phaser.Tilemaps.Tilemap): Chest[] {
    return this.objectsOfType(map, 'chest').map((obj) => {
      const itemId = property(obj, 'itemId');
      const gold = property(obj, 'gold');
      if (itemId !== undefined && !isItemId(itemId)) {
        console.warn(`Chest ${obj.id} has unknown itemId`, itemId);
      }
      return new Chest(this, obj.x ?? 0, obj.y ?? 0, {
        itemId: isItemId(itemId) ? itemId : null,
        gold: typeof gold === 'number' ? gold : 0,
      });
    });
  }

  private objectsOfType(map: Phaser.Tilemaps.Tilemap, type: string) {
    return map.filterObjects('Objects', (obj) => obj.type === type) ?? [];
  }

  // --- Interaction ----------------------------------------------------------------------------

  private updateInteraction(): void {
    const chest = this.player.isAlive ? this.nearestClosedChest() : null;
    this.interactPrompt.setVisible(chest !== null);
    if (!chest) return;

    this.interactPrompt.setPosition(chest.x, chest.y - 9 + Math.sin(this.time.now / 150));
    if (this.controls.justPressed('interact')) this.openChest(chest);
  }

  private nearestClosedChest(): Chest | null {
    const feet = this.player.body.center;
    let best: Chest | null = null;
    let bestDistance = INTERACT_RANGE;
    for (const chest of this.chests) {
      const d = distance(feet, chest.body.center);
      if (!chest.isOpen && d < bestDistance) {
        best = chest;
        bestDistance = d;
      }
    }
    return best;
  }

  private openChest(chest: Chest): void {
    const contents = chest.open();
    if (!contents) return;
    playSfx(this, SoundKey.ChestOpen, 0.5);
    this.burst(chest.x, chest.y - 4, LEVEL_UP_TINTS, 10);
    this.dropLoot(chest.x, chest.y + 6, contents.gold, contents.itemId ? [contents.itemId] : []);
  }

  // --- Loot -----------------------------------------------------------------------------------

  private dropLoot(x: number, y: number, gold: number, items: ItemId[]): void {
    if (gold > 0) {
      const coins = Math.min(MAX_COINS_PER_DROP, gold);
      for (let i = 0; i < coins; i++) {
        // Spread the total over the coins; the first ones take the remainder.
        const amount = Math.floor(gold / coins) + (i < gold % coins ? 1 : 0);
        this.spawnPickup(x, y, { kind: 'gold', amount });
      }
    }
    for (const id of items) this.spawnPickup(x, y, { kind: 'item', id });
  }

  private spawnPickup(x: number, y: number, contents: PickupContents): Pickup {
    const pickup = new Pickup(this, x, y, contents);
    // Add to the group before popping: adding to a physics group resets velocity.
    this.pickups.add(pickup);
    pickup.popOut();
    return pickup;
  }

  private collect(pickup: Pickup): void {
    if (!pickup.canBeCollected || !this.player.isAlive) return;
    const { contents } = pickup;
    switch (contents.kind) {
      case 'gold':
        this.player.inventory.addGold(contents.amount);
        playSfx(this, SoundKey.Coin, 0.25);
        break;
      case 'satchel':
        this.player.inventory.addGold(contents.amount);
        this.satchel = null;
        playSfx(this, SoundKey.ItemPickup, 0.4);
        this.toast(`Recovered ${contents.amount} gold`, '#ffd75e');
        break;
      case 'item': {
        this.player.inventory.add(contents.id);
        playSfx(this, SoundKey.ItemPickup, 0.4);
        const item = getItem(contents.id);
        const usable = this.player.inventory.canEquip(contents.id).ok;
        this.toast(`Found ${item.name}${usable ? ' - press I to equip' : ''}`, '#9fe8ff');
        break;
      }
    }
    pickup.destroy();
  }

  // --- Projectiles ----------------------------------------------------------------------------

  private fireProjectile(launch: ProjectileLaunch): void {
    const projectile = this.projectiles.get(launch.x, launch.y) as Projectile | null;
    if (!projectile) return; // Pool exhausted; dropping one shot is better than a crash.
    projectile.launch(launch);
    playSfx(this, launch.def.sound, 0.3);
  }

  private updateProjectiles(): void {
    for (const child of this.projectiles.getChildren()) {
      const projectile = child as Projectile;
      if (!projectile.active) continue;
      if (projectile.hasReachedRange) {
        this.endProjectile(projectile);
        continue;
      }
      const tint = projectile.def.trailTint;
      if (tint !== undefined) {
        this.trail.particleTint = tint;
        this.trail.emitParticleAt(projectile.x, projectile.y, 1);
      }
    }
  }

  private handleProjectileHit(projectile: Projectile, enemy: Enemy): void {
    if (!projectile.active || enemy.isDead || !projectile.registerHit(enemy)) return;

    const { def } = projectile;
    if (def.explosion) {
      this.endProjectile(projectile);
      return;
    }

    // Knock the enemy along the projectile's flight direction.
    const source = {
      x: enemy.x - projectile.direction.x * 10,
      y: enemy.y - projectile.direction.y * 10,
    };
    const damage = calculateDamage({
      power: def.power + projectile.bonusPower,
      multiplier: projectile.multiplier,
    });
    if (enemy.takeHit(this.time.now, damage, source, def.knockback)) {
      showDamageNumber(this, enemy.x, enemy.y, damage, projectile.crit ? 'crit' : 'normal');
      this.sparks(projectile.x, projectile.y, def.trailTint ?? 0xf2ead3);
      playSfx(this, SoundKey.Hit, 0.3);
      this.freeze(def.hitstopMs);
    }

    if (!def.pierce) projectile.stop();
  }

  /** Projectile hit a wall, reached max range, or (if explosive) hit an enemy. */
  private endProjectile(projectile: Projectile): void {
    if (!projectile.active) return;
    const { def } = projectile;
    if (def.explosion) this.explode(projectile.x, projectile.y, projectile);
    else this.sparks(projectile.x, projectile.y, def.trailTint ?? 0xd8d0b8, 4);
    projectile.stop();
  }

  private explode(x: number, y: number, projectile: Projectile): void {
    const { explosion } = projectile.def;
    if (!explosion) return;

    this.ring(x, y, 0xff9a3c, explosion.radius * 2, 260);
    this.burst(x, y, EXPLOSION_TINTS, 22);
    this.cameras.main.shake(140, 0.006);
    playSfx(this, SoundKey.Explosion, 0.45);

    const damage = calculateDamage({
      power: explosion.power + projectile.bonusPower,
      multiplier: projectile.multiplier,
    });
    let hitAny = false;
    for (const enemy of this.enemies) {
      if (enemy.isDead) continue;
      if (distance({ x, y }, enemy.body.center) > explosion.radius + enemy.body.halfWidth) continue;
      if (enemy.takeHit(this.time.now, damage, { x, y }, explosion.knockback)) {
        showDamageNumber(this, enemy.x, enemy.y, damage, projectile.crit ? 'crit' : 'normal');
        hitAny = true;
      }
    }
    if (hitAny) this.freeze(projectile.def.hitstopMs);
  }

  // --- Damage to the player -------------------------------------------------------------------

  private handleContact(enemy: Enemy): void {
    if (!enemy.canDealContactDamage) return;
    const damage = calculateDamage({
      power: enemy.def.contactDamage,
      defense: this.player.stats.defense,
    });
    this.player.takeHit(this.time.now, damage, enemy);
  }

  private handlePlayerHurt(damage: number): void {
    showDamageNumber(this, this.player.x, this.player.y, damage, 'player');
    playSfx(this, SoundKey.PlayerHurt, 0.5);
    this.freeze(HITSTOP_PLAYER_MS);
    this.cameras.main.shake(140, 0.008);
    this.cameras.main.flash(120, 140, 30, 30);
  }

  private handlePlayerDeath(): void {
    this.game.events.emit(GameEvent.PlayerDied);
    this.dropSatchel();
    this.time.delayedCall(800, () => {
      this.cameras.main.fadeOut(DEATH_FADE_MS, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.respawnPlayer();
      });
    });
  }

  /**
   * Part of the carried gold is left behind in a satchel where the player fell. Walking back
   * to it recovers the gold; dying again before then replaces it, losing the older satchel.
   */
  private dropSatchel(): void {
    const lost = this.player.inventory.dropGoldOnDeath();
    if (lost <= 0) return;
    this.satchel?.destroy();
    this.satchel = this.spawnPickup(this.player.x, this.player.y, {
      kind: 'satchel',
      amount: lost,
    });
    this.time.delayedCall(DEATH_FADE_MS + 900, () => {
      this.toast(`Dropped ${lost} gold - recover your satchel`, '#ffd75e');
    });
  }

  private respawnPlayer(): void {
    const now = this.time.now;
    this.player.respawn(now, this.spawnPoint.x, this.spawnPoint.y);
    // Reset the area so the player doesn't respawn into the fight that beat them.
    for (const enemy of this.enemies) enemy.respawn(now);
    for (const child of this.projectiles.getChildren()) (child as Projectile).stop();
    this.cameras.main.fadeIn(DEATH_FADE_MS, 0, 0, 0);
    this.game.events.emit(GameEvent.PlayerRespawned);
  }

  // --- Enemy death, rewards and respawn -------------------------------------------------------

  private handleEnemyDeath(enemy: Enemy): void {
    this.burst(enemy.x, enemy.y, ENEMY_DEATH_TINTS, 14);
    playSfx(this, SoundKey.EnemyDie, 0.4);

    const loot = rollLoot(enemy.def.loot);
    this.dropLoot(enemy.x, enemy.y, loot.gold, loot.items);
    this.player.gainXp(enemy.def.xp);

    this.scheduleRespawn(enemy, enemy.def.respawnSeconds * 1000);
  }

  private handleLevelUp(level: number): void {
    playSfx(this, SoundKey.LevelUp, 0.5);
    this.ring(this.player.x, this.player.y, 0xffd75e, 48, 500);
    this.burst(this.player.x, this.player.y, LEVEL_UP_TINTS, 24);
    this.game.events.emit(GameEvent.LevelUp, level);
  }

  private scheduleRespawn(enemy: Enemy, delayMs: number): void {
    this.time.delayedCall(delayMs, () => {
      if (!enemy.isDead) return; // Already respawned, e.g. by the player dying.
      const playerNear = distance(this.player, enemy.home) < RESPAWN_MIN_PLAYER_DISTANCE;
      if (playerNear) this.scheduleRespawn(enemy, 2000);
      else enemy.respawn(this.time.now);
    });
  }

  // --- Effects --------------------------------------------------------------------------------

  private toast(text: string, colour?: string): void {
    this.game.events.emit(GameEvent.Toast, text, colour);
  }

  private ring(x: number, y: number, tint: number, diameter: number, duration: number): void {
    const ring = this.add
      .image(x, y, TextureKey.Ring)
      .setTint(tint)
      .setDepth(TOP_DEPTH)
      .setScale(0.1);
    this.tweens.add({
      targets: ring,
      scale: diameter / ring.width,
      alpha: { from: 1, to: 0 },
      duration,
      ease: 'Cubic.Out',
      onComplete: () => ring.destroy(),
    });
  }

  private burst(x: number, y: number, tints: number[], count: number): void {
    const emitter = this.add.particles(0, 0, TextureKey.Pixel, {
      speed: { min: 30, max: 120 },
      lifespan: { min: 250, max: 450 },
      scale: { start: 1, end: 0 },
      tint: tints,
      emitting: false,
    });
    emitter.setDepth(y + 1);
    emitter.explode(count, x, y);
    this.time.delayedCall(600, () => emitter.destroy());
  }

  private sparks(x: number, y: number, tint: number, count = 6): void {
    this.burst(x, y, [tint, 0xffffff], count);
  }

  /** Hitstop: pause physics and animations for a few frames. */
  private freeze(durationMs: number): void {
    if (durationMs <= 0) return;
    this.frozenUntil = Math.max(this.frozenUntil, this.time.now + durationMs);
    this.physics.world.pause();
    this.anims.pauseAll();
  }

  private unfreeze(): void {
    this.physics.world.resume();
    this.anims.resumeAll();
  }
}

/** Reads a custom property set on a Tiled object. */
function property(obj: Phaser.Types.Tilemaps.TiledObject, name: string): unknown {
  const props = (obj.properties ?? []) as { name: string; value: unknown }[];
  return props.find((p) => p.name === name)?.value;
}
