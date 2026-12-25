import { arcHeight, rushLength } from '../../systems/combatMotion';
import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../../assets';
import { MIRE_HEART, type MireHeartDef } from '../../data/enemies';
import { settleBody } from '../../utils/body';
import { normalize, type Vec2 } from '../../utils/vector';
import { Boss } from './Boss';
import { playEffect } from '../effects';
import { paint, shadow } from '../pixelShapes';
import { telegraphCircle, telegraphLine } from './telegraph';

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

const SLAM_AIR_MS = 260;
/** From the middle of the sprite down to the middle of its body. */
const FOOT_DROP = 18;
/** Running into the rock leaves it open for this long. Bait it, then hit it. */
const STUN_MS = 1800;
/** The second charge of a pair is aimed faster than the first. */
const FOLLOW_UP = 0.65;
const SPORE_SPREAD = 56;
const SPORE = {
  shell: { colour: 0x441d57, alpha: 1 },
  pulp: { colour: 0xdc82fb, alpha: 1 },
  glint: { colour: 0xfff8ce, alpha: 1 },
};
const SPORE_TINTS = [0xc15cff, 0x7a4a8a, 0xd4f5b0];
const SLAM_TINTS = [0x3d5a3a, 0x7fa070, 0x221e28];

/**
 * The Mire Heart: the first boss. Sleeps until the player enters its arena, then cycles
 * through three telegraphed attacks. Below half health it summons slimes and speeds up.
 */
export class MireHeart extends Boss<MireHeartDef> {
  private mode: Mode = 'dormant';
  private modeEndsAt = 0;
  private lastAttack: Attack | null = null;
  private chargeDirection: Vec2 = { x: 0, y: 1 };
  private slamTarget: Vec2 = { x: 0, y: 0 };

