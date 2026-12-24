import { staggerFactor } from '../../systems/combatMotion';
import Phaser from 'phaser';
import type { Pathfinder } from '../../systems/pathfinding';
import type { EnemyDef } from '../../data/enemies';
import { Health } from '../../systems/Health';
import { normalize, type Vec2 } from '../../utils/vector';

export const EnemyEvent = {
  /** (enemy: Enemy) */
  Died: 'died',
  /** (enemy: Enemy) - it has called whatever is sleeping nearby. */
  Called: 'called',
} as const;

const HIT_FLASH_MS = 90;
const HURT_MS = 180;
/** How far an enemy may wander from its spawn before drifting back. */
const HOME_RADIUS = 48;
/** How long a creature that was called stays on the hunt, whatever the distance. */
const ROUSED_MS = 9000;

/** A rest that is never quite the same length, so the next attack cannot be counted in. */
export function uneven(ms: number): number {
  return ms * Phaser.Math.FloatBetween(0.75, 1.3);
}

/**
 * Shared behaviour for every enemy: health, getting hit, dying, respawning and idle wandering.
 * Subclasses implement `think()` with their own AI while they are not stunned or dead.
 */
export abstract class Enemy<D extends EnemyDef = EnemyDef> extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly health: Health;
  readonly home: Vec2;
  /** Finds the way round things. Left out, it goes straight at whatever it is after. */
  paths: Pathfinder | null = null;

  private dead = false;
  private recoil: Vec2 = { x: 0, y: 0 };
  private hurtUntil = 0;
  private wasHurt = false;
  private wanderUntil = 0;
  private chasing = false;
  private rousedUntil = 0;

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
      const t = 1 - (this.hurtUntil - time) / (this.def.staggerMs ?? HURT_MS);
      const falloff = staggerFactor(t);
      this.setVelocity(this.recoil.x * falloff, this.recoil.y * falloff);
      this.setAngle(
        Math.sign(this.recoil.x || 1) * Math.sin(Math.PI * t) * (this.def.id === 'slime' ? 21 : 12),
      );
    } else {
      if (this.wasHurt) {
        this.wasHurt = false;
        this.setAngle(0).setVelocity(0);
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
      this.recoil = { x: away.x * knockback, y: away.y * knockback };
      this.setVelocity(this.recoil.x, this.recoil.y);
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
    this.setAngle(0);
    this.health.reset();
    this.dead = false;
    this.hurtUntil = 0;
    this.wasHurt = false;
    this.chasing = false;
    this.rousedUntil = 0;
    this.enableBody(true, this.home.x, this.home.y, true, true);
    this.setTintMode(Phaser.TintModes.MULTIPLY).clearTint().setScale(1).setAlpha(0);
    this.scene.tweens.add({ targets: this, alpha: 1, duration: 400 });
    this.wanderUntil = time + 800;
    this.onRespawn(time);
  }

  /**
   * Throws the body at where the target is standing now. Nothing announces it: ordinary
   * creatures are read by how near they are and how long since the last one. Only bosses warn.
   */
  protected rush(target: Vec2, speed: number): void {
    const { x, y } = this.body.center;
    const aim = normalize({ x: target.x - x, y: target.y - y });
    this.setFlipX(aim.x < 0).setVelocity(aim.x * speed, aim.y * speed);
  }

  /** Woken by something else: comes for the player from further off than it would notice them. */
  rouse(time: number): void {
    if (this.dead) return;
    this.rousedUntil = time + ROUSED_MS;
    this.chasing = true;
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
    this.chasing =
      this.scene.time.now < this.rousedUntil ||
      distance < (this.chasing ? this.def.leashRange : this.def.aggroRange);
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

  /** Walking distance and a clear line, or null if there is no way there at all. */
  protected wayTo(target: Vec2) {
    const from = this.body.center;
    if (!this.paths)
      return {
        towards: target,
        distance: Phaser.Math.Distance.BetweenPoints(from, target),
        clear: true,
      };
    return this.paths.route(from, target);
  }

  /** Bosses fight in open arenas and steer by the sprite; everything else by its feet. */
  protected moveTowards(target: Vec2, speed: number): void {
    const from = this.paths ? this.body.center : this;
    const { towards } = this.wayTo(target) ?? { towards: from };
    const aim = this.paths ? towards : target;
    const direction = normalize({ x: aim.x - from.x, y: aim.y - from.y });
    this.setVelocity(direction.x * speed, direction.y * speed);
  }

  private flashWhite(): void {
    this.setTintMode(Phaser.TintModes.FILL).setTint(0xffffff);
    this.scene.time.delayedCall(HIT_FLASH_MS, () => {
      this.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    });
  }
}
