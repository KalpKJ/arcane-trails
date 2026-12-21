import { palette, seededRandom, strip as stripTo } from '../willowbrook/paint.mjs';
import { oak } from '../willowbrook/oak.mjs';

export const out = 'public/assets/woods/';
const strip = (key, w, h, frames, draw) => stripTo(key, w, h, frames, draw, out);
const night = '#1a2033';
const needles = [
  '14283a 1a3a42 224d4a 2d6352 3d7a5b 5a9668 86b97c',
  '17233a 1d3345 26454f 315a5a 427066 5d8b77 8db596',
].map(palette);
const crowns = [
  '152c3a 1d4041 28564a 366d50 4b8656 6fa366 a5c97e',
  '1c2838 28403f 3a5848 527250 718c58 95a766 c5cc85',
].map(palette);

const bark = ['#38293a', '#523a3b', '#7a5548', '#a07c62', '#5d443f', '#8a6a55'];

/** Tiers of drooping boughs. The trunk stays planted and the tip travels furthest. */
function pine(c, frame, kind) {
  const rand = seededRandom(311 + kind),
    n = (k) => Math.floor(rand() * k);
  const p = needles[kind],
    lean = frame - 2;
  for (const [u, v] of [
    [17, 69],
    [38, 70],
    [29, 71],
  ]) {
    c.line(26, 64, u, v - 1, night, 4);
    c.line(27, 64, u + 1, v - 1, '#6b4a42', 2);
  }
  c.rect(23, 46, 10, 23, night);
  c.rect(24, 46, 8, 23, '#523a3b');
  c.rect(24, 50, 3, 18, '#8a5f49');
  c.rect(30, 48, 2, 20, '#38293a');
  const tiers = kind ? 6 : 5;
  for (let i = tiers - 1; i >= 0; i--) {
    const depth = i / (tiers - 1);
    const top = Math.round(3 + depth * 37),
      half = Math.round(8 + depth * (kind ? 15 : 17));
    const cx = 27 + Math.round((lean * (1 - depth)) / 1.1) + (i % 2 ? 1 : -1);
    const drop = 13 + Math.round(depth * 5);
    for (let dx = -half; dx <= half; dx++) {
      const a = Math.abs(dx) / half;
      const y = top + Math.round(a * a * drop * 0.7 + a * 3);
      const end = top + drop + Math.round(a * 4) - (Math.abs(dx) % 5 > 2 ? 3 : 0) + n(3);
      if (end <= y) continue;
      const x = cx + dx;
      c.rect(x, y, 1, end - y + 1, p[0]);
      for (let v = y; v < end; v++) {
        const t = (v - y) / Math.max(1, end - y);
        // Upper-left light: the crest and the left side of every tier.
        const k = 4.6 - t * 3.5 - (dx / half) * 1.05 - depth * 0.35 + rand() * 0.9;
        c.set(x, v, p[Math.max(1, Math.min(5, Math.round(k)))]);
      }
      if (dx < half * 0.35 && n(4) === 0) c.rect(x, y, 2, 1, p[6]);
    }
  }
  c.rect(26 + lean, 1, 2, 5, p[3]);
  c.set(26 + lean, 1, p[6]);
}
for (let i = 0; i < 2; i++) {
  strip('pine' + i, 56, 72, 5, (c, f) => pine(c, f, i));
  strip('oak' + i, 56, 72, 5, (c, f) => oak(c, f, i + 1, crowns[i], bark));
}

for (let type = 0; type < 2; type++)
  strip('fern' + type, 24, 16, 5, (c, f) => {
    c.ellipse(12, 13, 9, 2, '#1c363f80');
    // Fronds arch out from one crown and shift at the tips.
    const reach = type ? [-10, -7, -3, 3, 7, 10] : [-9, -5, 0, 5, 9];
    for (const u of reach) {
      const rise = 11 - Math.abs(u) * 0.55;
      for (let s = 0; s <= 10; s++) {
        const t = s / 10;
        const x = Math.round(12 + u * t + ((f - 2) * t) / 1.5),
          y = Math.round(13 - rise * Math.sin(t * 2.2));
        c.rect(x, y, 1, 2, '#2a5a4b');
        if (s > 1 && s % 2 === 0) {
          c.set(x - 1, y - 1, u < 2 ? '#8fc07f' : '#5b9767');
          c.set(x + 1, y + 1, '#3d7a59');
        }
        c.set(x, y, u < 2 ? '#74ae72' : '#4d8a60');
      }
    }
  });

