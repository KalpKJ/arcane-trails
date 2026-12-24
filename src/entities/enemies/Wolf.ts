import type Phaser from 'phaser';
import { WOLF, type WolfDef } from '../../data/enemies';
import { distance, type Vec2 } from '../../utils/vector';
import { Enemy, uneven } from './Enemy';

/**
 * roam: drifting around its spawn point
 * chase: running at the player
 * leap: fast lunge at where the player was standing, straight out of the run
 * recover: panting after the leap, the safest moment to hit it
 */
type WolfMode = 'roam' | 'chase' | 'leap' | 'recover';

const enum Frame {
  RunA = 0,
  RunB = 1,
  Crouch = 2,
  Leap = 3,
}

export const WOLF_RUN_ANIM = 'wolf-run';

/**
 * Forest Wolf: closes distance quickly, which pressures ranged players to keep moving
 * and to keep out of its reach. It gives no warning; the safe moment is after the leap.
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
        if (distance(this, target) < this.def.leapRange && this.wayTo(target)?.clear)
          this.startLeap(time, target);
        else this.moveTowards(target, this.def.chaseSpeed);
        break;
      case 'leap':
        if (modeOver) this.startRecover(time, uneven(this.def.recoverMs));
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

  private startLeap(time: number, target: Vec2): void {
    this.rush(target, this.def.leapSpeed);
    this.mode = 'leap';
    this.modeEndsAt = time + this.def.leapMs;
  }

  private startRecover(time: number, durationMs: number): void {
    this.setVelocity(0);
    this.mode = 'recover';
    this.modeEndsAt = time + durationMs;
  }

  private updateVisuals(): void {
    const vx = this.body.velocity.x;
    if (Math.abs(vx) > 1) this.setFlipX(vx < 0);

    const moving = this.body.velocity.lengthSq() > 25;
    switch (this.mode) {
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
