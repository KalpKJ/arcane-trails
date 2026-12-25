import Phaser from 'phaser';
import { ROOTLING, type RootlingDef } from '../../data/enemies';
import {
  directionFromVector,
  distance,
  normalize,
  type Direction,
  type Vec2,
} from '../../utils/vector';
import { Enemy, EnemyEvent } from './Enemy';

/**
 * roam: pottering about
 * dig: head down in the mud, glowing brighter the nearer it is to done
 * brace, lunge: flash amber, then spring if there is no sleeper to call
 * flee: running from whoever came too close or interrupted it
 * gone: down the hole it dug, for good
 */
type Mode = 'roam' | 'dig' | 'brace' | 'lunge' | 'flee' | 'gone';

/** Sheet columns: standing, then four of the run. Rows are down, left, right, up. */
const COLUMNS = 5;
const ROW: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };
export const rootlingRun = (direction: Direction) => `rootling-run-${direction}`;
export const ROOTLING_DIG_ANIM = 'rootling-dig';

export class Rootling extends Enemy<RootlingDef> {
  /** Whether anything nearby is asleep and could get here. The world knows; it does not. */
  hasSleeper: () => boolean = () => false;
  private mode: Mode = 'roam';
  private modeEndsAt = 0;
  private facing: Direction = 'down';
  /** Where the player last was, so it knows which way to run once it has its feet back. */
  private threat: Vec2 | null = null;
  private aim: Vec2 = { x: 0, y: 0 };
  private readonly glow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ROOTLING);
    this.body.setSize(14, 8).setOffset(9, 21);
    this.glow = scene.add
      .image(x, y, 'light-glow')
      .setTint(0x60ffdb)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
  }

  /** 0 to 1: how close it is to waking something up. */
  get progress(): number {
    if (this.mode !== 'dig' || this.isDead) return 0;
    return Phaser.Math.Clamp(1 - (this.modeEndsAt - this.scene.time.now) / this.def.digMs, 0, 1);
  }

  override get canDealContactDamage(): boolean {
    return super.canDealContactDamage && this.mode !== 'gone';
  }

  override update(time: number, target: Vec2 | null): void {
    if (this.mode === 'gone') return;
    super.update(time, target);
    const bracing = this.mode === 'brace' && !this.isDead;
    const p = bracing ? 1 - Math.max(0, this.modeEndsAt - time) / this.def.braceMs : this.progress;
    this.glow.setTint(bracing ? 0xff8c4b : 0x60ffdb);
    this.glow
      .setVisible(p > 0)
      .setPosition(this.x, this.y + 4)
      .setDepth(this.depth + 1)
      .setScale(0.12 + 0.3 * p)
      .setAlpha(0.25 + 0.45 * p + 0.1 * Math.sin(time / (110 - 70 * p)));
  }

  override rouse(): void {
    // It is the one that does the waking.
  }

  protected think(time: number, target: Vec2 | null): void {
    this.threat = target ? { x: target.x, y: target.y } : null;
    const near = this.updateAggro(target);
    const over = time >= this.modeEndsAt;
    switch (this.mode) {
      case 'roam':
        if (near && this.hasSleeper()) this.dig(time);
        else if (target && near) {
          if (
            distance(this.body.center, target) < this.def.lungeRange &&
            this.wayTo(target)?.clear
          ) {
            this.aim = { x: target.x, y: target.y };
            this.setVelocity(0);
            this.mode = 'brace';
            this.modeEndsAt = time + this.def.braceMs;
          } else this.moveTowards(target, this.def.chaseSpeed);
        } else this.wander(time);
        break;
      case 'brace':
        if (!target) this.mode = 'roam';
        else if (over) {
          this.rush(this.aim, this.def.lungeSpeed);
          this.setFlipX(false);
          this.mode = 'lunge';
          this.modeEndsAt = time + this.def.lungeMs;
        }
        break;
      case 'lunge':
        if (over || !this.body.blocked.none) this.flee(time, target);
        break;
      case 'dig':
        this.setVelocity(0);
        if (!near || !this.hasSleeper()) this.mode = 'roam';
        else if (over) {
          this.burrow();
          return;
        }
        break;
      case 'flee':
        if (over) {
          this.setVelocity(0);
          this.mode = 'roam';
        } else if (!this.body.blocked.none) this.sidestep();
        break;
    }
    const { velocity } = this.body;
    if (this.mode === 'dig') this.play(ROOTLING_DIG_ANIM, true);
    else if (velocity.lengthSq() > 25) {
      this.facing = directionFromVector(velocity, this.facing);
      this.play(rootlingRun(this.facing), true);
    } else {
      this.anims.stop();
      this.setFrame(ROW[this.facing] * COLUMNS);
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

  hideGlow(): void {
    this.glow.setVisible(false);
  }

  private dig(time: number): void {
    this.mode = 'dig';
    this.modeEndsAt = time + this.def.digMs;
  }

  /** One hole each. It goes down it, and whatever it called is the player's problem. */
  private burrow(): void {
    this.mode = 'gone';
    this.glow.setVisible(false);
    this.emit(EnemyEvent.Called, this);
    this.disableBody(true, false);
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.1,
      alpha: 0,
      y: this.y + 9,
      duration: 380,
      ease: 'Quad.easeIn',
      onComplete: () => {
        if (this.mode === 'gone') this.setVisible(false);
      },
    });
  }

  private flee(time: number, target: Vec2 | null): void {
    this.mode = 'flee';
    this.modeEndsAt = time + this.def.fleeMs;
    if (!target) return;
    const { x, y } = this.body.center;
    const away = normalize({ x: x - target.x, y: y - target.y });
    this.setVelocity(away.x * this.def.fleeSpeed, away.y * this.def.fleeSpeed);
  }

  /** Up against the water: along the bank instead of into it. */
  private sidestep(): void {
    const { blocked, velocity, center } = this.body;
    const along = blocked.left || blocked.right;
    const threat = this.threat ?? center;
    const side = along ? Math.sign(center.y - threat.y || 1) : Math.sign(center.x - threat.x || 1);
    const speed = this.def.fleeSpeed;
    if (along && Math.abs(velocity.y) < speed * 0.7) this.setVelocity(0, side * speed);
    else if (!along && Math.abs(velocity.x) < speed * 0.7) this.setVelocity(side * speed, 0);
  }
}
