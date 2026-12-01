import Phaser from 'phaser';
import { SLIME, type SlimeDef } from '../data/enemies';
import { Health } from '../systems/Health';
import { normalize, type Vec2 } from '../utils/vector';

/**
 * idle/wander: drifting around its spawn point
 * windup: squashing down - the warning that a hop is coming
 * hop: leaping towards where the player was when the wind-up ended
 * recover: resting after a hop, the safest moment to hit it
 */
type SlimeMode = 'idle' | 'wander' | 'windup' | 'hop' | 'recover' | 'hurt' | 'dead';

const enum Frame {
  Rest = 0,
  Squash = 1,
  Stretch = 2,
}

export const SlimeEvent = {
  Died: 'died',
} as const;

const HIT_FLASH_MS = 90;
const HURT_MS = 180;
const HIT_KNOCKBACK = 190;
/** How far a slime may wander from its spawn before drifting back. */
const HOME_RADIUS = 48;
const WINDUP_TINT = 0xffd27f;

export class Slime extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly def: SlimeDef = SLIME;
  readonly health = new Health(SLIME.maxHp);
  readonly home: Vec2;

  private mode: SlimeMode = 'idle';
  private modeEndsAt = 0;
  private chasing = false;
  private hopDirection: Vec2 = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, SLIME.texture, Frame.Rest);
    this.home = { x, y };
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setSize(12, 8).setOffset(2, 7);
    this.setCollideWorldBounds(true);
  }

  get isDead(): boolean {
    return this.mode === 'dead';
  }

  /** Slimes hurt on touch, except while reeling from a hit. */
  get canDealContactDamage(): boolean {
    return this.mode !== 'dead' && this.mode !== 'hurt';
  }

  override update(time: number, target: Vec2 | null): void {
    if (this.mode === 'dead') return;

    const distance = target ? Phaser.Math.Distance.BetweenPoints(this, target) : Infinity;
    this.chasing = distance < (this.chasing ? this.def.leashRange : this.def.aggroRange);
    const modeOver = time >= this.modeEndsAt;

    switch (this.mode) {
      case 'idle':
      case 'wander':
        if (this.chasing) this.startWindup(time);
        else if (modeOver) this.pickWanderMove(time);
        this.setScale(1, 1 + Math.sin(time / 180) * 0.05);
        break;
      case 'windup':
        if (modeOver) this.startHop(time, target);
        break;
      case 'hop':
        if (modeOver) this.startRecover(time, this.def.recoverMs);
        break;
      case 'recover':
        this.body.velocity.scale(0.85);
        if (modeOver) {
          if (this.chasing) this.startWindup(time);
          else this.setMode('idle', time, 600);
        }
        break;
      case 'hurt':
        this.body.velocity.scale(0.88);
        if (modeOver) this.startRecover(time, 300);
        break;
    }

    this.setDepth(this.y);
  }

  /** Returns true if the hit landed. */
  takeHit(time: number, damage: number, source: Vec2): boolean {
    if (this.mode === 'dead' || this.mode === 'hurt') return false;

    this.health.damage(damage);
    this.flashWhite();

    if (this.health.isDead) {
      this.die();
      return true;
    }

    const away = normalize({ x: this.x - source.x, y: this.y - source.y });
    this.setVelocity(away.x * HIT_KNOCKBACK, away.y * HIT_KNOCKBACK);
    this.clearTintAfterWindup();
    this.setFrame(Frame.Rest).setScale(1);
    this.setMode('hurt', time, HURT_MS);
    return true;
  }

  /** Bring the slime back at its spawn point with full health. */
  respawn(time: number): void {
    this.health.reset();
    this.enableBody(true, this.home.x, this.home.y, true, true);
    this.setFrame(Frame.Rest).setScale(1).setAlpha(0);
    this.scene.tweens.add({ targets: this, alpha: 1, duration: 400 });
    this.chasing = false;
    this.setMode('idle', time, 800);
  }

  private setMode(mode: SlimeMode, time: number, durationMs: number): void {
    this.mode = mode;
    this.modeEndsAt = time + durationMs;
  }

  private pickWanderMove(time: number): void {
    const awayFromHome = Phaser.Math.Distance.BetweenPoints(this, this.home) > HOME_RADIUS;
    if (!awayFromHome && Math.random() < 0.45) {
      this.setVelocity(0, 0);
      this.setMode('idle', time, Phaser.Math.Between(800, 1800));
      return;
    }
    const direction = awayFromHome
      ? normalize({ x: this.home.x - this.x, y: this.home.y - this.y })
      : normalize({ x: Math.random() - 0.5, y: Math.random() - 0.5 });
    this.setVelocity(direction.x * this.def.wanderSpeed, direction.y * this.def.wanderSpeed);
    this.setMode('wander', time, Phaser.Math.Between(900, 2000));
  }

  private startWindup(time: number): void {
    this.setVelocity(0, 0);
    this.setFrame(Frame.Squash).setScale(1).setTint(WINDUP_TINT);
    this.setMode('windup', time, this.def.windupMs);
  }

  private startHop(time: number, target: Vec2 | null): void {
    this.clearTintAfterWindup();
    if (!target) {
      this.startRecover(time, 300);
      return;
    }
    // Aim is locked here, so the player can dodge sideways once the hop starts.
    this.hopDirection = normalize({ x: target.x - this.x, y: target.y - this.y });
    this.setVelocity(
      this.hopDirection.x * this.def.hopSpeed,
      this.hopDirection.y * this.def.hopSpeed,
    );
    this.setFrame(Frame.Stretch);
    this.setMode('hop', time, this.def.hopMs);
  }

  private startRecover(time: number, durationMs: number): void {
    this.setFrame(Frame.Rest).setScale(1);
    this.setMode('recover', time, durationMs);
  }

  private die(): void {
    this.mode = 'dead';
    this.clearTint();
    this.disableBody(true, true);
    this.emit(SlimeEvent.Died, this);
  }

  private clearTintAfterWindup(): void {
    if (this.tintTopLeft === WINDUP_TINT) this.clearTint();
  }

  private flashWhite(): void {
    this.setTintMode(Phaser.TintModes.FILL).setTint(0xffffff);
    this.scene.time.delayedCall(HIT_FLASH_MS, () => {
      this.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
    });
  }
}
