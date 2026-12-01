import Phaser from 'phaser';
import { MapKey, TextureKey, TILESET_NAME } from '../assets';
import { Player, PlayerEvent, type AttackInfo } from '../entities/Player';
import { EnemyEvent } from '../entities/enemies/Enemy';
import type { Enemy } from '../entities/enemies/Enemy';
import { createEnemy, isEnemyId } from '../entities/enemies';
import { GameEvent } from '../events';
import { calculateDamage } from '../systems/combat';
import type { Health } from '../systems/Health';
import { InputMap } from '../systems/InputMap';
import type { Vec2 } from '../utils/vector';

const CAMERA_LERP = 0.12;
/** Brief freeze on impact. Makes hits feel heavy. */
const HITSTOP_ENEMY_MS = 45;
const HITSTOP_PLAYER_MS = 70;
/** Respawned enemies wait if the player is standing near their spawn. */
const RESPAWN_MIN_PLAYER_DISTANCE = 120;
const DEATH_FADE_MS = 600;

/** The playable map: player, enemies, collisions and combat resolution. */
export class WorldScene extends Phaser.Scene {
  private player!: Player;
  private controls!: InputMap;
  private enemies: Enemy[] = [];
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
    this.player = new Player(this, this.spawnPoint.x, this.spawnPoint.y);
    this.enemies = this.createEnemies(map);

    const solidLayers = [ground, obstacles];
    this.physics.add.collider(this.player, solidLayers);
    this.physics.add.collider(this.enemies, solidLayers);
    this.physics.add.collider(this.enemies, this.enemies);
    this.physics.add.overlap(this.player, this.enemies, (_player, enemy) => {
      this.handleContact(enemy as Enemy);
    });

    this.cameras.main
      .setBounds(0, 0, map.widthInPixels, map.heightInPixels)
      .startFollow(this.player, true, CAMERA_LERP, CAMERA_LERP);

    this.player.on(PlayerEvent.Attack, this.handlePlayerAttack, this);
    this.player.on(PlayerEvent.HealthChanged, this.broadcastHealth, this);
    this.player.on(PlayerEvent.Hurt, this.handlePlayerHurt, this);
    this.player.on(PlayerEvent.Died, this.handlePlayerDeath, this);

    this.scene.launch('Hud');
    // Defer so the HUD has finished create() and is listening.
    this.time.delayedCall(0, () => this.broadcastHealth(this.player.health));

    this.events.on(Phaser.Scenes.Events.RESUME, () => this.controls.reset());
  }

  override update(time: number): void {
    if (time < this.frozenUntil) return;
    if (this.physics.world.isPaused) this.unfreeze();

    this.controls.update();
    this.player.update(time, this.controls);
    const target = this.player.isAlive ? this.player.body.center : null;
    for (const enemy of this.enemies) enemy.update(time, target);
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

  private handlePlayerAttack(attack: AttackInfo): void {
    this.showSlash(attack);

    let hitSomething = false;
    for (const enemy of this.enemies) {
      if (enemy.isDead) continue;
      const centre = enemy.body.center;
      const distance = Phaser.Math.Distance.Between(attack.x, attack.y, centre.x, centre.y);
      // Add half the enemy's size so grazing hits count.
      if (distance > attack.radius + enemy.body.halfWidth) continue;

      const damage = calculateDamage({ power: attack.power });
      if (enemy.takeHit(this.time.now, damage, this.player, 190)) hitSomething = true;
    }

    if (hitSomething) {
      this.freeze(HITSTOP_ENEMY_MS);
      this.cameras.main.shake(80, 0.004);
    }
  }

  private handleContact(enemy: Enemy): void {
    if (!enemy.canDealContactDamage) return;
    const damage = calculateDamage({ power: enemy.def.contactDamage });
    this.player.takeHit(this.time.now, damage, enemy);
  }

  private handlePlayerHurt(): void {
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
    this.cameras.main.fadeIn(DEATH_FADE_MS, 0, 0, 0);
    this.game.events.emit(GameEvent.PlayerRespawned);
  }

  private handleEnemyDeath(enemy: Enemy): void {
    this.burst(enemy.x, enemy.y, [0x6cc04a, 0x4f9a36, 0xd4f5b0]);
    this.scheduleRespawn(enemy, enemy.def.respawnSeconds * 1000);
  }

  private scheduleRespawn(enemy: Enemy, delayMs: number): void {
    this.time.delayedCall(delayMs, () => {
      if (!enemy.isDead) return; // Already respawned, e.g. by the player dying.
      const playerNear =
        Phaser.Math.Distance.BetweenPoints(this.player, enemy.home) < RESPAWN_MIN_PLAYER_DISTANCE;
      if (playerNear) this.scheduleRespawn(enemy, 2000);
      else enemy.respawn(this.time.now);
    });
  }

  private showSlash(attack: AttackInfo): void {
    const slash = this.add
      .image(attack.x, attack.y, TextureKey.Slash)
      .setRotation(Math.atan2(attack.direction.y, attack.direction.x))
      .setDepth(this.player.depth + 1)
      .setScale(0.8);
    this.tweens.add({
      targets: slash,
      alpha: 0,
      scale: 1.15,
      duration: 160,
      onComplete: () => slash.destroy(),
    });
  }

  private burst(x: number, y: number, tints: number[]): void {
    const emitter = this.add.particles(0, 0, TextureKey.Pixel, {
      speed: { min: 30, max: 110 },
      lifespan: { min: 250, max: 450 },
      scale: { start: 1, end: 0 },
      tint: tints,
      emitting: false,
    });
    emitter.setDepth(y + 1);
    emitter.explode(14, x, y);
    this.time.delayedCall(600, () => emitter.destroy());
  }

  /** Hitstop: pause physics and animations for a few frames. */
  private freeze(durationMs: number): void {
    this.frozenUntil = Math.max(this.frozenUntil, this.time.now + durationMs);
    this.physics.world.pause();
    this.anims.pauseAll();
  }

  private unfreeze(): void {
    this.physics.world.resume();
    this.anims.resumeAll();
  }

  private broadcastHealth(health: Health): void {
    this.game.events.emit(GameEvent.PlayerHealthChanged, health.current, health.max);
  }
}
