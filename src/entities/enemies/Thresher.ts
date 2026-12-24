import type Phaser from 'phaser';
import { THRESHER, type ThresherDef } from '../../data/enemies';
import { distance, type Vec2 } from '../../utils/vector';
import { Enemy, uneven } from './Enemy';

/**
 * asleep: down in the mud. Wakes if the player comes close, hurts it, or something calls it
 * hunt: coming, at a pace that does not vary and that no hit interrupts
 * gore: a short straight charge at where the player was standing
 * recover: turning round. The only opening there is
 */
type Mode = 'asleep' | 'hunt' | 'gore' | 'recover';

const enum Frame {
  Asleep = 0,
  Stand = 1,
}
export const THRESHER_RUN_ANIM = 'thresher-run';

export class Thresher extends Enemy<ThresherDef> {
  private mode: Mode = 'asleep';
  private modeEndsAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, THRESHER);
    // It fills x2-62, with its feet on y46 of a 64x48 frame.
    this.body.setSize(32, 13).setOffset(15, 34);
  }

  /** Walking past one is allowed. */
  override get canDealContactDamage(): boolean {
    return super.canDealContactDamage && this.mode !== 'asleep';
  }

  override rouse(time: number): void {
    super.rouse(time);
    if (this.mode === 'asleep' && !this.isDead) this.wake(time);
  }

  protected think(time: number, target: Vec2 | null): void {
    const over = time >= this.modeEndsAt;
    if (this.mode === 'asleep') {
      this.setVelocity(0);
      if (target && distance(this, target) < this.def.wakeRange) this.wake(time);
      return;
    }
    const chasing = this.updateAggro(target);
    switch (this.mode) {
      case 'hunt':
        if (!chasing || !target) this.setVelocity(0);
        else if (distance(this.body.center, target) < this.def.goreRange) {
          this.rush(target, this.def.goreSpeed);
          this.mode = 'gore';
          this.modeEndsAt = time + this.def.goreMs;
        } else this.moveTowards(target, this.def.chaseSpeed);
        break;
      case 'gore':
        if (over || !this.body.blocked.none) this.rest(time, uneven(this.def.recoverMs));
        break;
      case 'recover':
        this.setVelocity(0);
        if (over) this.mode = 'hunt';
        break;
    }
    const { x } = this.body.velocity;
    if (Math.abs(x) > 1) this.setFlipX(x < 0);
    if (this.body.velocity.lengthSq() > 25) this.play(THRESHER_RUN_ANIM, true);
    else {
      this.anims.stop();
      this.setFrame(Frame.Stand);
    }
    this.anims.timeScale = this.mode === 'gore' ? 2 : 1;
  }

  /** It does not flinch, but it does wake up. */
  protected override onHit(time: number): void {
    if (this.mode === 'asleep') this.wake(time);
  }

  protected override onRespawn(): void {
    this.mode = 'asleep';
    this.anims.stop();
    this.setFrame(Frame.Asleep);
  }

  private wake(time: number): void {
    this.setFrame(Frame.Stand);
    this.rest(time, 420);
  }

  private rest(time: number, ms: number): void {
    this.setVelocity(0);
    this.mode = 'recover';
    this.modeEndsAt = time + ms;
  }
}
