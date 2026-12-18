import Phaser from 'phaser';
import { SoundKey } from '../../assets';
import { ASHEN_HOWL, type AshenHowlDef } from '../../data/enemies';
import { normalize, type Vec2 } from '../../utils/vector';
import { Boss } from './Boss';
import { telegraphCircle, telegraphLine } from './telegraph';

/**
 * dormant: the body on the ground, before it gets up
 * stalk: circling the player, closing to its preferred range
 * lunge-windup / lunging: the telegraphed dash, repeated lungeCount times
 * pounce-windup / pounce-air: the leap onto where the player is standing
 * rift-windup: cold light opening in a ring around the player
 * recover: panting, the window to punish it
 */
type Mode =
  | 'dormant'
  | 'stalk'
  | 'lunge-windup'
  | 'lunging'
  | 'pounce-windup'
  | 'pounce-air'
  | 'rift-windup'
  | 'recover';

type Attack = 'lunge' | 'pounce' | 'rifts';

const enum Frame {
  RunA = 0,
  RunB = 1,
  Crouch = 2,
  Leap = 3,
}

const POUNCE_AIR_MS = 300;
const ASH_TINTS = [0xc3c9e6, 0xe4e2db, 0x6f675f];
const RIFT_TINTS = [0x9fe8ff, 0xc2bcce, 0x2a2438];
const WINDUP_TINT = 0x9fe8ff;
/** How long the pack it calls in phase two stays visible before it can act. */
const SUMMON_SPREAD = 54;

/**
 * The Ashen Howl. Where the Mire Heart sat in the middle of its arena and let the player
 * circle it, this one does the circling: it closes, dashes through, and punishes standing
 * still. Everything it does is still drawn on the ground before it lands.
 */
