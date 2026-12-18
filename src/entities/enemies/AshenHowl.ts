import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../../assets';
import { ASHEN_HOWL, type AshenHowlDef } from '../../data/enemies';
import { normalize, type Vec2 } from '../../utils/vector';
import { Boss } from './Boss';
import {
  CLAW_ARC,
  HOWL_GAP,
  WAVE_SPEED,
  PACK_SPEED,
  LANE_WIDTH,
  insideArc,
  crossed,
} from './howlPatterns';

type Attack = 'claw' | 'howl' | 'hunt';
type Mode = 'dormant' | 'stalk' | 'windup' | 'strike' | 'recover';
const PINK = 0xff76cc,
  ICE = 0x94f2ff;
const order: Attack[] = ['hunt', 'claw', 'howl'];

/** Each attack locks its aim when the tell begins. The same geometry draws it and resolves hits. */
export class AshenHowl extends Boss<AshenHowlDef> {
  private mode: Mode = 'dormant';
  private attack: Attack = 'hunt';
  private next = 0;
  private until = 0;
  private aim = 0;
  private origin: Vec2 = { x: 0, y: 0 };
  private lanes: { sprite: Phaser.GameObjects.Image; y: number; direction: number }[] = [];
  private effects: Phaser.GameObjects.Graphics;
  private previous = 0;
  private hit = false;
  private orbit = 1;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ASHEN_HOWL);
    this.body.setSize(44, 20).setOffset(9, 41);
    this.body.pushable = false;
    this.effects = scene.add.graphics().setDepth(8);
    this.setFrame(2);
  }
  override get canDealContactDamage() {
    return super.canDealContactDamage && this.mode === 'stalk';
  }
  protected onActivate(time: number) {
    this.hooks?.sound(SoundKey.BossRoar, 0.7);
    this.hooks?.shake(500, 0.009);
    this.hooks?.burst(this.x, this.y, [PINK, ICE], 24);
    this.rest(time, 1000);
  }
  protected onReset() {
    this.clean();
    this.mode = 'dormant';
    this.next = 0;
    this.setFrame(2);
  }
  protected override onHit(time: number) {
    if (!this.crossedIntoPhaseTwo()) return;
    this.hooks?.sound(SoundKey.BossRoar, 0.65);
    this.hooks?.burst(this.x, this.y, [PINK, 0x864da9], 32);
    if (this.mode === 'stalk') this.until = Math.min(this.until, time + 340);
  }
  protected think(time: number, target: Vec2 | null) {
    if (!target || this.mode === 'dormant') {
      this.setVelocity(0);
      return;
    }
    if (this.mode === 'recover') {
      if (time >= this.until) {
        this.mode = 'stalk';
        this.until = time + this.scaled(this.def.idleMs);
      }
      return;
    }
    if (this.mode === 'stalk') {
      const delta = { x: target.x - this.x, y: target.y - this.body.center.y };
      const toward = normalize(delta);
      const gap = Math.hypot(delta.x, delta.y);
      const pull = Phaser.Math.Clamp((gap - this.def.circleRange) / 46, -1, 2);
      const speed = this.def.circleSpeed * (this.phase === 2 ? 1.45 : 1);
      const motion = normalize({
        x: toward.x * pull - toward.y * this.orbit,
        y: toward.y * pull + toward.x * this.orbit,
      });
      this.setVelocity(motion.x * speed, motion.y * speed);
      this.setFlipX(delta.x < 0).setFrame(Math.floor(time / 105) % 2);
      if (time >= this.until) this.prepare(time, target, gap);
      return;
    }
    this.effects.clear();
    if (this.mode === 'windup' && time >= this.until) {
      this.mode = 'strike';
      this.clearTint().setFrame(this.attack === 'claw' ? 3 : 1);
      this.hooks?.sound(this.attack === 'howl' ? SoundKey.BossRoar : SoundKey.Dodge, 0.5);
    }
    const elapsed = Math.max(0, time - this.until) / 1000;
    const striking = this.mode === 'strike';
    const { x, y } = this.origin;
    if (this.attack === 'claw') {
      const r = this.def.clawReach;
      const start = this.aim - CLAW_ARC,
        end = this.aim + CLAW_ARC;
      this.effects
        .fillStyle(PINK, striking ? 0.36 : 0.17)
        .beginPath()
        .moveTo(x, y)
        .arc(x, y, r, start, end, false)
        .closePath()
        .fillPath();
      for (const radius of striking ? [r, r - 8, r - 16] : [r]) {
        this.effects
          .lineStyle(striking ? 3 : 1, striking ? 0xffdef7 : PINK)
          .beginPath()
          .arc(x, y, radius, start, end, false)
          .strokePath();
      }
      if (
        striking &&
        !this.hit &&
        Math.hypot(target.x - x, target.y - y) <= r &&
        insideArc(this.origin, target, this.aim, CLAW_ARC)
      )
        this.damage(target, this.def.clawDamage);
      if (elapsed > 0.16) this.rest(time);
    } else if (this.attack === 'howl') {
      // A single moving wave. The open wedge points away from the original target.
      const safe = this.aim + Math.PI * 0.45;
      const radius = 18 + elapsed * WAVE_SPEED;
      const start = safe + HOWL_GAP,
        end = safe + 2 * Math.PI - HOWL_GAP;
      this.effects
        .lineStyle(5, ICE, 0.28)
        .beginPath()
        .arc(x, y, radius, start, end, false)
        .strokePath();
      this.effects
        .lineStyle(1.5, ICE)
        .beginPath()
        .arc(x, y, radius, start, end, false)
        .strokePath();
      for (const a of [start, end])
        this.effects
          .lineStyle(1, ICE, 0.6)
          .lineBetween(x, y, x + Math.cos(a) * 140, y + Math.sin(a) * 140);
      if (
        striking &&
        !this.hit &&
        !insideArc(this.origin, target, safe, HOWL_GAP) &&
        crossed(this.previous, radius, Math.hypot(target.x - x, target.y - y), 6)
      )
        this.damage(target, this.def.howlDamage);
      this.previous = radius;
      if (radius > 236) this.rest(time);
    } else {
      // Alternating spectral wolves run along parallel paths. They pass through trees.
      const travel = elapsed * PACK_SPEED;
      for (const lane of this.lanes) {
        const left = x - 180;
        if (!striking)
          this.effects
            .fillStyle(PINK, 0.18)
            .fillRect(left, lane.y - LANE_WIDTH / 2, 360, LANE_WIDTH);
        this.effects.lineStyle(1, PINK, 0.65).lineBetween(left, lane.y, left + 360, lane.y);
        const start = x - lane.direction * 180;
        const head = start + lane.direction * travel;
        lane.sprite
          .setPosition(head, lane.y - 8)
          .setFrame(striking ? Math.floor(time / 90) % 2 : 2)
          .setAlpha(striking ? 0.93 : 0.55);
        if (
          striking &&
          !this.hit &&
          Math.abs(target.y - lane.y) <= LANE_WIDTH / 2 &&
          crossed(start + lane.direction * this.previous, head, target.x, 12)
        )
          this.damage(target, this.def.packDamage);
      }
      this.previous = travel;
      if (travel > 360) this.rest(time);
    }
  }
  private damage(target: Vec2, power: number) {
    this.hit = true;
    this.hooks?.damageArea(target.x, target.y, 1, power);
  }
  private prepare(time: number, target: Vec2, gap: number) {
    this.attack = order[this.next++ % order.length];
    if (this.attack === 'claw' && gap > this.def.clawReach + 10) this.attack = 'hunt';
    this.orbit *= -1;
    this.mode = 'windup';
    this.until = time + this.scaled(this.attack === 'claw' ? 820 : 1050);
    this.setVelocity(0);
    this.hit = false;
    this.previous = 0;
    this.aim = Math.atan2(target.y - this.body.center.y, target.x - this.x);
    this.origin = { x: this.x, y: this.body.center.y };
    this.setTint(this.attack === 'howl' ? ICE : PINK).setFrame(2);
    if (this.attack === 'hunt') {
      this.origin = { ...target };
      const count = this.phase === 2 ? 2 : 1;
      for (let i = -count; i <= count; i++) {
        const direction = i % 2 ? -1 : 1;
        const sprite = this.scene.add
          .image(target.x - direction * 180, target.y + i * 48 - 8, TextureKey.Wolf, 2)
          .setAlpha(0.55)
          .setTint(0xef80ff)
          .setFlipX(direction < 0)
          .setDepth(510);
        this.lanes.push({ sprite, y: target.y + i * 48, direction });
      }
    }
  }
  private rest(time: number, ms = this.scaled(this.def.recoverMs)) {
    this.clean();
    this.mode = 'recover';
    this.until = time + ms;
    this.setVelocity(0);
    this.setFrame(2);
  }
  private clean() {
    this.effects.clear();
    this.clearTint();
    for (const lane of this.lanes) lane.sprite.destroy();
    this.lanes = [];
  }
  override destroy(fromScene?: boolean) {
    if (!this.scene) return;
    this.clean();
    this.effects.destroy();
    super.destroy(fromScene);
  }
}
