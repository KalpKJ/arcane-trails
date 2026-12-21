import { strip, ink, seededRandom } from './paint.mjs';

const stone = '#696078',
  slate = '#403e5c',
  lit = '#e8cd9e',
  sun = '#fff1c4',
  white = '#f3ffff',
  foam = '#9dfffa',
  blue = '#21b5d5',
  deep = '#225989',
  gold = '#ffaa3d';
strip('fountain', 72, 74, 12, (c, f) => {
  const t = (f * Math.PI) / 6,
    rand = seededRandom(8);
  function basin(x, y, w, h) {
    for (let j = 7; j >= 0; j--)
      c.ellipse(
        x,
        y + j,
        w,
        h,
        j === 7 ? ink : j > 4 ? slate : j === 4 ? stone : j > 1 ? '#b39183' : lit,
      );
    c.ellipse(x, y, w - 1, h - 1, sun);
    c.ellipse(x, y, w - 3, h - 2, slate);
    c.ellipse(x, y + 1, w - 4, h - 3, deep);
    c.ellipse(x, y + 2, w - 5, h - 4, blue);
    c.ellipse(x, y + 3, w - 7, h - 5, '#4ee4e9');
    for (let i = 1; i < 8; i++) {
      const a = (i * Math.PI) / 8;
      const u = x + Math.round((w - 1) * Math.cos(a)),
        v = y + Math.floor((h - 1) * Math.sin(a));
      c.rect(u, v, 1, 7, stone);
      c.rect(u - 1, v, 1, 4, lit);
    }
  }
  basin(36, 50, 34, 16);
  for (let i = 0; i < 25; i++) {
    const x = 13 + Math.floor(rand() * 46),
      y = 46 + Math.floor(rand() * 13);
    c.rect(x + Math.round(2 * Math.cos(i + t)), y, 2 + (i % 4), 1, i % 2 ? foam : blue);
  }
  for (const dir of [-1, 1]) {
    const x = 36 + dir * 20;
    const r = 3 + (f % 6);
    for (const dy of [-1, 1])
      c.rect(x - r + 2, 53 + dy * Math.floor(r / 3), r * 2 - 4, 1, f % 6 > 3 ? foam : white);
    for (let j = 0; j < 6; j++) {
      const k = (j * 2 + f) % 12;
      c.rect(
        x + (j % 2 ? -1 : 1) * Math.round(k * 0.7),
        52 - Math.round((k * (12 - k)) / 7),
        1,
        2,
        white,
      );
    }
  }
  c.ellipse(36, 51, 13, 5, slate);
  c.ellipse(36, 49, 12, 4, lit);
  c.box(28, 34, 16, 15, stone);
  c.rect(30, 37, 4, 10, lit);
  c.rect(34, 38, 2, 9, sun);
  c.rect(27, 44, 18, 3, slate);
  c.rect(28, 44, 16, 1, gold);
  basin(36, 28, 21, 9);
  for (const dir of [-1, 1]) {
    // Water follows a parabola. Broken bright streaks travel down each fall.
    for (let j = 0; j < 22; j++) {
      const x = 36 + dir * (18 + Math.round(Math.sin(j / 8) * 3)),
        y = 31 + j;
      c.rect(x - 2, y, 5, 1, blue);
      c.rect(x - 1, y, 3, 1, foam);
      if ((j - f * 2 + 24) % 8 < 4) c.rect(x - 2, y, 2, 1, white);
    }
    for (let j = 0; j <= 16; j++) {
      const y = 15 + Math.round(0.145 * (j - 4) * (j - 4) + Math.sin(t) * 0.7);
      c.rect(35 + dir * j, y, 3, 4, blue);
      c.rect(35 + dir * j, y, 2, 2, foam);
      if ((j - f + 12) % 4 < 2) c.set(36 + dir * j, y, white);
    }
    c.ellipse(36 + dir * 20, 52, 5, 2, foam);
    c.ellipse(36 + dir * 20, 51, 3, 1, white);
  }
  c.ellipse(36, 28, 8, 3, slate);
  c.box(31, 15, 10, 14, stone);
  c.rect(33, 17, 3, 10, lit);
  c.box(29, 15, 14, 5, gold);
  c.rect(30, 16, 12, 1, sun);
  const y = 8 + Math.round(Math.sin(t));
  for (let i = -6; i <= 6; i++) {
    const w = 5 - Math.round(Math.abs(i) * 0.75);
    c.rect(36 - w, y + i, 2 * w + 1, 1, deep);
    c.rect(37 - w, y + i, 2 * w - 1, 1, foam);
  }
  c.rect(34, y - 2, 2, 5, white);
  for (const [x, y, k] of [
    [11, 49, 0],
    [46, 57, 4],
    [41, 26, 8],
    [54, 44, 6],
  ]) {
    const r = Math.max(0, 2 - Math.abs(((f + k) % 12) - 4));
    c.rect(x - r, y, r * 2 + 1, 1, white);
    c.rect(x, y - r, 1, r * 2 + 1, white);
  }
});
