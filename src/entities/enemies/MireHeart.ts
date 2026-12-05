import Phaser from 'phaser';
import { SoundKey } from '../../assets';
import { MIRE_HEART, type BossDef, type EnemyId } from '../../data/enemies';
import { normalize, type Vec2 } from '../../utils/vector';
import { Enemy } from './Enemy';
import { telegraphCircle, telegraphLine, type Telegraph } from './telegraph';

/** What the boss needs from the world. Keeps the boss free of WorldScene details. */
export interface BossHooks {
  /** Damage the player if they are within `radius` of (x, y). */
  damageArea(x: number, y: number, radius: number, damage: number): void;
  summon(enemyId: EnemyId, x: number, y: number): void;
  burst(x: number, y: number, tints: number[], count: number): void;
  sound(key: SoundKey, volume?: number): void;
  shake(durationMs: number, intensity: number): void;
}

type Mode =
  | 'dormant'
  | 'idle'
  | 'charge-windup'
  | 'charging'
  | 'slam-windup'
  | 'slam-air'
  | 'spore-windup'
  | 'recover';

type Attack = 'charge' | 'slam' | 'spores';

const enum Frame {
  Rest = 0,
  Squash = 1,
  Stretch = 2,
}

const CHARGE_LENGTH = 170;
const CHARGE_WIDTH = 26;
const SLAM_AIR_MS = 260;
const SPORE_SPREAD = 56;
const SPORE_TINTS = [0xc15cff, 0x7a4a8a, 0xd4f5b0];
const SLAM_TINTS = [0x3d5a3a, 0x7fa070, 0x221e28];

/**
 * The Mire Heart: the first boss. Sleeps until the player enters its arena, then cycles
 * through three telegraphed attacks. Below half health it summons slimes and speeds up.
 */
