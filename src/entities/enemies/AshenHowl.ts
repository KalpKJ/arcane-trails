import { paint } from '../pixelShapes';
import { lane, wedge } from './telegraph';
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
/** How far the pack runs, centred on where the player stood. */
const PACK_RUN = 360;
const order: Attack[] = ['hunt', 'claw', 'howl'];

/** Each attack locks its aim when the tell begins. The same geometry draws it and resolves hits. */
export class AshenHowl extends Boss<AshenHowlDef> {
  private mode: Mode = 'dormant';
  private attack: Attack = 'hunt';
  private next = 0;
  private until = 0;
  private preparedAt = 0;
  private aim = 0;
  private origin: Vec2 = { x: 0, y: 0 };
  /** The first of each lane's sprites is the wolf. The rest are its afterimages. */
  private lanes: { sprites: Phaser.GameObjects.Image[]; y: number; direction: number }[] = [];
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
      this.setFrame(this.attack === 'claw' ? 3 : 1);
      this.hooks?.sound(this.attack === 'howl' ? SoundKey.BossRoar : SoundKey.Dodge, 0.5);
    }
    const elapsed = Math.max(0, time - this.until) / 1000;
    const striking = this.mode === 'strike';
    const { x, y } = this.origin;
    const progress = Phaser.Math.Clamp(
      (time - this.preparedAt) / (this.until - this.preparedAt),
      0,
      1,
    );
    if (this.attack === 'claw') {
      const r = this.def.clawReach;
      if (striking) this.drawClaws(Phaser.Math.Clamp(elapsed / 0.135, 0, 1));
      else wedge(this.effects, x, y, r, this.aim, CLAW_ARC, progress, PINK);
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
      this.drawWave(safe, striking ? radius : 18 + 44 * (1 - progress), progress, striking);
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
      const travel = Math.min(PACK_RUN, elapsed * PACK_SPEED);
      for (const { sprites, y: laneY, direction } of this.lanes) {
        const start = x - (direction * PACK_RUN) / 2;
        const head = start + direction * travel;
        if (!striking) {
          const angle = direction > 0 ? 0 : Math.PI;
          lane(this.effects, start, laneY, angle, PACK_RUN, LANE_WIDTH, progress, PINK);
        }
        sprites.forEach((sprite, i) =>
          sprite
            .setPosition(Math.round(head - direction * i * 13), laneY - 8)
            .setFrame(striking ? Math.floor(time / 90 + i) % 2 : 2)
            .setVisible(striking || i === 0),
        );
        if (
          striking &&
          !this.hit &&
          Math.abs(target.y - laneY) <= LANE_WIDTH / 2 &&
          crossed(start + direction * this.previous, head, target.x, 12)
        )
          this.damage(target, this.def.packDamage, { x: target.x - direction * 20, y: target.y });
      }
      this.previous = travel;
      if (travel >= PACK_RUN) this.rest(time);
    }
  }

  /** Three claws racing round the wedge, each thinning out behind its tip. */
  private drawClaws(sweep: number) {
    const { x, y } = this.origin;
    const r = this.def.clawReach;
    const lead = 0.22 + 0.78 * sweep;
    const cut = { colour: 0xfff4fb, alpha: 1 },
      glow = { colour: PINK, alpha: 0.75 };
    paint(this.effects, x, y, r, r, (dx, dy) => {
      const angle = Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.aim);
      const behind = lead - (angle + CLAW_ARC) / (2 * CLAW_ARC);
      if (behind < 0 || behind > 0.75 || Math.abs(angle) > CLAW_ARC) return null;
      const d = Math.hypot(dx, dy);
      const off = Math.min(...[3, 13, 23].map((inset) => Math.abs(d - (r - inset))));
      const thick = 3 * (1 - behind / 0.75);
      return off < thick * 0.5 ? cut : off < thick ? glow : null;
    });
  }

  /** The wave itself, and the opening in it with gold arrows pointing through. */
  private drawWave(safe: number, radius: number, progress: number, striking: boolean) {
    const { x, y } = this.origin;
    const cos = Math.cos(safe),
      sin = Math.sin(safe);
    const reach = Math.max(140, radius + 8);
    const crest = { colour: 0xf0fdff, alpha: 1 },
      body = { colour: ICE, alpha: 0.7 },
      wake = { colour: ICE, alpha: 0.24 },
      open = { colour: 0x80ffd3, alpha: 0.15 },
      edge = { colour: 0x80ffd3, alpha: 0.5 },
      arrow = { colour: 0xffefa6, alpha: 1 };
    paint(this.effects, x, y, reach, reach, (dx, dy) => {
      const d = Math.hypot(dx, dy);
      const ahead = dx * cos + dy * sin;
      const side = Math.abs(dy * cos - dx * sin);
      const inside = ahead * Math.sin(HOWL_GAP) - side * Math.cos(HOWL_GAP);
      if (inside >= 0) {
        if (d > reach) return null;
        const step = ahead + side - progress * 10;
        if (side < 7 && step > 44 && step < 88 && (step - 44) % 16 < 2.4) return arrow;
        return inside < 1 ? edge : open;
      }
      const behind = radius - d;
      // Drawing breath: a faint ring closing in, which cannot hurt anyone yet.
      if (!striking) return behind >= 0 && behind < 2 ? body : null;
      if (behind < 0 || behind > 13) return null;
      return behind < 1.5 ? crest : behind < 5 ? body : wake;
    });
  }

  private damage(target: Vec2, power: number, source: Vec2 = this.origin) {
    this.hit = true;
    this.hooks?.damageArea(target.x, target.y, 1, power, source);
  }
  private prepare(time: number, target: Vec2, gap: number) {
    this.attack = order[this.next++ % order.length];
    if (this.attack === 'claw' && gap > this.def.clawReach + 10) this.attack = 'hunt';
    this.orbit *= -1;
    this.mode = 'windup';
    this.preparedAt = time;
    this.until = time + this.scaled(this.attack === 'claw' ? 820 : 1050);
    this.setVelocity(0);
    this.hit = false;
    this.previous = 0;
    this.aim = Math.atan2(target.y - this.body.center.y, target.x - this.x);
    this.origin = { x: this.x, y: this.body.center.y };
    this.setFrame(2);
    if (this.attack === 'hunt') {
      this.origin = { ...target };
      const count = this.phase === 2 ? 2 : 1;
      for (let i = -count; i <= count; i++) {
        const direction = i % 2 ? -1 : 1;
        const sprites = [0.92, 0.4, 0.18].map((alpha) =>
          this.scene.add
            .image(target.x - (direction * PACK_RUN) / 2, target.y + i * 48 - 8, TextureKey.Wolf, 2)
            .setAlpha(alpha)
            .setTint(0xef80ff)
            .setFlipX(direction < 0)
            .setDepth(510 - alpha),
        );
        this.lanes.push({ sprites, y: target.y + i * 48, direction });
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
    for (const { sprites } of this.lanes) for (const sprite of sprites) sprite.destroy();
    this.lanes = [];
  }
  override destroy(fromScene?: boolean) {
    if (!this.scene) return;
    this.clean();
    this.effects.destroy();
    super.destroy(fromScene);
  }
}
