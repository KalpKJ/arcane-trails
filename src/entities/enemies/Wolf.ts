import type Phaser from 'phaser';
import { WOLF, type WolfDef } from '../../data/enemies';
import { distance, type Vec2 } from '../../utils/vector';
import { Enemy } from './Enemy';

/**
 * roam: drifting around its spawn point
 * chase: running at the player
 * windup: crouching and glowing red - the warning that a leap is coming
 * leap: fast lunge along the direction locked during the crouch
 * recover: panting after the leap, the safest moment to hit it
 */
type WolfMode = 'roam' | 'chase' | 'windup' | 'leap' | 'recover';

const enum Frame {
  RunA = 0,
  RunB = 1,
  Crouch = 2,
  Leap = 3,
}

export const WOLF_RUN_ANIM = 'wolf-run';
const WINDUP_TINT = 0xff8a7a;

/**
 * Forest Wolf: closes distance quickly, which pressures ranged players to keep moving
 * and to dodge the telegraphed leap.
 */
export class Wolf extends Enemy<WolfDef> {
  private mode: WolfMode = 'roam';
  private modeEndsAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, WOLF);
    // The wolf spans x2-30, base y27 in its 32px frame.
    this.body.setSize(18, 9).setOffset(7, 18);
  }

  protected think(time: number, target: Vec2 | null): void {
    const chasing = this.updateAggro(target);
    const modeOver = time >= this.modeEndsAt;

    switch (this.mode) {
      case 'roam':
        if (chasing) this.mode = 'chase';
        else this.wander(time);
        break;
      case 'chase':
        if (!chasing || !target) {
          this.mode = 'roam';
          break;
        }
        if (distance(this, target) < this.def.leapRange) this.startWindup(time);
        else this.moveTowards(target, this.def.chaseSpeed);
        break;
      case 'windup':
        this.aimRush(
          target,
          1 - (this.modeEndsAt - time) / this.def.windupMs,
          this.def.leapSpeed,
          this.def.leapMs,
        );
        if (modeOver) this.startLeap(time, target);
        break;
      case 'leap':
        if (modeOver) this.startRecover(time, this.def.recoverMs);
        break;
      case 'recover':
        if (modeOver) this.mode = chasing ? 'chase' : 'roam';
        break;
    }

    this.updateVisuals();
  }

  protected override onHit(): void {
    this.mode = 'recover';
    this.anims.stop();
    this.setFrame(Frame.Crouch);
  }

  protected override onRecoveredFromHit(time: number): void {
    this.startRecover(time, 250);
  }

  protected override onRespawn(): void {
    this.mode = 'roam';
  }

  protected override onFlashEnded(): void {
    if (this.mode === 'windup' && !this.isDead) this.setTint(WINDUP_TINT);
  }

  private startWindup(time: number): void {
    this.setVelocity(0, 0);
    this.setTint(WINDUP_TINT);
    this.mode = 'windup';
    this.modeEndsAt = time + this.def.windupMs;
  }

  private startLeap(time: number, target: Vec2 | null): void {
    this.clearTint();
    if (!target) {
      this.startRecover(time, 300);
      return;
    }
    this.launchRush(this.def.leapSpeed);
    this.mode = 'leap';
    this.modeEndsAt = time + this.def.leapMs;
  }

  private startRecover(time: number, durationMs: number): void {
    this.cancelRush();
    this.setVelocity(0);
    this.clearTint();
    this.mode = 'recover';
    this.modeEndsAt = time + durationMs;
  }

  private updateVisuals(): void {
    const vx = this.body.velocity.x;
    if (Math.abs(vx) > 1) this.setFlipX(vx < 0);

    const moving = this.body.velocity.lengthSq() > 25;
    switch (this.mode) {
      case 'windup':
        this.anims.stop();
        this.setFrame(Frame.Crouch);
        break;
      case 'leap':
        this.anims.stop();
        this.setFrame(Frame.Leap);
        break;
      default:
        if (moving) this.play(WOLF_RUN_ANIM, true);
        else {
          this.anims.stop();
          this.setFrame(Frame.RunB);
        }
    }
    this.anims.timeScale = this.mode === 'chase' ? 1.6 : 1;
  }
}