strip('reeds', 22, 24, 5, (c, f) => {
  const rand = seededRandom(77),
    n = (k) => Math.floor(rand() * k);
  for (let i = 0; i < 10; i++) {
    const x = 3 + n(16),
      h = 9 + n(11),
      tip = x + Math.round(((f - 2) * h) / 13) + n(3) - 1;
    c.line(x, 23, tip, 23 - h, '#24504a', 2);
    c.line(x, 23, tip, 23 - h, i % 2 ? '#76a56b' : '#568a62');
    if (i % 4 === 0) {
      c.rect(tip - 1, 22 - h, 3, 5, '#4d3738');
      c.rect(tip - 1, 22 - h, 1, 4, '#9b6f55');
    }
  }
});

strip('bush', 26, 22, 5, (c, f) => {
  const rand = seededRandom(66),
    n = (k) => Math.floor(rand() * k);
  const p = crowns[0];
  for (const [x, y, r] of [
    [7, 15, 6],
    [18, 15, 7],
    [13, 11, 8],
  ]) {
    const cx = x + (y < 12 ? Math.round((f - 2) / 2) : 0);
    c.ellipse(cx, y, r, r - 1, p[0]);
    c.ellipse(cx, y - 1, r - 1, r - 2, p[2]);
    for (let i = 0; i < r * 5; i++) {
      const a = n(r * 2) - r,
        b = n(r * 2) - r;
      if (a * a + b * b > (r - 2) ** 2) continue;
      const k = Math.max(1, Math.min(5, Math.round(3 - (a + b * 1.7) / r)));
      c.rect(cx + a, y + b, 2, 2, p[k]);
    }
  }
  for (const [x, y] of [
    [6, 14],
    [14, 8],
    [19, 14],
    [11, 15],
  ]) {
    c.rect(x, y, 2, 2, '#6d5c9c');
    c.set(x, y, '#b4a9e0');
  }
});

/** Lit from the upper left, with moss on the crown. */
function boulder(c, cx, cy, rx, ry) {
  c.ellipse(cx, cy, rx, ry, night);
  c.ellipse(cx, cy, rx - 1, ry - 1, '#4a5166');
  c.ellipse(cx - 1, cy - 1, rx - 3, ry - 2, '#68728a');
  c.ellipse(cx - 3, cy - 2, rx - 6, ry - 4, '#8d9aac');
}
strip('rock', 22, 18, 1, (c) => {
  boulder(c, 14, 12, 8, 6);
  boulder(c, 9, 9, 8, 8);
  c.line(9, 5, 12, 11, '#3b4259');
  c.line(12, 11, 10, 14, '#3b4259');
  c.rect(4, 2, 8, 2, '#4d8a60');
  c.rect(3, 4, 4, 1, '#3a7056');
  c.rect(5, 1, 5, 1, '#86b97c');
  c.rect(14, 7, 4, 1, '#4d8a60');
});

strip('crate', 20, 24, 1, (c) => {
  c.box(1, 3, 18, 20, '#7a5644', night);
  c.rect(2, 4, 16, 6, '#a87f5c');
  c.rect(2, 4, 16, 1, '#cfa777');
  c.rect(2, 10, 16, 1, night);
  for (const x of [6, 12]) c.rect(x, 11, 1, 11, '#543a38');
  c.rect(2, 11, 3, 11, '#996f53');
  c.line(4, 20, 14, 12, '#a87f5c', 2);
  c.rect(8, 6, 4, 2, '#5d4238');
});

