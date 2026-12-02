import Phaser from 'phaser';
import { MapKey, SoundKey, TextureKey, TILESET_NAME } from '../assets';
import { classFromUrl } from '../data/classes';
import { createEnemy, isEnemyId } from '../entities/enemies';
import { EnemyEvent, type Enemy } from '../entities/enemies/Enemy';
import { Player, PlayerEvent } from '../entities/Player';
import { Projectile, type ProjectileLaunch } from '../entities/Projectile';
import { GameEvent } from '../events';
import { playSfx } from '../systems/audio';
import { calculateDamage } from '../systems/combat';
import { InputMap } from '../systems/InputMap';
import { showDamageNumber } from '../ui/damageNumbers';
import { distance, type Vec2 } from '../utils/vector';

const CAMERA_LERP = 0.12;
const HITSTOP_PLAYER_MS = 70;
const MAX_PROJECTILES = 64;
/** Respawned enemies wait if the player is standing near their spawn. */
const RESPAWN_MIN_PLAYER_DISTANCE = 120;
const DEATH_FADE_MS = 600;
const ENEMY_DEATH_TINTS = [0x6cc04a, 0x8a8f9e, 0xd4f5b0, 0xc8ccd6];
const EXPLOSION_TINTS = [0xff7a2a, 0xffd75e, 0xb8321c];

/** The playable map: player, enemies, projectiles, collisions and combat resolution. */
export class WorldScene extends Phaser.Scene {
  private player!: Player;
  private controls!: InputMap;
  private enemies: Enemy[] = [];
  private projectiles!: Phaser.Physics.Arcade.Group;
  private trail!: Phaser.GameObjects.Particles.ParticleEmitter;
  private spawnPoint: Vec2 = { x: 0, y: 0 };
  private frozenUntil = 0;

  constructor() {
    super('World');
  }

  create(): void {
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
    this.player = new Player(this, this.spawnPoint.x, this.spawnPoint.y, classFromUrl());
    this.enemies = this.createEnemies(map);
    this.projectiles = this.physics.add.group({
      classType: Projectile,
      maxSize: MAX_PROJECTILES,
      runChildUpdate: false,
    });
    this.trail = this.add.particles(0, 0, TextureKey.Pixel, {
      lifespan: 220,
      scale: { start: 0.8, end: 0 },
      alpha: { start: 0.8, end: 0 },
      emitting: false,
    });
    this.trail.setDepth(Number.MAX_SAFE_INTEGER / 2 - 1);

    // Walking is blocked by water and obstacles; projectiles fly over water but not through trees.
    this.physics.add.collider(this.player, [ground, obstacles]);
    this.physics.add.collider(this.enemies, [ground, obstacles]);
    this.physics.add.collider(this.enemies, this.enemies);
    // Phaser may pass collision pairs in either order (sprite-vs-group swaps them),
    // so identify the projectile by type rather than by argument position.
    this.physics.add.collider(this.projectiles, obstacles, (a, b) => {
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

    this.cameras.main
      .setBounds(0, 0, map.widthInPixels, map.heightInPixels)
      .startFollow(this.player, true, CAMERA_LERP, CAMERA_LERP);
    this.input.setDefaultCursor('crosshair');

    this.player.on(PlayerEvent.Fire, this.fireProjectile, this);
    this.player.on(PlayerEvent.Hurt, this.handlePlayerHurt, this);
    this.player.on(PlayerEvent.Died, this.handlePlayerDeath, this);
    this.player.on(PlayerEvent.Sound, (key: SoundKey) => playSfx(this, key, 0.35));

    this.scene.launch('Hud');
    this.events.on(Phaser.Scenes.Events.RESUME, () => this.controls.reset());
  }

  override update(time: number, delta: number): void {
    if (time < this.frozenUntil) return;
    if (this.physics.world.isPaused) this.unfreeze();

    this.controls.update();
    this.player.update(time, delta, this.controls);
    const target = this.player.isAlive ? this.player.body.center : null;
    for (const enemy of this.enemies) enemy.update(time, target);
    this.updateProjectiles();

    this.game.events.emit(GameEvent.PlayerStatus, this.player.status(time));
  }

  private findSpawnPoint(map: Phaser.Tilemaps.Tilemap): Vec2 {
    const spawn = map.findObject('Objects', (obj) => obj.name === 'player-spawn');
    if (!spawn || spawn.x === undefined || spawn.y === undefined) {
      throw new Error('Map has no "player-spawn" object');
    }
    return { x: spawn.x, y: spawn.y };
  }

  private createEnemies(map: Phaser.Tilemaps.Tilemap): Enemy[] {
    const enemyObjects = map.filterObjects('Objects', (obj) => obj.type === 'enemy') ?? [];
    return enemyObjects.flatMap((obj) => {
      const props = (obj.properties ?? []) as { name: string; value: unknown }[];
      const id = props.find((p) => p.name === 'enemyId')?.value;
      if (!isEnemyId(id)) {
        console.warn(`Skipping enemy object ${obj.id}: unknown enemyId`, id);
        return [];
      }
      const enemy = createEnemy(id, this, obj.x ?? 0, obj.y ?? 0);
      enemy.on(EnemyEvent.Died, this.handleEnemyDeath, this);
      return [enemy];
    });
  }

  // --- Projectiles -------------------------------------------------------------------------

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
    const damage = calculateDamage({ power: def.power, multiplier: projectile.multiplier });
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

    const ring = this.add
      .image(x, y, TextureKey.Ring)
      .setTint(0xff9a3c)
      .setDepth(Number.MAX_SAFE_INTEGER / 2)
      .setScale(0.1);
    this.tweens.add({
      targets: ring,
      scale: (explosion.radius * 2) / ring.width,
      alpha: { from: 1, to: 0 },
      duration: 260,
      ease: 'Cubic.Out',
      onComplete: () => ring.destroy(),
    });
    this.burst(x, y, EXPLOSION_TINTS, 22);
    this.cameras.main.shake(140, 0.006);
    playSfx(this, SoundKey.Explosion, 0.45);

    const damage = calculateDamage({ power: explosion.power, multiplier: projectile.multiplier });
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
    const damage = calculateDamage({ power: enemy.def.contactDamage });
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
    this.time.delayedCall(800, () => {
      this.cameras.main.fadeOut(DEATH_FADE_MS, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.respawnPlayer();
      });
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

  // --- Enemy death and respawn ----------------------------------------------------------------

  private handleEnemyDeath(enemy: Enemy): void {
    this.burst(enemy.x, enemy.y, ENEMY_DEATH_TINTS, 14);
    playSfx(this, SoundKey.EnemyDie, 0.4);
    this.scheduleRespawn(enemy, enemy.def.respawnSeconds * 1000);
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
