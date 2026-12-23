import type Phaser from 'phaser';
import { SLIME, type SlimeDef } from '../../data/enemies';
import type { Vec2 } from '../../utils/vector';
import { Enemy } from './Enemy';

/**
 * roam: drifting around its spawn point
 * windup: squashing down - the warning that a hop is coming
 * hop: leaping along the direction locked during the wind-up
 * recover: resting after a hop, the safest moment to hit it
 */
type SlimeMode = 'roam' | 'windup' | 'hop' | 'recover';

const enum Frame {
  Rest = 0,
  Squash = 1,
  Stretch = 2,
}

const WINDUP_TINT = 0xffd27f;

/** Forest Slime: slow, hops at the player after a clear wind-up. */
export class Slime extends Enemy<SlimeDef> {
  private mode: SlimeMode = 'roam';
  private modeEndsAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, SLIME);
    // The blob sits at x8-24, base y26 in its 32px frame.
    this.body.setSize(12, 8).setOffset(10, 18);
  }

  protected think(time: number, target: Vec2 | null): void {
    const chasing = this.updateAggro(target);
    const modeOver = time >= this.modeEndsAt;

    switch (this.mode) {
      case 'roam':
        if (chasing) this.startWindup(time);
        else this.wander(time);
        this.setScale(1, 1 + Math.sin(time / 180) * 0.05);
        break;
      case 'windup':
        this.aimRush(
          target,
          1 - (this.modeEndsAt - time) / this.def.windupMs,
          this.def.hopSpeed,
          this.def.hopMs,
        );
        if (modeOver) this.startHop(time, target);
        break;
      case 'hop':
        if (modeOver) this.startRecover(time, this.def.recoverMs);
        break;
      case 'recover':
        if (modeOver) {
          if (chasing) this.startWindup(time);
          else this.setMode('roam', time, 0);
        }
        break;
    }
  }

  protected override onHit(): void {
    this.mode = 'recover';
    this.setFrame(Frame.Squash).setScale(1);
  }

  protected override onRecoveredFromHit(time: number): void {
    this.startRecover(time, 300);
  }

  protected override onRespawn(time: number): void {
    this.setFrame(Frame.Rest);
    this.setMode('roam', time, 0);
  }

  protected override onFlashEnded(): void {
    if (this.mode === 'windup' && !this.isDead) this.setTint(WINDUP_TINT);
  }

  private setMode(mode: SlimeMode, time: number, durationMs: number): void {
    this.mode = mode;
    this.modeEndsAt = time + durationMs;
  }

  private startWindup(time: number): void {
    this.setVelocity(0, 0);
    this.setFrame(Frame.Squash).setScale(1).setTint(WINDUP_TINT);
    this.setMode('windup', time, this.def.windupMs);
  }

  private startHop(time: number, target: Vec2 | null): void {
    this.clearTint();
    if (!target) {
      this.startRecover(time, 300);
      return;
    }
    this.launchRush(this.def.hopSpeed);
    this.setFrame(Frame.Stretch);
    this.setMode('hop', time, this.def.hopMs);
  }

  private startRecover(time: number, durationMs: number): void {
    this.cancelRush();
    this.setVelocity(0);
    this.clearTint();
    this.setFrame(Frame.Rest).setScale(1);
    this.setMode('recover', time, durationMs);
  }
}
