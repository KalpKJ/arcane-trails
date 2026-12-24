import { TextureKey } from '../../assets';
import { MEMORY, MORNING, RETURN, DURATION } from './timeline';
import { ease, fill, glow, pivot, random, type Brush } from './pixels';
import { spell } from './magic';

export class Homecoming {
  private room;
  private waking;
  private yard;
  private rowan;
  private child;

  constructor(get: (key: string) => CanvasImageSource) {
    this.room = get('room-home');
    this.waking = get('waking');
    this.yard = get(TextureKey.CutYard);
    this.rowan = get(TextureKey.NpcGuildmaster);
    this.child = get(TextureKey.NpcChildBoy);
  }

  draw(c: Brush, t: number) {
    const memory = t >= MEMORY && t < RETURN;
    if (memory) this.training(c, t);
    else this.bedroom(c, t);
    for (const at of [MEMORY, RETURN]) {
      const dissolve = 1 - ease(0, 0.44, Math.abs(at - t));
      if (dissolve) fill(c, '#fff1c4', dissolve);
    }
  }

  private bedroom(c: Brush, t: number) {
    const u = t - MORNING;
    const close = 1 - ease(RETURN, DURATION - 0.06, t);
    const zoom = 1 + close * (2.5 + 0.6 * ease(0, 6, u));
    c.save();
    c.translate(240, 135);
    c.scale(zoom, zoom);
    c.translate(-240 + 99 * close, -135 + close * (43 - 10 * ease(0, 4, u)));
    c.drawImage(this.room, 0, 0);
    const frame = [1.95, 2.26, 2.45, 2.64, 2.85].filter((start) => u >= start).length;
    const yawn = ease(2.35, 3.13, u) - ease(3.35, 4.11, u);
    c.drawImage(this.waking, frame * 64, 0, 64, 80, 108, 92 - Math.round(yawn), 64, 80);
    const edge = 125 + Math.round(46 * ease(1.94, 2.85, u));
    if (edge < 171) c.drawImage(this.room, edge, 99, 171 - edge, 39, edge, 99, 171 - edge, 39);
    if (frame === 5 && yawn > 0.2) {
      c.fillStyle = '#512732';
      c.fillRect(119, 103, 2, Math.round(2 * yawn));
    }
    // Window light moves independently of the room. Settle on the exact
    // home background and seated sprite used by wakeAtHome.
    c.globalAlpha = close;
    for (const x of [139, 154]) {
      const drift = 4 * Math.sin(u * 1.7 + x);
      c.fillStyle = '#ffdf8026';
      c.fill(new Path2D('M' + x + ' 38 l11 0 L' + (x - 42 + drift) + ' 142 l-25 0Z'));
    }
    glow(c, 147, 50, 80, '#fff59b', 0.53 + 0.08 * Math.sin(t * 2));
    glow(c, 116, 113, 54, '#ffce57', 0.28);
    this.motes(c, t, 84, 54, 89, 78);
    c.restore();
    if (u < 0.65) fill(c, '#000000', 1 - ease(0, 0.65, u));
  }

  private motes(c: Brush, t: number, x: number, y: number, w: number, h: number) {
    for (let i = 0; i < 36; i++) {
      c.fillStyle = i % 3 ? '#fffad79c' : '#ffce8187';
      const u = (random(i) + t * 0.074) % 1;
      const v = (random(i + 37) + t * 0.064) % 1;
      c.fillRect(Math.round(x + u * w), Math.round(y + v * h + 4 * Math.sin(2 * t + i)), 1, 1);
    }
  }

  private training(c: Brush, t: number) {
    c.save();
    const practice = t < 62.6;
    const meditating = !practice && t < 66.4;
    const approach = ease(MEMORY, RETURN, t);
    pivot(c, 230, 147, 0, 1.03 + 0.11 * approach);
    c.drawImage(this.yard, 0, 0);
    const beats = [59.5, 60.5, 61.5];
    const distance = Math.min(...beats.map((hit) => Math.abs(t - hit)));
    const strike = practice ? 1 - ease(0, 0.41, distance) : 0;
    for (const kid of [false, true]) {
      const sign = kid ? 1 : -1;
      const base = kid ? 164 : 306;
      const x = base + sign * Math.round(15 * strike);
      const y = 194;
      const size = kid ? 3.65 : 3;
      const actor = kid ? this.child : this.rowan;
      c.save();
      c.translate(x, y);
      c.fillStyle = '#7f4e3880';
      c.beginPath();
      c.ellipse(4, 0, 33, 5, 0, 0, Math.PI * 2);
      c.fill();
      if (meditating) {
        const breath = Math.round(Math.sin(t * 3) * 2);
        const height = kid ? 34 : 29;
        c.drawImage(
          actor,
          0,
          0,
          48,
          height,
          -24 * size,
          -height * size - 11 + breath,
          48 * size,
          height * size,
        );
        c.fillStyle = kid ? '#3c2d27' : '#473c45';
        c.fillRect(-28, -16, 56, 13);
        c.fillRect(-32, -13, 64, 8);
        c.fillRect(-23, -8, 46, 8);
        c.fillStyle = kid ? '#865e44' : '#e0c397';
        for (const leg of [-1, 1]) {
          c.save();
          c.scale(leg, 1);
          c.fillRect(9, -15, 16, 7);
          c.fillRect(18, -12, 11, 5);
          c.fillRect(-2, -10, 22, 6);
          c.restore();
        }
        c.fillStyle = '#dda475';
        c.fillRect(-24, -20 + breath, 9, 7);
        c.fillRect(15, -20 + breath, 9, 7);
        glow(c, 0, -20, 31 + breath * 4, '#ffcf75', 0.31);
      } else {
        const stride = practice && strike > 0.33 ? 1 : 0;
        c.drawImage(
          actor,
          stride * 48,
          kid ? 96 : 48,
          48,
          48,
          -24 * size,
          -42 * size,
          48 * size,
          48 * size,
        );
        c.scale(sign, 1);
        const hand = kid ? -37 : -60;
        c.translate(13, hand);
        c.fillStyle = kid ? '#623824' : '#ffdb9a';
        c.fillRect(-4, 0, 27, 10);
        c.fillStyle = kid ? '#371f17' : '#956039';
        c.fillRect(-4, 8, 27, 3);
        c.fillRect(17, 0, 3, 8);
        c.fillStyle = '#eab487';
        c.fillRect(20, -2, 10, 10);
        if (practice) {
          c.translate(25, 0);
          c.rotate((kid ? -0.08 : -0.17) + (kid ? 0.61 : 1.32) * strike);
          c.fillStyle = '#512b21';
          c.fillRect(-4, -62, 9, 74);
          c.fillRect(-11, -9, 22, 6);
          c.fillStyle = '#dda462';
          c.fillRect(-2, -60, 5, 50);
          c.fillRect(-9, -8, 18, 3);
        } else {
          const start = kid ? 68.35 : 66.45;
          const power = ease(start, start + 1.2, t);
          const launch = ease(70, 71.4, t);
          spell(c, t, 25 + launch * 35, -19 - 76 * launch, power * (kid ? 10 : 14), '#4fd9d0');
        }
      }
      c.restore();
    }
    if (distance < 0.19) spell(c, t, 234, 127, 6 * (1 - distance / 0.19), '#ffa636');
    this.motes(c, t, 0, 0, 480, 220);
    glow(c, 65, 21, 153, '#f7cd65', 0.24 + 0.07 * Math.sin(t * 2));
    c.restore();
  }
}