export class MireHeart extends Enemy<BossDef> {
  private mode: Mode = 'dormant';
  private modeEndsAt = 0;
  private phase: 1 | 2 = 1;
  private lastAttack: Attack | null = null;
  private telegraphs: Telegraph[] = [];
  private chargeDirection: Vec2 = { x: 0, y: 1 };
  private slamTarget: Vec2 = { x: 0, y: 0 };
  private sporeTargets: Vec2[] = [];
  private hooks: BossHooks | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, MIRE_HEART);
    // The mound spans x5-58, base y62 in its 64px frame.
    this.body.setSize(40, 24).setOffset(12, 38);
    this.body.pushable = false;
  }

  setHooks(hooks: BossHooks): void {
    this.hooks = hooks;
  }

  get isActive(): boolean {
    return this.mode !== 'dormant' && !this.isDead;
  }

  /** No contact damage while asleep or in the air during a slam. */
  override get canDealContactDamage(): boolean {
    return super.canDealContactDamage && this.mode !== 'dormant' && this.mode !== 'slam-air';
  }

  /** Wake up when the player walks into the arena. */
  activate(time: number): void {
    if (this.mode !== 'dormant' || this.isDead) return;
    this.hooks?.sound(SoundKey.BossRoar, 0.6);
    this.hooks?.shake(400, 0.006);
    this.setMode('idle', time, 1200);
  }

  protected think(time: number, target: Vec2 | null): void {
    const modeOver = time >= this.modeEndsAt;

    switch (this.mode) {
      case 'dormant':
        this.setVelocity(0, 0);
        this.setScale(1, 1 + Math.sin(time / 500) * 0.03);
        break;
      case 'idle':
        if (target) this.moveTowards(target, this.def.wanderSpeed);
        this.setScale(1, 1 + Math.sin(time / 160) * 0.04);
        if (modeOver && target) this.startAttack(time, target);
        break;
      case 'charge-windup':
        this.setVelocity(0, 0);
        if (modeOver) this.startCharge(time);
        break;
      case 'charging':
        // Stop early on hitting a wall, with a thud.
        if (modeOver || !this.body.blocked.none) {
          if (!this.body.blocked.none) this.hooks?.shake(150, 0.005);
          this.startRecover(time);
        }
        break;
      case 'slam-windup':
        this.setVelocity(0, 0);
        if (modeOver) this.startSlamJump(time);
        break;
      case 'slam-air':
        // Movement is driven by a tween; landing is handled in its onComplete.
        break;
      case 'spore-windup':
        this.setVelocity(0, 0);
        if (modeOver) this.burstSpores(time);
        break;
      case 'recover':
        this.body.velocity.scale(0.85);
        if (modeOver) this.setMode('idle', time, this.scaled(this.def.idleMs));
        break;
    }
    if (this.mode !== 'idle' && this.mode !== 'dormant') this.setScale(1);
  }

  protected override onHit(time: number): void {
    if (this.phase === 1 && this.health.ratio <= this.def.phaseTwoAt) this.enterPhaseTwo(time);
  }

  protected override onRespawn(): void {
    this.clearTelegraphs();
    this.phase = 1;
    this.lastAttack = null;
    this.mode = 'dormant';
    this.setFrame(Frame.Rest);
  }

  override destroy(fromScene?: boolean): void {
    this.clearTelegraphs();
    super.destroy(fromScene);
  }

  // --- Attacks --------------------------------------------------------------------------------

  private startAttack(time: number, target: Vec2): void {
    const options: Attack[] = (['charge', 'slam', 'spores'] as const).filter(
      (attack) => attack !== this.lastAttack,
    );
    const attack = Phaser.Utils.Array.GetRandom(options);
    this.lastAttack = attack;
    this.setVelocity(0, 0);

    switch (attack) {
      case 'charge': {
        this.chargeDirection = normalize({ x: target.x - this.x, y: target.y - this.y });
        const windup = this.scaled(this.def.chargeWindupMs);
        const angle = Math.atan2(this.chargeDirection.y, this.chargeDirection.x);
        this.telegraphs.push(
          telegraphLine(this.scene, this.x, this.y + 6, angle, CHARGE_LENGTH, CHARGE_WIDTH, windup),
        );
        this.setFrame(Frame.Squash);
        this.setMode('charge-windup', time, windup);
        break;
      }
      case 'slam': {
        this.slamTarget = { x: target.x, y: target.y };
        const windup = this.scaled(this.def.slamWindupMs);
        this.telegraphs.push(
          telegraphCircle(this.scene, target.x, target.y, this.def.slamRadius, windup),
        );
        this.setFrame(Frame.Squash);
        this.setMode('slam-windup', time, windup);
        break;
      }
      case 'spores': {
        const windup = this.scaled(this.def.sporeWindupMs);
        const count = this.def.sporeCount + (this.phase === 2 ? 2 : 0);
        // One spore always lands on the player; the rest scatter around them.
        this.sporeTargets = [{ x: target.x, y: target.y }];
        for (let i = 1; i < count; i++) {
          this.sporeTargets.push({
            x: target.x + Phaser.Math.Between(-SPORE_SPREAD, SPORE_SPREAD),
            y: target.y + Phaser.Math.Between(-SPORE_SPREAD, SPORE_SPREAD),
          });
        }
        for (const spot of this.sporeTargets) {
          this.telegraphs.push(
            telegraphCircle(this.scene, spot.x, spot.y, this.def.sporeRadius, windup),
          );
        }
        this.setFrame(Frame.Stretch);
        this.setMode('spore-windup', time, windup);
        break;
      }
    }
  }

  private startCharge(time: number): void {
    this.clearTelegraphs();
    const speed = this.def.chargeSpeed * (this.phase === 2 ? 1.15 : 1);
    this.setVelocity(this.chargeDirection.x * speed, this.chargeDirection.y * speed);
    this.setFrame(Frame.Stretch);
    this.setMode('charging', time, this.def.chargeMs);
  }

  private startSlamJump(time: number): void {
    this.mode = 'slam-air';
    this.modeEndsAt = Infinity;
    this.setFrame(Frame.Stretch);
    this.body.enable = false;
    this.hooks?.sound(SoundKey.Dodge, 0.4);
    this.scene.tweens.add({
      targets: this,
      x: this.slamTarget.x,
      y: this.slamTarget.y,
      duration: SLAM_AIR_MS,
      ease: 'Quad.In',
      onComplete: () => this.landSlam(time + SLAM_AIR_MS),
    });
    // A hop: grow as it rises, shrink as it falls.
    this.scene.tweens.add({ targets: this, scale: 1.35, duration: SLAM_AIR_MS / 2, yoyo: true });
  }

  private landSlam(time: number): void {
    // The fight may have reset (player defeated) while the boss was in the air.
    if (this.isDead || this.mode !== 'slam-air') return;
    this.clearTelegraphs();
    this.body.enable = true;
    this.body.reset(this.x, this.y);
    this.setFrame(Frame.Squash);
    const { x, y } = this.slamTarget;
    this.hooks?.damageArea(x, y, this.def.slamRadius, this.def.slamDamage);
    this.hooks?.burst(x, y, SLAM_TINTS, 24);
    this.hooks?.sound(SoundKey.Slam, 0.6);
    this.hooks?.shake(220, 0.012);
    this.startRecover(time);
  }

  private burstSpores(time: number): void {
    this.clearTelegraphs();
    this.hooks?.sound(SoundKey.SporeBurst, 0.5);
    for (const spot of this.sporeTargets) {
      this.hooks?.damageArea(spot.x, spot.y, this.def.sporeRadius, this.def.sporeDamage);
      this.hooks?.burst(spot.x, spot.y, SPORE_TINTS, 10);
    }
    this.setFrame(Frame.Rest);
    this.startRecover(time);
  }

  private startRecover(time: number): void {
    this.setFrame(Frame.Rest);
    this.setMode('recover', time, this.scaled(this.def.recoverMs));
  }

  private enterPhaseTwo(time: number): void {
    this.phase = 2;
    this.hooks?.sound(SoundKey.BossRoar, 0.7);
    this.hooks?.shake(500, 0.01);
    this.setTint(0xff9adf);
    this.scene.time.delayedCall(400, () => this.clearTint());
    // Call for help from either side of the arena.
    this.hooks?.summon('slime', this.x - 48, this.y + 16);
    this.hooks?.summon('slime', this.x + 48, this.y + 16);
    if (this.mode === 'idle') this.modeEndsAt = Math.min(this.modeEndsAt, time + 500);
  }

  // --- Helpers --------------------------------------------------------------------------------

  private setMode(mode: Mode, time: number, durationMs: number): void {
    this.mode = mode;
    this.modeEndsAt = time + durationMs;
  }

  /** Timings get shorter in phase two. */
  private scaled(ms: number): number {
    return this.phase === 2 ? ms * this.def.phaseTwoSpeed : ms;
  }

  /** Removes any warning shapes still on the ground (e.g. when the boss dies mid-attack). */
  clearTelegraphs(): void {
    for (const telegraph of this.telegraphs) telegraph.destroy();
    this.telegraphs = [];
  }
}
