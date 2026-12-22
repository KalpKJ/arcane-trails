import Phaser from 'phaser';
import type { EnemyDef } from '../../data/enemies';
import { Health } from '../../systems/Health';
import { normalize, type Vec2 } from '../../utils/vector';

export const EnemyEvent = {
  /** (enemy: Enemy) */
  Died: 'died',
} as const;

const HIT_FLASH_MS = 90;
const HURT_MS = 180;
/** How far an enemy may wander from its spawn before drifting back. */
const HOME_RADIUS = 48;

/**
 * Shared behaviour for every enemy: health, getting hit, dying, respawning and idle wandering.
 * Subclasses implement `think()` with their own AI while they are not stunned or dead.
 */
export abstract class Enemy<D extends EnemyDef = EnemyDef> extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly health: Health;
  readonly home: Vec2;

  private dead = false;
  private hurtUntil = 0;
  private wasHurt = false;
  private wanderUntil = 0;
  private chasing = false;

  protected constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly def: D,
  ) {
    super(scene, x, y, def.texture, 0);
    this.health = new Health(def.maxHp);
    this.home = { x, y };
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
  }

  get isDead(): boolean {
    return this.dead;
  }

  /** Enemies hurt on touch, except while reeling from a hit. */
  get canDealContactDamage(): boolean {
    return !this.dead && this.scene.time.now >= this.hurtUntil;
  }

  override update(time: number, target: Vec2 | null): void {
    if (this.dead) return;

    if (time < this.hurtUntil) {
      this.body.velocity.scale(0.88);
    } else {
      if (this.wasHurt) {
        this.wasHurt = false;
        this.onRecoveredFromHit(time);
      }
      this.think(time, target);
    }
    // Sort on the soles, as the player, villagers and scenery do. Sorting on the sprite's
    // centre put every enemy 10 to 30 px higher than it stood, so a tree rooted behind the
    // Ashen Howl was drawn over it, and a slime walking past an oak vanished into the crown.
    this.setDepth(this.body.bottom);
  }

  /** Returns true if the hit landed. */
  takeHit(time: number, damage: number, source: Vec2, knockback: number): boolean {
    if (this.dead || time < this.hurtUntil) return false;

    this.health.damage(damage);
    this.flashWhite();

    if (this.health.isDead) {
      this.dead = true;
      this.disableBody(true, true);
      this.emit(EnemyEvent.Died, this);
      return true;
    }

    const staggerMs = this.def.staggerMs ?? HURT_MS;
    if (staggerMs > 0) {
      const away = normalize({ x: this.x - source.x, y: this.y - source.y });
      this.setVelocity(away.x * knockback, away.y * knockback);
      this.hurtUntil = time + staggerMs;
      this.wasHurt = true;
    }
    // Being hit always alerts the enemy, even when shot from outside its aggro range.
    this.chasing = true;
    this.onHit(time);
    return true;
  }

  /** Bring the enemy back at its spawn point with full health. */
  respawn(time: number): void {
    this.health.reset();
    this.dead = false;
    this.hurtUntil = 0;
    this.wasHurt = false;
    this.chasing = false;
    this.enableBody(true, this.home.x, this.home.y, true, true);
    this.setTintMode(Phaser.TintModes.MULTIPLY).clearTint().setScale(1).setAlpha(0);
    this.scene.tweens.add({ targets: this, alpha: 1, duration: 400 });
    this.wanderUntil = time + 800;
    this.onRespawn(time);
  }

  /** AI for one frame. Not called while the enemy is dead or reeling from a hit. */
  protected abstract think(time: number, target: Vec2 | null): void;

  /** Called when a hit lands, so subclasses can cancel attacks and reset visuals. */
  protected onHit(_time: number): void {}

  /** Called on the first frame after hit stun ends. */
  protected onRecoveredFromHit(_time: number): void {}

  protected onRespawn(_time: number): void {}

  /**
   * Whether the enemy is currently after the player. Uses a larger range to give up than
   * to notice, so it doesn't flicker on and off at the edge.
   */
  protected updateAggro(target: Vec2 | null): boolean {
    if (!target) {
      this.chasing = false;
      return false;
    }
    const distance = Phaser.Math.Distance.BetweenPoints(this, target);
    this.chasing = distance < (this.chasing ? this.def.leashRange : this.def.aggroRange);
    return this.chasing;
  }

  /** Idle drifting around the spawn point. Call every frame while not chasing. */
  protected wander(time: number): void {
    if (time < this.wanderUntil) return;

    const awayFromHome = Phaser.Math.Distance.BetweenPoints(this, this.home) > HOME_RADIUS;
    if (!awayFromHome && Math.random() < 0.45) {
      this.setVelocity(0, 0);
      this.wanderUntil = time + Phaser.Math.Between(800, 1800);
      return;
    }
    const direction = awayFromHome
      ? normalize({ x: this.home.x - this.x, y: this.home.y - this.y })
      : normalize({ x: Math.random() - 0.5, y: Math.random() - 0.5 });
    this.setVelocity(direction.x * this.def.wanderSpeed, direction.y * this.def.wanderSpeed);
    this.wanderUntil = time + Phaser.Math.Between(900, 2000);
  }

  protected moveTowards(target: Vec2, speed: number): void {
    const direction = normalize({ x: target.x - this.x, y: target.y - this.y });
    this.setVelocity(direction.x * speed, direction.y * speed);
  }

  private flashWhite(): void {
    this.setTintMode(Phaser.TintModes.FILL).setTint(0xffffff);
    this.scene.time.delayedCall(HIT_FLASH_MS, () => {
      this.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
      this.onFlashEnded();
    });
  }

  /** Re-apply any state tint (e.g. a wind-up glow) after the hit flash clears it. */
  protected onFlashEnded(): void {}
}
