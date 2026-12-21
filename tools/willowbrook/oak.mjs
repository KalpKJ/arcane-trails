import { seededRandom, ink } from './paint.mjs';

const sunlit = ['#512e2f', '#74402f', '#ad643a', '#ed9c50', '#8d5034', '#d88848'];

/** One frame of an oak. `p` runs from the deepest leaf shadow to the lit tips. */
export function oak(c, frame, kind, p, bark = sunlit) {
  const rand = seededRandom(973 + kind);
  const n = (k) => Math.floor(rand() * k);
  const lean = frame - 2;
  // Roots and boughs stay planted. Only the leaf clusters catch the wind.
  for (const [x, y, u, v] of [
    [25, 65, 18, 69],
    [28, 64, 38, 69],
    [27, 60, 27, 70],
    [25, 55, 10, 39],
    [29, 55, 45, 35],
    [28, 60, 30, 30],
  ]) {
    c.line(x - 2, y - 2, u - 2, v - 2, ink, 5);
    c.line(x - 1, y - 1, u - 1, v - 1, bark[4], 3);
    c.line(x - 1, y - 1, u - 1, v - 1, bark[5]);
  }
  for (let y = 40; y < 69; y++) {
    const w = 5 + Math.max(0, y - 63),
      x = 27 + Math.round(Math.sin(y / 6) * 2);
    c.rect(x - w, y, w * 2, 1, ink);
    c.rect(x - w + 1, y, w * 2 - 2, 1, y < 56 ? bark[0] : bark[1]);
    if (y > 52) c.rect(x - w + 2, y, 3, 1, bark[2]);
    if (y > 56 && y < 66) c.rect(x - w + 2, y, 1, 1, bark[3]);
    c.rect(x + 1, y, 1, 1, '#4e2d28');
  }
  for (let i = 0; i < 15; i++) {
    const x = 10 + n(13) + (i % 2) * 20,
      y = 66 + n(5);
    c.rect(x, y, 3, 2, p[1]);
    c.line(x, y, x - 2, y - 3, p[3], 2);
    c.line(x, y, x + 1, y - 3, p[5]);
  }
  // Lobed masses, shaded from deep teal to warm yellow-green at the tips.
  const clusters = [
    [27, 39, 22],
    [13, 42, 11],
    [41, 42, 11],
    [28, 46, 10],
    [13, 30, 12],
    [39, 29, 14],
    [27, 32, 15],
    [20, 18, 12],
    [35, 19, 11],
    [27, 11, 10],
  ];
  for (const [x, y, r] of clusters) {
    const cx = x + n(3) - 1 + Math.round((lean * (54 - y)) / 45),
      cy = y + n(3) - 1 + Math.round((lean * (x - 27)) / 24);
    const lobes = [];
    for (let i = 0; i < 13; i++) {
      const a = (i * 2 * Math.PI) / 13;
      lobes.push([
        cx + Math.round(Math.cos(a) * (r - 4)),
        cy + Math.round(Math.sin(a) * (r - 4)),
        3 + n(4),
      ]);
    }
    c.ellipse(cx, cy, r, r, p[0]);
    for (const [a, b, s] of lobes) c.ellipse(a, b, s, s, p[0]);
    for (const [a, b, s] of lobes) c.ellipse(a, b - 1, s - 1, s - 1, p[b > cy ? 1 : 2]);
    c.ellipse(cx - 1, cy - 1, r - 1, r - 1, p[2]);
    for (let i = 0; i < r * 6; i++) {
      const a = n(r * 2) - r,
        b = n(r * 2) - r;
      if (a * a + b * b > r * r) continue;
      const k = Math.max(1, Math.min(5, Math.round(3.4 - (a + b * 2) / r + rand() - 0.013 * cy)));
      const u = cx + a,
        v = cy + b;
      c.rect(u - 1, v + 1, 4, 2, p[k - 1]);
      c.rect(u - 2, v, 4, 2, p[k]);
      c.rect(u, v - 2, 3, 2, p[k]);
      if (k > 2 && n(3) === 0) c.rect(u - 1, v - 2, 2, 1, p[k + 1]);
    }
  }
}
