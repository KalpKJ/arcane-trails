import type Phaser from 'phaser';
import { THRESHER, type ThresherDef } from '../../data/enemies';
import { directionFromVector, distance, type Direction, type Vec2 } from '../../utils/vector';
import { Enemy, uneven } from './Enemy';

/**
 * asleep: down in the mud. Wakes if the player comes close, hurts it, or a rootling calls it
 * hunt: coming, by whatever way there is, at a pace no hit interrupts
 * gore: a short straight charge at where the player was standing
 * recover: turning round. The only opening there is
 * settle: it has lost the player, and is about to lie down where it stands
 */
type Mode = 'asleep' | 'hunt' | 'gore' | 'recover' | 'settle';

/** Sheet columns: asleep, standing, then four of the run. Rows are down, left, right, up. */
const COLUMNS = 6;
const ROW: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };
export const thresherRun = (direction: Direction) => `thresher-run-${direction}`;

export class Thresher extends Enemy<ThresherDef> {
  private mode: Mode = 'asleep';
  private modeEndsAt = 0;
  private facing: Direction;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, THRESHER);
    // Four hooves on row 54 of a 64px frame. Narrow enough to follow the player down a bank;
    // `torsoOverhang` is what makes the rest of it hittable.
    this.body.setSize(16, 11).setOffset(24, 44);
    this.facing = Math.round(x / 16) % 2 ? 'left' : 'right';
    this.pose(0);
  }

  get isAsleep(): boolean {
    return this.mode === 'asleep' && !this.isDead;
  }

  /** Walking past one is allowed. */
  override get canDealContactDamage(): boolean {
    return super.canDealContactDamage && this.mode !== 'asleep';
  }

  override rouse(time: number): void {
    if (!this.isAsleep) return;
    super.rouse(time);
    this.wake(time);
  }

  protected think(time: number, target: Vec2 | null): void {
    if (this.mode === 'asleep') {
      this.setVelocity(0);
      if (target && distance(this.body.center, target) < this.def.wakeRange) this.wake(time);
      return;
    }
    const over = time >= this.modeEndsAt;
    switch (this.mode) {
      case 'hunt':
        this.hunt(time, target);
        break;
      case 'gore':
        if (over || !this.body.blocked.none) this.rest(time, uneven(this.def.recoverMs));
        break;
      case 'recover':
        this.setVelocity(0);
        if (over) this.mode = 'hunt';
        break;
      case 'settle': {
        this.setVelocity(0);
        // It is still listening. Coming back within reach gets it up again.
        const way = target && this.wayTo(target);
        if (way && way.distance < this.def.aggroRange) this.mode = 'hunt';
        else if (over) {
          this.mode = 'asleep';
          this.anims.stop();
          this.pose(0);
          return;
        }
        break;
      }
    }
    const { velocity } = this.body;
    if (velocity.lengthSq() > 25) {
      this.facing = directionFromVector(velocity, this.facing);
      this.play(thresherRun(this.facing), true);
      this.anims.timeScale = this.mode === 'gore' ? 1.8 : 1;
    } else {
      this.anims.stop();
      this.pose(1);
    }
  }

  private hunt(time: number, target: Vec2 | null): void {
    const way = target && this.wayTo(target);
    if (!target || !way || way.distance > this.def.giveUpAt) {
      this.mode = 'settle';
      this.modeEndsAt = time + this.def.settleMs;
      return;
    }
    // A charge needs a clear run, or it would spend itself on a tree.
    if (way.clear && distance(this.body.center, target) < this.def.goreRange) {
      this.rush(target, this.def.goreSpeed);
      this.mode = 'gore';
      this.modeEndsAt = time + this.def.goreMs;
    } else this.moveTowards(target, this.def.chaseSpeed);
  }

  /** It does not flinch, but it does wake up. */
  protected override onHit(time: number): void {
    if (this.mode === 'asleep') this.wake(time);
    else if (this.mode === 'settle') this.mode = 'hunt';
  }

  protected override onRespawn(): void {
    this.mode = 'asleep';
    this.anims.stop();
    this.pose(0);
  }

  private pose(column: number): void {
    // Lying down, only the side views show enough of it to be recognised.
    const facing =
      column === 0 && (this.facing === 'up' || this.facing === 'down') ? 'right' : this.facing;
    this.setFrame(ROW[facing] * COLUMNS + column);
  }

  private wake(time: number): void {
    this.pose(1);
    this.rest(time, 420);
  }

  private rest(time: number, ms: number): void {
    this.setVelocity(0);
    this.mode = 'recover';
    this.modeEndsAt = time + ms;
  }
}
