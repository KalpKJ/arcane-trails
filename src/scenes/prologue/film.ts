import { TextureKey } from '../../assets';
import { GAME_WIDTH as W, GAME_HEIGHT as H } from '../../config';
import { Ashling, Master, Vessel } from './actors';
import { ease, fill, Fire, glow, pivot, random, sparks, surface, type Brush } from './pixels';

export const MORNING = 24.4;
export const DURATION = 27.2;
const BREAK = 19.2;
const IMPACT = 10.35;

// Seconds from the start of the two audio stems. Shots share the same camera
// surface and overlap in time. Only the cut back to Willowbrook is instantaneous.
export class Prologue {
  private ashling: Ashling;
  private master: Master;
  private vessel: Vessel;
  private room;
  private tree;
  private fire = new Fire();
  private storm = surface();

  constructor(get: (key: string) => CanvasImageSource) {
    this.tree = get(TextureKey.CutHeartwood);
    this.room = get(TextureKey.CutBedroom);
    const sky = get(TextureKey.CutMaster);
    this.master = new Master(sky);
    this.ashling = new Ashling(get(TextureKey.CutAshling));
    this.vessel = new Vessel(get(TextureKey.CutVessel));
    // Extend the billowing sky at the edge of the hood behind the entire cast.
    const c = this.storm;
    for (const dir of [-1, 1]) {
      c.save();
      c.translate(240, 0);
      c.scale(dir, 1);
      c.drawImage(sky, 0, 0, 140, 139, 0, 0, 240, H);
      c.restore();
    }
  }

  draw(c: Brush, t: number) {
    c.imageSmoothingEnabled = false;
    fill(c, '#05040a');
    if (t >= MORNING) {
      this.bedroom(c, t - MORNING);
      return;
    }
    if (t < BREAK) {
      if (t < 7.6 || (t >= IMPACT && t < 12.48)) this.heartwood(c, t);
      if (t > 6.22 && t < IMPACT) this.descent(c, t);
      if (t >= IMPACT && t < 11) fill(c, '#ffdf91', 1 - ease(IMPACT, 10.87, t));
      if (t >= 11) this.accusation(c, t);
      c.save();
      c.globalAlpha = ease(0.3, 3.6, t);
      sparks(c, t, 28 + Math.round(97 * ease(2.45, 3.92, t)), 0.28);
      c.restore();
      if (t > 18.4) this.fracture(c, t);
    } else this.afterglow(c, t);
  }

  private heartwood(c: Brush, t: number) {
    const hit = t - IMPACT;
    const blast = ease(0, 1.08, hit);
    c.save();
    c.globalAlpha = ease(2.35, 4.14, t);
    pivot(c, 246, 132, 0, 1 + 0.16 * ease(3, 7, t) + 0.32 * blast);
    if (hit < 0) c.drawImage(this.tree, 0, 0);
    else {
      c.drawImage(this.storm.canvas, 0, 0);
      glow(c, 247, 106, 190, '#ff7320', 0.88);
      for (const side of [-1, 1]) {
        c.save();
        pivot(c, 248, 231, side * blast * 0.74);
        c.clip(
          new Path2D(
            `M250 0 L258 53 L245 84 L253 134 L248 176 L282 220 L267 270 H${side < 0 ? 0 : W} V0Z`,
          ),
        );
        c.drawImage(this.tree, 0, 0);
        c.restore();
      }
    }
    c.save();
    c.globalAlpha *= 1 - ease(0, 0.36, hit);
    // Tongues of flame climbing the split and escaping through the crown.
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= 0.78;
    this.fire.draw(c, t, 244, 67, 23, 137, 1.15, 0.05);
    this.fire.draw(c, t + 0.51, 222, -8, 102, 113, 0.93, -0.4);
    this.fire.draw(c, t + 0.13, 242, 173, 86, 66, 1.1, 0.1);
    c.restore();
    c.restore();
    glow(c, 255, 170, 110, '#ff5c13', 0.32 + Math.sin(t * 9) * 0.11);
    if (hit >= 0) {
      glow(c, 251, 120, 210, '#ff9032', 1 - blast * 0.58);
      this.fire.draw(c, t, 0, 0, W, H, 0.28 + blast * 1.3, -0.38);
      // Pieces of the crown are torn off in the initial shock.
      for (let i = 0; i < 76; i++) {
        const age = hit - random(i) * 0.36;
        if (age < 0) continue;
        const size = 2 + Math.floor(random(i + 25) * 16);
        const direction = random(i + 8) * 2 - 1;
        c.save();
        c.translate(
          248 + direction * (30 + age * 383),
          147 - random(i + 17) * (60 + age * 340) + 221 * age * age,
        );
        c.rotate(age * direction * 9);
        c.beginPath();
        c.moveTo(-size, -2);
        c.lineTo(-1, -size / 3);
        c.lineTo(size, -1);
        c.lineTo(2, size / 5);
        c.lineTo(-size * 0.7, 0);
        c.closePath();
        c.fillStyle = i % 3 ? '#251429' : '#681f22';
        c.fill();
        c.fillStyle = '#ffa035';
        c.fillRect(-size, -2, size, 1);
        c.restore();
      }
    } else {
      c.translate(240, 239);
      c.scale(0.093, 0.093);
      c.translate(-240, -270);
      this.vessel.draw(c, t, 0);
    }
    c.restore();
  }

  private descent(c: Brush, t: number) {
    const swoop = ease(6.22, 7.58, t);
    c.save();
    c.globalAlpha = ease(6.72, 7.24, t);
    c.drawImage(this.storm.canvas, -44 * swoop, -20 * swoop, 530, 300);
    glow(c, 255, 45, 260, '#ac61ca', 0.75);
    this.ashling.draw(c, t);
    c.restore();
    if (t < 7.76)
      this.fire.draw(
        c,
        t,
        0,
        0,
        W,
        H,
        1.47 * Math.sin(Math.PI * ease(6.22, 7.76, t)) - 0.25,
        -0.37,
      );
    fill(c, '#ffb545', ease(10.08, IMPACT, t));
  }