  private sporeTargets: Vec2[] = [];
  private followUps = 0;
  private chargeSpeed = 0;
  private stunned = false;
  private warningStart = 0;
  private warningEnd = 0;
  private jumpFrom: Vec2 = { x: 0, y: 0 };
  private readonly effects: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, MIRE_HEART);
    // The mound spans x5-58, base y62 in its 64px frame.
    this.body.setSize(40, 24).setOffset(12, 38);
    this.body.pushable = false;
    this.effects = scene.add.graphics().setDepth(10);
  }

  /** No contact damage while in the air during a slam, on top of the shared dormant rule. */
  override get canDealContactDamage(): boolean {
    return super.canDealContactDamage && this.mode !== 'slam-air';
  }

  protected onActivate(time: number): void {
    this.hooks?.sound(SoundKey.BossRoar, 0.6);
    this.hooks?.shake(400, 0.006);
    this.setMode('idle', time, 1200);
  }

  protected think(time: number, target: Vec2 | null): void {
    const modeOver = time >= this.modeEndsAt;
    this.effects.clear();
    if (this.telegraphs.length) {
      const p = Phaser.Math.Clamp(
        (time - this.warningStart) / (this.warningEnd - this.warningStart),
        0,
        1,
      );
      for (const warning of this.telegraphs) warning.draw(p);
      if (this.mode === 'spore-windup') this.drawSpores(p);
    }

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
        if (!this.body.blocked.none) this.stun(time);
        else if (modeOver) {
          if (this.followUps > 0 && target) {
            this.followUps--;
            this.setVelocity(0, 0);
            this.aimCharge(time, target, this.scaled(this.def.chargeWindupMs) * FOLLOW_UP);
          } else this.startRecover(time);
        }
        break;
      case 'slam-windup':
        this.setVelocity(0, 0);
        if (modeOver) this.startSlamJump(time);
        break;
      case 'slam-air':
        this.jump(time);
        break;
      case 'spore-windup':
        this.setVelocity(0, 0);
        if (modeOver) this.burstSpores(time);
        break;
      case 'recover':
        if (this.stunned) {
          for (let i = 0; i < 3; i++) {
            const a = time / 185 + (i * Math.PI * 2) / 3;
            const x = Math.round(this.x + 16 * Math.cos(a)),
              y = Math.round(this.y - 20 + 5 * Math.sin(a));
            this.effects
              .fillStyle(0xffdf75)
              .fillRect(x - 2, y, 5, 1)
              .fillRect(x, y - 2, 1, 5);
          }
        }
        if (modeOver) {
          this.stunned = false;
          this.setFrame(Frame.Rest);
          this.setMode('idle', time, this.scaled(this.def.idleMs));
        }
        break;
    }
    if (this.mode !== 'idle' && this.mode !== 'dormant') this.setScale(1);
  }

  protected override onHit(time: number): void {
    if (this.crossedIntoPhaseTwo()) this.enterPhaseTwo(time);
  }

  protected onReset(): void {
    this.effects.clear();
    this.stunned = false;
    this.body.enable = true;
    this.setScale(1);
    this.lastAttack = null;
    this.mode = 'dormant';
    this.setFrame(Frame.Rest);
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
      case 'charge':
        // Below half health the charges come in pairs.
        this.followUps = this.phase === 2 ? 1 : 0;
        this.aimCharge(time, target, this.scaled(this.def.chargeWindupMs));
        break;
      case 'slam': {
        // Land clear of the ward in the doorway, even on a player who is standing in it.
        this.slamTarget = this.inArena(target, this.body.width, this.body.height);
        const { x, y } = this.slamTarget;
        const windup = this.scaled(this.def.slamWindupMs);
        this.telegraphs.push(telegraphCircle(this.scene, x, y, this.def.slamRadius));
        this.setFrame(Frame.Squash);
        this.setMode('slam-windup', time, windup);
        break;
      }
      case 'spores': {
        const windup = this.scaled(this.def.sporeWindupMs);
        const count = this.def.sporeCount + (this.phase === 2 ? 2 : 0);
        // One spore always lands on the player; the rest scatter around them.
        this.sporeTargets = [{ x: target.x, y: target.y }];
        const offset = Phaser.Math.FloatBetween(0, 2 * Math.PI);
        for (let i = 1; i < count; i++) {
          const angle = offset + ((i - 1) * 2 * Math.PI) / (count - 1);
          const spot = {
            x: target.x + Math.cos(angle) * SPORE_SPREAD,
            y: target.y + Math.sin(angle) * SPORE_SPREAD,
          };
          this.sporeTargets.push(this.inArena(spot, this.def.sporeRadius, this.def.sporeRadius));
        }
        for (const spot of this.sporeTargets) {
          this.telegraphs.push(
            telegraphCircle(this.scene, spot.x, spot.y, this.def.sporeRadius, 0xe395ff),
          );
        }
        this.setFrame(Frame.Stretch);
        this.setMode('spore-windup', time, windup);
        break;
      }
    }
  }

  private aimCharge(time: number, target: Vec2, windup: number): void {
    this.chargeDirection = normalize({ x: target.x - this.x, y: target.y - this.body.center.y });
    this.chargeSpeed = this.def.chargeSpeed * (this.phase === 2 ? 1.15 : 1);
    const angle = Math.atan2(this.chargeDirection.y, this.chargeDirection.x);
    this.telegraphs.push(
      telegraphLine(
        this.scene,
        this.x,
        this.body.center.y,
        angle,
        rushLength(this.chargeSpeed, this.def.chargeMs),
        this.body.height,
      ),
    );
    this.setFrame(Frame.Squash);
    this.setMode('charge-windup', time, windup);
  }

  private stun(time: number): void {
    this.stunned = true;
    this.followUps = 0;
    this.setVelocity(0, 0);
    this.setFrame(Frame.Squash);
    this.hooks?.shake(220, 0.008);
    this.hooks?.sound(SoundKey.Slam, 0.5);
    playEffect(this.scene, TextureKey.SlamDust, this.x, this.y + FOOT_DROP, this.depth + 1);
    this.hooks?.burst(this.x, this.y + 16, SLAM_TINTS, 10);
    this.setMode('recover', time, STUN_MS);
  }

  private startCharge(time: number): void {
    this.clearTelegraphs();
    const speed = this.chargeSpeed;
    this.setVelocity(this.chargeDirection.x * speed, this.chargeDirection.y * speed);
    this.setFrame(Frame.Stretch);
    this.setMode('charging', time, this.def.chargeMs);
  }

  private startSlamJump(time: number): void {
    this.setMode('slam-air', time, SLAM_AIR_MS);
    this.jumpFrom = { x: this.x, y: this.y };
    this.setFrame(Frame.Stretch);
    this.body.enable = false;
    this.hooks?.sound(SoundKey.Dodge, 0.4);
  }

  /** Keep the flight, shadow and damage on the same clock. Resetting the fight
   * cannot leave a tween behind to move a respawned boss. */
  private jump(time: number) {
    const p = Math.min(1, 1 - (this.modeEndsAt - time) / SLAM_AIR_MS);
    const x = Phaser.Math.Linear(this.jumpFrom.x, this.slamTarget.x, p);
    const y = Phaser.Math.Linear(this.jumpFrom.y, this.slamTarget.y - FOOT_DROP, p);
    shadow(this.effects, x, y + FOOT_DROP, 46 - arcHeight(p) * 0.4, 0x170e28, 0.4);
    this.setPosition(x, y - arcHeight(p));
    if (p >= 1) this.landSlam(time);
  }

  private drawSpores(p: number) {
    for (const target of this.sporeTargets) {
      const x = Phaser.Math.Linear(this.x, target.x, p);
      const y = Phaser.Math.Linear(this.y - 15, target.y, p) - arcHeight(p);
      paint(this.effects, x, y, 5, 5, (dx, dy) => {
        const d = Math.hypot(dx, dy);
        if (d > 5) return null;
        return d > 3.6
          ? SPORE.shell
          : Math.hypot(dx + 1.5, dy + 1.5) < 1.5
            ? SPORE.glint
            : SPORE.pulp;
      });
    }
  }

  override destroy(fromScene?: boolean) {
    if (!this.scene) return;
    this.effects.destroy();
    super.destroy(fromScene);
  }

  private landSlam(time: number): void {
    // The fight may have reset (player defeated) while the boss was in the air.
    if (this.isDead || this.mode !== 'slam-air') return;
    this.clearTelegraphs();
    this.body.enable = true;
    this.body.reset(this.x, this.y);
    settleBody(this.body);
    this.setFrame(Frame.Squash);
    const { x, y } = this.slamTarget;
    this.hooks?.damageArea(x, y, this.def.slamRadius, this.def.slamDamage);
    // Behind the Heart, so the dust rolls out from under it.
    playEffect(this.scene, TextureKey.SlamDust, x, y, this.depth - 1);
    for (let i = 0; i < 6; i++) {
      const angle = ((i + 0.5) / 6) * Math.PI * 2;
      const reach = this.def.slamRadius * 0.9;
      playEffect(
        this.scene,
        TextureKey.Dust,
        x + Math.cos(angle) * reach,
        y + Math.sin(angle) * reach * 0.7,
      );
    }
    this.hooks?.burst(x, y, SLAM_TINTS, 14);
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
    this.setVelocity(0).setFrame(Frame.Squash);
    this.effects.clear();
    this.setMode('recover', time, this.scaled(this.def.recoverMs));
  }

  private enterPhaseTwo(time: number): void {
    this.hooks?.sound(SoundKey.BossRoar, 0.7);
    this.hooks?.shake(500, 0.01);
    this.setTint(0xff9adf);
    this.scene.time.delayedCall(400, () => this.clearTint());
    // Call for help from either side of the arena.
    for (const side of [-48, 48]) {
      const { x, y } = this.inArena({ x: this.x + side, y: this.y + 16 }, 24, 24);
      this.hooks?.summon('slime', x, y);
    }
    if (this.mode === 'idle') this.modeEndsAt = Math.min(this.modeEndsAt, time + 500);
  }

  // --- Helpers --------------------------------------------------------------------------------

  private inArena(point: Vec2, width: number, height: number): Vec2 {
    return this.hooks?.keepInside(point, width, height) ?? point;
  }

  private setMode(mode: Mode, time: number, durationMs: number): void {
    if (mode.endsWith('-windup')) {
      this.warningStart = time;
      this.warningEnd = time + durationMs + (mode === 'slam-windup' ? SLAM_AIR_MS : 0);
    }
    this.mode = mode;
    this.modeEndsAt = time + durationMs;
  }
}
