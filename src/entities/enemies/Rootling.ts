import Phaser from 'phaser';
import { ROOTLING, type RootlingDef } from '../../data/enemies';
import { normalize, type Vec2 } from '../../utils/vector';
import { Enemy, EnemyEvent } from './Enemy';

/**
 * roam: pottering about
 * dig: head down in the mud, glowing brighter the nearer it is to done
 * flee: running from whoever interrupted it, before trying again
 */
type Mode = 'roam' | 'dig' | 'flee';

export const ROOTLING_RUN_ANIM = 'rootling-run';
export const ROOTLING_DIG_ANIM = 'rootling-dig';

export class Rootling extends Enemy<RootlingDef> {
  private mode: Mode = 'roam';
  private modeEndsAt = 0;
  /** Where the player last was, so it knows which way to run once it has its feet back. */
  private threat: Vec2 | null = null;
  private readonly glow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ROOTLING);
    this.body.setSize(14, 8).setOffset(9, 22);
    this.glow = scene.add
      .image(x, y, 'light-glow')
      .setTint(0x60ffdb)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
  }

  /** 0 to 1: how close it is to waking everything up. */
  get progress(): number {
    if (this.mode !== 'dig' || this.isDead) return 0;
    return Phaser.Math.Clamp(1 - (this.modeEndsAt - this.scene.time.now) / this.def.digMs, 0, 1);
  }

  override update(time: number, target: Vec2 | null): void {
    super.update(time, target);
    const p = this.progress;
    this.glow
      .setVisible(p > 0)
      .setPosition(this.x, this.y + 4)
      .setDepth(this.depth + 1)
      .setScale(0.12 + 0.3 * p)
      .setAlpha(0.25 + 0.45 * p + 0.1 * Math.sin(time / (110 - 70 * p)));
  }

  protected think(time: number, target: Vec2 | null): void {
    const near = this.updateAggro(target);
    this.threat = target ? { ...target } : null;
    const over = time >= this.modeEndsAt;
    switch (this.mode) {
      case 'roam':
        if (near) this.dig(time);
        else this.wander(time);
        break;
      case 'dig':
        this.setVelocity(0);
        if (!near) this.mode = 'roam';
        else if (over) {
          this.emit(EnemyEvent.Called, this);
          this.flee(time, target);
        }
        break;
      case 'flee':
        if (over) this.mode = 'roam';
        break;
    }
    const { x } = this.body.velocity;
    if (Math.abs(x) > 1) this.setFlipX(x < 0);
    if (this.mode === 'dig') this.play(ROOTLING_DIG_ANIM, true);
    else if (this.body.velocity.lengthSq() > 25) this.play(ROOTLING_RUN_ANIM, true);
    else {
      this.anims.stop();
      this.setFrame(0);
    }
  }

  protected override onHit(time: number): void {
    // Being hit is an interruption. It has to start the hole again from nothing.
    this.mode = 'flee';
    this.modeEndsAt = time + this.def.fleeMs;
  }

  protected override onRecoveredFromHit(time: number): void {
    this.flee(time, this.threat);
  }

  protected override onRespawn(): void {
    this.mode = 'roam';
  }

  override destroy(fromScene?: boolean): void {
    this.glow.destroy();
    super.destroy(fromScene);
  }

  private dig(time: number): void {
    this.mode = 'dig';
    this.modeEndsAt = time + this.def.digMs;
  }

  private flee(time: number, target: Vec2 | null): void {
    this.mode = 'flee';
    this.modeEndsAt = time + this.def.fleeMs;
    if (!target) return;
    const away = normalize({ x: this.x - target.x, y: this.y - target.y });
    this.setVelocity(away.x * this.def.fleeSpeed, away.y * this.def.fleeSpeed);
  }
}