export class AshenHowl extends Boss<AshenHowlDef> {
  private mode: Mode = 'dormant';
  private modeEndsAt = 0;
  private lastAttack: Attack | null = null;
  private lungesLeft = 0;
  private lungeDirection: Vec2 = { x: 1, y: 0 };
  private pounceTarget: Vec2 = { x: 0, y: 0 };
  private riftTargets: Vec2[] = [];
  /** Which way it circles the player. Flipping it keeps the fight from getting readable. */
  private orbit: 1 | -1 = 1;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ASHEN_HOWL);
    // The beast spans x2-60, base y61 in its 64px frame.
    this.body.setSize(44, 20).setOffset(9, 41);
    this.body.pushable = false;
    this.setFrame(Frame.Crouch);
  }

  /** Nothing to touch until it has got up off the ground. */
  override get canDealContactDamage(): boolean {
    return super.canDealContactDamage && this.mode !== 'pounce-air';
  }

  protected onActivate(time: number): void {
    this.hooks?.sound(SoundKey.BossRoar, 0.7);
    this.hooks?.shake(600, 0.01);
    this.hooks?.burst(this.x, this.y, ASH_TINTS, 26);
    this.setMode('recover', time, 900);
  }

  protected think(time: number, target: Vec2 | null): void {
    const modeOver = time >= this.modeEndsAt;

    switch (this.mode) {
      case 'dormant':
        this.setVelocity(0, 0);
        break;
      case 'stalk':
        this.stalk(target);
        if (modeOver && target) this.startAttack(time, target);
        break;
      case 'lunge-windup':
        this.setVelocity(0, 0);
        if (modeOver) this.startLunge(time);
        break;
      case 'lunging':
        // A wall ends the dash early, with a thud.
        if (modeOver || !this.body.blocked.none) {
          if (!this.body.blocked.none) this.hooks?.shake(160, 0.006);
          this.afterLunge(time, target);
        }
        break;
      case 'pounce-windup':
        this.setVelocity(0, 0);
        if (modeOver) this.startPounce(time);
        break;
      case 'pounce-air':
        // Driven by a tween; landing is handled in its onComplete.
        break;
      case 'rift-windup':
        this.setVelocity(0, 0);
        if (modeOver) this.openRifts(time);
        break;
      case 'recover':
        this.body.velocity.scale(0.85);
        if (modeOver) this.setMode('stalk', time, this.scaled(this.def.idleMs));
        break;
    }

    this.updateVisuals(target);
  }

  protected override onHit(time: number): void {
    if (this.crossedIntoPhaseTwo()) this.enterPhaseTwo(time);
  }

  protected onReset(): void {
    this.mode = 'dormant';
    this.lastAttack = null;
    this.lungesLeft = 0;
    this.clearTint();
    this.setFrame(Frame.Crouch);
  }

  protected override onFlashEnded(): void {
    const winding = this.mode.endsWith('-windup');
    if (winding && !this.isDead) this.setTint(WINDUP_TINT);
  }

  // --- Attacks --------------------------------------------------------------------------------

  /** Circle the player at its preferred range rather than walking straight in. */
  private stalk(target: Vec2 | null): void {
    if (!target) {
      this.setVelocity(0, 0);
      return;
    }
    const toTarget = { x: target.x - this.x, y: target.y - this.y };
    const gap = Math.hypot(toTarget.x, toTarget.y) - this.def.circleRange;
    const towards = normalize(toTarget);
    // Sideways along the circle, plus however much it needs to close or back off.
    const side = { x: -towards.y * this.orbit, y: towards.x * this.orbit };
    const pull = Phaser.Math.Clamp(gap / this.def.circleRange, -1, 1);
    const move = normalize({
      x: side.x + towards.x * pull,
      y: side.y + towards.y * pull,
    });
    this.setVelocity(move.x * this.def.circleSpeed, move.y * this.def.circleSpeed);
  }

  private startAttack(time: number, target: Vec2): void {
    const options: Attack[] = (['lunge', 'pounce', 'rifts'] as const).filter(
      (attack) => attack !== this.lastAttack,
    );
    const attack = Phaser.Utils.Array.GetRandom(options);
    this.lastAttack = attack;
    this.orbit = Math.random() < 0.5 ? 1 : -1;
    this.setVelocity(0, 0);

    switch (attack) {
      case 'lunge':
        this.lungesLeft = this.def.lungeCount + (this.phase === 2 ? 1 : 0);
        this.aimLunge(time, target);
        break;
      case 'pounce': {
        this.pounceTarget = { x: target.x, y: target.y };
        const windup = this.scaled(this.def.pounceWindupMs);
        this.telegraphs.push(
          telegraphCircle(this.scene, target.x, target.y, this.def.pounceRadius, windup),
        );
        this.setTint(WINDUP_TINT);
        this.setFrame(Frame.Crouch);
        this.setMode('pounce-windup', time, windup);
        break;
      }
      case 'rifts': {
        const windup = this.scaled(this.def.riftWindupMs);
        // A ring around where the player is standing, with the middle left open: standing
        // still is safe for exactly as long as it takes to read that, and running is not.
        this.riftTargets = [];
        for (let i = 0; i < this.def.riftCount; i++) {
          const angle = (i / this.def.riftCount) * Math.PI * 2 + Math.random() * 0.4;
          this.riftTargets.push({
            x: target.x + Math.cos(angle) * this.def.riftSpread,
            y: target.y + Math.sin(angle) * this.def.riftSpread,
          });
        }
        for (const spot of this.riftTargets) {
          this.telegraphs.push(
            telegraphCircle(this.scene, spot.x, spot.y, this.def.riftRadius, windup),
          );
        }
        this.setTint(WINDUP_TINT);
        this.setMode('rift-windup', time, windup);
        break;
      }
    }
  }

  private aimLunge(time: number, target: Vec2): void {
    this.lungeDirection = normalize({ x: target.x - this.x, y: target.y - this.y });
    const windup = this.scaled(this.def.lungeWindupMs);
    const angle = Math.atan2(this.lungeDirection.y, this.lungeDirection.x);
    this.telegraphs.push(
      telegraphLine(
        this.scene,
        this.x,
        this.y + 6,
        angle,
        this.def.lungeLength,
        this.def.lungeWidth,
        windup,
      ),
    );
    this.setTint(WINDUP_TINT);
    this.setFrame(Frame.Crouch);
    this.setMode('lunge-windup', time, windup);
  }

  private startLunge(time: number): void {
    this.clearTelegraphs();
    this.clearTint();
    const speed = this.def.lungeSpeed * (this.phase === 2 ? 1.12 : 1);
    this.setVelocity(this.lungeDirection.x * speed, this.lungeDirection.y * speed);
    this.setFrame(Frame.Leap);
    this.setMode('lunging', time, this.def.lungeMs);
  }

  /** Dashes come in a burst: re-aim and go again until the burst is spent. */
  private afterLunge(time: number, target: Vec2 | null): void {
    this.lungesLeft -= 1;
    if (this.lungesLeft > 0 && target) {
      this.setVelocity(0, 0);
      this.aimLunge(time, target);
      return;
    }
    this.startRecover(time);
  }

  private startPounce(time: number): void {
    this.mode = 'pounce-air';
    this.modeEndsAt = Infinity;
    this.clearTint();
    this.setFrame(Frame.Leap);
    this.body.enable = false;
    this.hooks?.sound(SoundKey.Dodge, 0.4);
    this.scene.tweens.add({
      targets: this,
      x: this.pounceTarget.x,
      y: this.pounceTarget.y,
      duration: POUNCE_AIR_MS,
      ease: 'Quad.In',
      onComplete: () => this.landPounce(time + POUNCE_AIR_MS),
    });
    this.scene.tweens.add({ targets: this, scale: 1.3, duration: POUNCE_AIR_MS / 2, yoyo: true });
  }

  private landPounce(time: number): void {
    // The fight may have reset (player defeated) while it was in the air.
    if (this.isDead || this.mode !== 'pounce-air') return;
    this.clearTelegraphs();
    this.body.enable = true;
    this.body.reset(this.x, this.y);
    this.setFrame(Frame.Crouch);
    const { x, y } = this.pounceTarget;
    this.hooks?.damageArea(x, y, this.def.pounceRadius, this.def.pounceDamage);
    this.hooks?.burst(x, y, ASH_TINTS, 26);
    this.hooks?.sound(SoundKey.Slam, 0.6);
    this.hooks?.shake(240, 0.013);
    this.startRecover(time);
  }

  private openRifts(time: number): void {
    this.clearTelegraphs();
    this.clearTint();
    this.hooks?.sound(SoundKey.Crystal, 0.5);
    for (const spot of this.riftTargets) {
      this.hooks?.damageArea(spot.x, spot.y, this.def.riftRadius, this.def.riftDamage);
      this.hooks?.burst(spot.x, spot.y, RIFT_TINTS, 10);
    }
    this.startRecover(time);
  }

  private startRecover(time: number): void {
    this.clearTelegraphs();
    this.clearTint();
    this.setFrame(Frame.RunB);
    this.setMode('recover', time, this.scaled(this.def.recoverMs));
  }

  private enterPhaseTwo(time: number): void {
    this.hooks?.sound(SoundKey.BossRoar, 0.8);
    this.hooks?.shake(650, 0.014);
    this.setTint(WINDUP_TINT);
    this.scene.time.delayedCall(450, () => this.clearTint());
    // It calls the rest of the pack up out of the ash.
    for (let i = 0; i < this.def.packSize; i++) {
      const side = i % 2 ? 1 : -1;
      this.hooks?.summon('wolf', this.x + side * SUMMON_SPREAD, this.y + 12);
    }
    if (this.mode === 'stalk') this.modeEndsAt = Math.min(this.modeEndsAt, time + 400);
  }

  // --- Helpers --------------------------------------------------------------------------------

  private updateVisuals(target: Vec2 | null): void {
    // Face the way it is going, or the player while it is standing still to wind up.
    const vx = this.body.velocity.x;
    if (Math.abs(vx) > 1) this.setFlipX(vx < 0);
    else if (target) this.setFlipX(target.x < this.x);

    if (this.mode === 'stalk') {
      const running = this.body.velocity.lengthSq() > 25;
      this.setFrame(running && Math.floor(this.scene.time.now / 110) % 2 ? Frame.RunA : Frame.RunB);
    }
  }

  private setMode(mode: Mode, time: number, durationMs: number): void {
    this.mode = mode;
    this.modeEndsAt = time + durationMs;
  }
}
