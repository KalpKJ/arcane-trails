import { strip, palette, seededRandom, ink } from './paint.mjs';
const leaves = [
  '173d39 1e5743 2e7047 488c47 6eaa47 9cc94c d9e675',
  '183742 195043 206748 328654 53a753 86c354 c4df71',
  '2d3940 245444 447344 699446 92b843 bfd956 f9e982',
].map(palette);

function oak(c, frame, kind) {
  const rand = seededRandom(973 + kind);
  const n = (k) => Math.floor(rand() * k);
  const p = leaves[kind];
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
    c.line(x - 1, y - 1, u - 1, v - 1, '#8d5034', 3);
    c.line(x - 1, y - 1, u - 1, v - 1, '#d88848');
  }
  for (let y = 40; y < 69; y++) {
    const w = 5 + Math.max(0, y - 63),
      x = 27 + Math.round(Math.sin(y / 6) * 2);
    c.rect(x - w, y, w * 2, 1, ink);
    c.rect(x - w + 1, y, w * 2 - 2, 1, y < 56 ? '#512e2f' : '#74402f');
    if (y > 52) c.rect(x - w + 2, y, 3, 1, '#ad643a');
    if (y > 56 && y < 66) c.rect(x - w + 2, y, 1, 1, '#ed9c50');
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
for (let i = 0; i < 3; i++) strip('oak' + i, 56, 72, 5, (c, f) => oak(c, f, i));
for (let type = 0; type < 4; type++)
  strip('tuft' + type, 20, 14, 5, (c, f) => {
    const rand = seededRandom(187 + type),
      n = (k) => Math.floor(rand() * k);
    c.ellipse(10, 11, 8, 2, '#274b4180');
    for (let j = 0; j < (type === 0 ? 5 : 8); j++) {
      const x = 4 + n(13),
        h = 2 + n(type === 0 ? 4 : 6),
        y = 10 + n(3),
        u = x + Math.round(((f - 2) * h) / 7) + n(5) - 2;
      c.line(x, y, u, y - h + 1, '#346b42', 2);
      c.line(x, y - 1, u, y - h, '#b2d655');
      if (type > 1 && j % 3 === 1)
        c.flower(u, y - h, ['#ffe486', '#fffadc', '#ff9376'][Math.floor(j / 3)]);
    }
  });
for (let type = 0; type < 2; type++)
  strip('garden' + type, 112, 44, 5, (c, f) => {
    const rand = seededRandom(400 + type),
      n = (k) => Math.floor(rand() * k);
    c.box(0, 12, 112, 32, '#8c5038');
    for (let x = 1; x < 110; x += 11) {
      c.box(x, 37, 11, 7, '#9c5b3e');
      c.rect(x + 1, 38, 9, 2, '#d79751');
      c.set(x + 2, 40, '#4a2f2c');
    }
    for (let j = 0; j < 2; j++) {
      const y = 18 + j * 15;
      c.rect(2, y - 4, 108, 8, '#5b3730');
      for (let i = 0; i < 10; i++) {
        const x = 6 + i * 11;
        c.ellipse(x, y + 3, 6, 3, '#432933');
        for (let k = 0; k < 9; k++) {
          const h = 4 + n(8),
            u = x + n(9) - 4 + Math.round(((f - 2) * h) / 10);
          c.line(x, y + 3, u, y - h, '#234a3a', 2);
          c.ellipse(u, y - h + 2, 2, 4, type ? '#408150' : '#609631');
          c.line(u - 2, y - h, u, y - h + 3, type ? '#8ccd79' : '#b8d851');
          if (k % 4 === 0) {
            c.rect(u, y - h - 2, 2, 5, type ? '#98429c' : '#df7233');
            c.rect(u - 1, y - h - 1, 2, 3, type ? '#d588fa' : '#ffce52');
            c.set(u, y - h - 2, '#fff1c4');
          }
        }
      }
    }
  });
