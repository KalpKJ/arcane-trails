import { ease, glow, random, type Brush } from './pixels';

// Sparks spiral in faster as the centre brightens. The same gesture echoes
// between the doomed spell in the capital and the lesson in Willowbrook.
export function spell(c: Brush, t: number, x: number, y: number, size: number, hue: string) {
  if (size < 0.5) return;
  c.save();
  c.translate(x, y);
  glow(c, 0, 0, size * 3, hue, 0.66);
  c.fillStyle = '#fff6bc';
  for (let i = 0; i < 40; i++) {
    const u = (t * 0.83 + random(i)) % 1;
    const a = i * 2.4 + u * 3 + t;
    const r = size * (0.3 + 3 * (1 - u) ** 2);
    c.fillRect(Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a)), 1 + Math.floor(2 * u), 2);
  }
  c.fillStyle = hue;
  for (let i = 0; i < 2; i++) {
    const r = size * (i ? 0.58 : 1) * (0.89 + 0.09 * Math.sin(t * 11));
    for (let j = -Math.floor(r); j <= r; j++) {
      const w = Math.ceil(Math.sqrt(r * r - j * j));
      c.fillRect(-w, j, w * 2, 1);
    }
    c.fillStyle = '#fff9d8';
  }
  glow(c, 0, 0, size * 1.7, '#ffd489', 0.78);
  c.restore();
}

export function staff(c: Brush, t: number) {
  const raise = ease(35, 36.65, t);
  c.save();
  c.translate(-17, -36 - raise * 16);
  c.rotate(-0.27 + raise * 0.26);
  c.fillStyle = '#190c26';
  c.fillRect(-2, 0, 5, 58);
  c.fillStyle = '#a56959';
  c.fillRect(-1, 0, 1, 56);
  c.fillStyle = '#e19d5e';
  c.fillRect(-4, 0, 9, 3);
  c.fillRect(-6, -8, 2, 9);
  c.fillRect(5, -8, 2, 9);
  c.fillRect(-2, 5, 5, 2);
  c.fillStyle = '#ad67e7';
  c.fillRect(-3, -8, 7, 7);
  spell(c, t, 0, -5, 2 + raise * (5 + Math.sin(t * 7)), '#a742ff');
  c.restore();
}

export function rider(c: Brush, t: number) {
  const descend = ease(22.55, 24.45, t);
  const settle = ease(24.45, 24.61, t) - ease(24.61, 25.1, t);
  c.save();
  c.translate(218 + 15 * (1 - descend), 27 - 132 * (1 - descend));
  glow(c, 0, -32, 50, '#a357ee', 0.26 + 0.18 * Math.sin(t * 3));
  c.fillStyle = '#100b18';
  c.fillRect(-8, -13, 6, 14);
  c.fillRect(3, -13, 6, 14);
  c.translate(0, 4 * settle);
  // The hem blows out behind him as he touches down.
  const hem = Math.round(5 * Math.sin(t * 6));
  c.fillStyle = '#21122e';
  c.fill(
    new Path2D(
      'M-7 -42 L10 -40 L16 -26 L33 ' +
        (-16 + hem) +
        ' L22 -15 L28 ' +
        (-10 + hem) +
        ' L7 -7 L-13 -4Z',
    ),
  );
  c.fillStyle = '#0d0813';
  c.fill(new Path2D('M-12 -36 L0 -39 L10 -35 L13 -9 L-14 -7Z'));
  c.fillStyle = '#583153';
  c.fill(new Path2D('M-12 -40 L-6 -53 L1 -56 L8 -51 L14 -35 L1 -31Z'));
  c.fillStyle = '#080510';
  c.fill(new Path2D('M-11 -40 L-4 -52 L2 -50 L9 -38 L-2 -33Z'));
  c.fillStyle = '#f8a25f';
  c.fillRect(-9, -48, 2, 7);
  const y = -24 - ease(35, 36.65, t) * 15;
  c.fillStyle = '#180e23';
  c.fillRect(-18, y, 15, 7);
  staff(c, t);
  c.fillStyle = '#784561';
  c.fillRect(-19, y, 5, 4);
  c.restore();
}