// One of the guild's trail lights, gone out. The last of it stirs in frames 1 to 3.
strip('waystone', 24, 42, 4, (c, f) => {
  c.ellipse(12, 38, 11, 3, '#1a203388');
  boulder(c, 6, 36, 5, 4);
  boulder(c, 18, 37, 5, 4);
  for (let y = 14; y < 39; y++) {
    const w = 4 + Math.floor((y - 14) / 9);
    c.rect(12 - w, y, w * 2, 1, night);
    c.rect(13 - w, y, w * 2 - 2, 1, '#566077');
    c.rect(13 - w, y, 2, 1, '#93a0b2');
    c.rect(10 + w, y, 1, 1, '#3b4259');
  }
  c.box(5, 13, 14, 4, '#7c8a9f', night);
  c.rect(6, 14, 11, 1, '#aebac6');
  for (const y of [22, 27, 32]) c.rect(10, y, 4, 1, '#3b4259');
  c.line(10, 24, 13, 30, '#3b4259');
  c.rect(5, 34, 5, 3, '#3a7056');
  c.rect(5, 33, 3, 1, '#74ae72');
  const [dark, mid, light] = [
    ['#2b3048', '#4b536d', '#707a92'],
    ['#2b4a58', '#4c7f86', '#94c9c4'],
    ['#2f6f74', '#6ccfc3', '#d8fff3'],
    ['#2b4a58', '#4c7f86', '#94c9c4'],
  ][f];
  for (let i = -7; i <= 6; i++) {
    const w = Math.max(1, Math.round(5 - Math.abs(i + 1) * 0.66));
    c.rect(12 - w, 7 + i, w * 2, 1, night);
    c.rect(13 - w, 7 + i, Math.max(1, w * 2 - 2), 1, mid);
    c.rect(12, 7 + i, Math.max(1, w - 1), 1, dark);
  }
  c.rect(10, 4, 1, 6, light);
  c.line(13, 4, 11, 9, night);
});

strip('glint', 18, 5, 6, (c, f) => {
  const w = [3, 7, 12, 15, 9, 4][f];
  c.rect(9 - Math.floor(w / 2), 2, w, 1, f > 1 && f < 4 ? '#b6e8dc' : '#6fbdb4');
  if (w > 8) c.rect(6 - Math.floor(w / 4), 4, Math.floor(w / 2), 1, '#4c9c9d');
});

strip('leaf', 6, 5, 4, (c, f) => {
  const [w, h] = [
    [4, 2],
    [3, 3],
    [2, 4],
    [3, 3],
  ][f];
  c.rect(1, 1, w, h, '#8f7a4a');
  c.rect(1, 1, w - 1, 1, '#d0b26a');
});

// 0 watching the trail, 1 looking out of the picture, 2 to 5 in the air. Drawn facing right.
strip('crow', 18, 14, 6, (c, f) => {
  const black = '#1b1c2e',
    blue = '#3f4a6b',
    sheen = '#7788a8';
  if (f < 2) {
    c.ellipse(8, 8, 5, 4, black);
    c.rect(1, 9, 5, 2, black);
    c.rect(5, 6, 6, 3, blue);
    c.rect(5, 6, 4, 1, sheen);
    c.ellipse(12, 4, 3, 3, black);
    c.rect(11, 2, 2, 1, blue);
    if (f === 0) {
      c.rect(15, 4, 3, 1, '#6c6a78');
      c.set(13, 3, '#e9f6e0');
    } else {
      c.rect(12, 5, 1, 2, '#6c6a78');
      c.set(11, 3, '#e9f6e0');
      c.set(13, 3, '#e9f6e0');
    }
    c.rect(7, 12, 1, 2, '#565567');
    c.rect(10, 12, 1, 2, '#565567');
    return;
  }
  const lift = [-5, -1, 4, -1][f - 2];
  c.ellipse(9, 7, 5, 2, black);
  c.rect(2, 6, 4, 2, black);
  c.ellipse(14, 6, 2, 2, black);
  c.rect(16, 6, 2, 1, '#6c6a78');
  c.line(9, 6, 5, 6 + lift, black, 3);
  c.line(9, 6, 5, 6 + lift, blue, 1);
  c.line(10, 6, 12, 6 + lift, black, 2);
});