  private accusation(c: Brush, t: number) {
    const enter = ease(11, 12.45, t);
    const turn = ease(15.37, 17.58, t);
    c.save();
    c.globalAlpha = enter;
    c.drawImage(this.storm.canvas, 0, 0);
    glow(c, 240, 122, 164, '#ff5322', 0.64 + 0.16 * Math.sin(8 * t));
    c.globalAlpha *= 1 - ease(15.41, 16.96, t);
    this.master.draw(c, t);
    c.restore();
    // Flames sweep down to reveal the voice, then climb between the two
    // figures as the camera pulls back over the vessel's shoulder.
    const heat = 1.51 * (1 - enter) + 0.24 + 0.87 * turn;
    this.fire.draw(c, t, 0, 0, W, H, heat, -0.48);
    if (turn > 0) {
      c.save();
      c.translate(240, 280 + 29 * (1 - turn));
      const size = 0.12 + 0.88 * ease(15.35, 18.2, t);
      c.scale(size, size);
      c.translate(-240, -270);
      this.vessel.draw(c, t, ease(16.27, 19.12, t));
      c.restore();
    }
  }

  private fracture(c: Brush, t: number) {
    const charge = ease(18.4, BREAK, t);
    c.save();
    c.globalAlpha = charge;
    c.translate(240, 122);
    for (let i = 0; i < 70; i++) {
      c.rotate(2.4);
      c.fillStyle = i % 2 ? '#fffbd0' : '#ffdd86';
      const length = charge * charge * (80 + random(i) * 300);
      c.fillRect(0, 0, length, 1 + random(i + 9) * charge * 5);
    }
    c.restore();
    glow(c, 240, 122, 34 + charge * 270, '#fffccd', charge);
    fill(c, '#fffbe1', ease(19.02, BREAK, t));
  }

  private afterglow(c: Brush, t: number) {
    const age = t - BREAK;
    fill(c, '#fffbe1', 1 - ease(0, 0.62, age));
    c.save();
    c.globalAlpha = 1 - ease(0.36, 4.99, age);
    for (let i = 0; i < 138; i++) {
      const d = (1 - Math.exp(-age * 2)) * (22 + random(i) * 275);
      const x = Math.floor(240 + Math.cos(i * 2.4) * d);
      const y = Math.floor(122 + Math.sin(i * 2.4) * d - age * 12);
      c.fillStyle = i % 4 ? '#ad6142' : '#ffe4a1';
      c.fillRect(x, y, 1, 1);
    }
    glow(c, 240, 112, 86, '#ff7531', 0.44 * Math.exp(-age * 1.5));
    c.restore();
  }

  private bedroom(c: Brush, t: number) {
    c.drawImage(this.room, 0, 0);
    glow(c, 398, 52, 112, '#ffe774', 0.29 + 0.08 * Math.sin(t * 3));
    // Moving bands of sunlight and dust in the shaft.
    for (let i = 0; i < 4; i++) {
      const x = 348 + i * 16 + Math.round(3 * Math.sin(t * 3 + i));
      c.fillStyle = '#ffdf8610';
      c.fill(new Path2D(`M${x} 63 h10 l-218 195 h-41Z`));
    }
    for (let i = 0; i < 61; i++) {
      const y = Math.floor(82 + random(i) * 134 - t * 5);
      const x = Math.floor(401 - y + random(i + 18) * 90 + 6 * Math.sin(i + t * 2));
      c.fillStyle = Math.sin(t * 3 + i) > 0.3 ? '#fff7b9' : '#ffda8c77';
      c.fillRect(x, y, 1, 1);
    }
    this.robin(c, t);
  }

  private robin(c: Brush, t: number) {
    if (t < 0.25) return;
    const flight = ease(0.25, 1.24, t);
    c.save();
    c.beginPath();
    c.rect(354, 33, 74, 84);
    c.clip();
    const hop = Math.sin(Math.PI * ease(1.68, 1.96, t));
    c.translate(
      Math.round(348 + 52 * flight + 6 * ease(1.68, 1.96, t)),
      Math.round(57 + 53 * flight - 14 * Math.sin(flight * Math.PI) - 6 * hop),
    );
    c.scale(0.56 + 0.44 * flight, 0.56 + 0.44 * flight);
    c.fillStyle = '#502836';
    c.fillRect(-5, -4, 10, 8);
    c.fillRect(-4, 4, 1, 3);
    c.fillRect(1, 4, 1, 3);
    c.fillRect(-11, -1, 7, 2);
    c.fillRect(-13, -3, 4, 2);
    c.fillStyle = '#cf5729';
    c.fillRect(0, -3, 6, 6);
    c.fillStyle = '#ffcc67';
    c.fillRect(1, 1, 4, 2);
    const wing = flight === 1 ? 0 : Math.round(Math.sin(t * 39) * 10);
    c.fillStyle = '#301d31';
    c.fill(new Path2D(`M0 -4 L-10 ${wing - 4} L-5 ${wing + 1} L0 2Z`));
    c.translate(0, t > 2.16 && t < 2.42 ? 2 : 0);
    c.fillRect(0, -9, 7, 7);
    c.fillStyle = '#ffeeac';
    c.fillRect(4, -7, 1, 1);
    c.fillRect(7, -5, 3, 1);
    if (t > 1.32 && t < 1.58) c.fillRect(7, -3, 2, 1);
    c.restore();
  }
}
