// Run with node tools/generate-scenery.mjs. The base of each sprite fits its Tiled footprint.
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';

const out = 'public/assets/sprites';
const ink = '#291d2b',
  wood = '#54302b',
  oak = '#985335',
  light = '#cf8951',
  gold = '#ffcf70';

// Small tufts tie the foundations and roots into the grass.
function fern(c, x, y) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      c.rect(x + side * i, y - i, 2, 2, '#234432');
      c.rect(x + side * i, y - i - 1, 2, 1, '#79ac47');
    }
  }
  c.rect(x, y - 5, 2, 6, '#477b37');
  c.set(x, y - 6, '#b8ce5f');
}

function tree(seed, greens) {
  const c = new PixelCanvas(44, 62);
  const rand = seededRandom(seed);
  c.ellipse(22, 58, 15, 4, '#18372a88');
  for (let y = 31; y < 60; y++) {
    const w = 5 + Math.max(0, y - 54);
    const x = 22 + Math.round(2 * Math.sin(y / 6));
    c.rect(x - w, y, 2 * w, 1, ink);
    c.rect(x - w + 1, y, 2 * w - 3, 1, wood);
    c.rect(x - w + 1, y, 2, 1, oak);
    if (y % 9 < 7) c.set(x - 1, y, oak);
  }
  for (const [cx, cy, r] of [
    [22, 27, 19],
    [12, 34, 11],
    [32, 34, 11],
    [22, 37, 10],
    [11, 23, 11],
    [32, 22, 11],
    [21, 24, 12],
    [15, 14, 10],
    [28, 14, 10],
    [22, 9, 9],
  ]) {
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      c.ellipse(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4), 4, 4, greens[0]);
    }
    c.ellipse(cx, cy, r - 1, r - 1, greens[1]);
    c.ellipse(cx - 1, cy - 2, r - 2, r - 3, greens[2]);
    for (let i = 0; i < r * 4; i++) {
      const x = Math.floor(rand() * (r * 2) - r),
        y = Math.floor(rand() * (r * 2) - r);
      if (x * x + y * y > (r - 2) ** 2) continue;
      const tone = Math.max(1, Math.min(4, Math.floor(2.7 - (x + y * 2) / r + rand())));
      c.rect(cx + x, cy + y, 3, 1, greens[tone]);
      c.rect(cx + x + 1, cy + y - 1, 2, 1, greens[tone]);
    }
  }
  fern(c, seed === 1 ? 12 : 30, 58);
  c.save(out + '/oak-' + seed + '.png');
}
tree(1, ['#14352c', '#1f513a', '#317043', '#529345', '#91bd54']);
tree(2, ['#122f2b', '#194836', '#21623e', '#38834d', '#78aa51']);

function house(tiles, roof) {
  const w = tiles * 16,
    door = Math.floor(tiles / 2) * 16 + 8;
  const c = new PixelCanvas(w, 106),
    rand = seededRandom(tiles);
  const box = (x, y, width, height, fill) => {
    c.rect(x, y, width, height, ink);
    c.rect(x + 1, y + 1, width - 2, height - 2, fill);
  };
  // Stone footing, plaster, timber posts and diagonal braces.
  box(3, 55, w - 6, 51, '#deb57c');
  for (let i = 0; i < w; i++)
    c.rect(Math.floor(rand() * (w - 12)) + 5, 60 + Math.floor(rand() * 36), 2, 1, '#c99968');
  for (let x = 4; x < w - 5; x += 10) box(x, 98, 10, 7, rand() < 0.5 ? '#78636a' : '#907777');
  for (const x of [5, door - 23, door + 18, w - 10]) {
    for (let i = 0; i < 13; i++) c.rect(x + (x < w / 2 ? i : -i), 72 - i, 5, 3, wood);
    box(x, 58, 5, 43, wood);
    c.rect(x + 1, 61, 1, 37, oak);
  }
  for (const x of [26, w - 26]) {
    box(x - 10, 69, 20, 25, wood);
    box(x - 7, 71, 14, 20, '#e59047');
    c.rect(x - 5, 73, 10, 15, '#ffdc83');
    c.rect(x - 1, 71, 2, 20, wood);
    c.rect(x - 7, 79, 14, 2, wood);
    box(x - 13, 91, 26, 5, oak);
    for (let i = -10; i <= 10; i += 2) {
      const y = 88 + Math.floor(rand() * 4);
      c.rect(x + i, y, 3, 4, '#365737');
      c.rect(x + i, y, 2, 2, i % 4 ? '#d35951' : '#92b954');
    }
  }
  // Offset chimney and overlapping rows of clay or slate shingles.
  box(15, 2, 14, 25, '#846364');
  box(13, 1, 18, 5, '#af8273');
  for (let y = 9; y < 22; y += 4) c.rect(16, y, 12, 1, wood);
  for (let row = 0; row < 10; row++) {
    const y = 12 + row * 5,
      inset = 10 - row;
    c.rect(inset, y, w - 2 * inset, 7, ink);
    for (let x = inset + 1; x < w - inset - 1; x++) {
      const dx = (x + (row % 2) * 4) % 8;
      if (!dx) continue;
      const shade = rand() < 0.08 ? 1 : 2;
      c.rect(x, y, 1, dx === 1 || dx === 7 ? 4 : 5, roof[shade]);
      c.set(x, y, roof[3]);
      c.set(x, y + 4, roof[1]);
    }
  }
  box(0, 60, w, 5, wood);
  c.rect(2, 61, w - 4, 1, light);
  // Peaked entrance and a recessed arched door.
  box(door - 14, 64, 28, 41, wood);
  for (let x = -11; x <= 11; x++) {
    const top = 66 + Math.floor((x * x) / 20);
    c.rect(door + x, top, 1, 104 - top, (x + 12) % 4 === 0 ? wood : oak);
    c.set(door + x, top, light);
  }
  for (const y of [79, 96]) c.rect(door - 11, y, 8, 2, ink);
  c.rect(door + 6, 86, 2, 3, gold);
  for (let i = 0; i < 27; i++) {
    c.rect(door - i, 35 + i, 1, 29 - i, wood);
    c.rect(door + i, 35 + i, 1, 29 - i, wood);
    for (const side of [-1, 1]) {
      const x = door + i * side;
      c.rect(x, 32 + i, 1, 6, ink);
      c.rect(x, 33 + i, 1, 3, light);
    }
  }
  for (let i = -7; i <= 7; i++) {
    const h = 7 - Math.abs(i);
    c.rect(door + i, 53 - h, 1, 2 * h + 1, gold);
    if (h > 2) c.rect(door + i, 55 - h, 1, 2 * h - 3, roof[1]);
  }
  for (const side of [-1, 1]) {
    const x = door + side * 21;
    box(x - 3, 73, 7, 10, gold);
    c.rect(x - 1, 75, 3, 5, '#fff6bf');
    c.rect(x - 4, 72, 9, 2, ink);
  }
  for (const x of [9, 15, w - 10]) fern(c, x, 104);
  c.save(out + '/house-' + tiles + '.png');
}
house(8, [ink, '#823e35', '#b95638', '#eb8853']);
house(9, [ink, '#214551', '#306868', '#599782']);
house(12, [ink, '#612c38', '#993d3b', '#da6950']);

// The central three tiles descend into the Hollow from the north.
// The side piers and back wall cover the existing five-by-two stone barrier.
function hollowSteps() {
  const c = new PixelCanvas(80, 32);
  const rand = seededRandom(182);
  const stone = (x, y, w, h) => {
    c.rect(x, y, w, h, '#201d2d');
    c.rect(x + 1, y + 1, w - 2, h - 2, '#474458');
    c.rect(x + 1, y + 1, w - 2, h - 4, rand() < 0.5 ? '#706979' : '#625f71');
    c.rect(x + 2, y + 1, w - 4, 1, '#aaa1a0');
    c.rect(x + 1, y + 2, 1, h - 5, '#928997');
  };
  c.rect(0, 16, 80, 16, '#201d2d');
  for (let i = 0; i < 5; i++) stone(i * 16, 23, 16, 9);
  for (let i = 0; i < 6; i++) stone(i * 12 + 4, 16, 12, 8);
  c.rect(16, 0, 48, 16, '#100f1d');
  ['#9c9290', '#786f76', '#534d60', '#343045', '#211e31'].forEach((tone, i) => {
    c.rect(16 + i * 2, i * 3, 48 - i * 4, 2, tone);
    c.rect(
      16 + i * 2,
      i * 3,
      48 - i * 4,
      1,
      ['#c3b5a1', '#938d90', '#676578', '#46435a', '#302c40'][i],
    );
  });
  for (const x of [0, 64]) {
    for (let i = 0; i < 4; i++) stone(x, 8 * i, 16, 8);
    stone(x, 3, 16, 14);
    for (let i = -4; i <= 4; i++) {
      const h = 5 - Math.abs(i);
      c.rect(x + 8 + i, 10 - h, 1, h * 2, '#212635');
      if (h > 1) c.rect(x + 8 + i, 11 - h, 1, h * 2 - 2, '#56bed0');
    }
    c.rect(x + 7, 7, 2, 5, '#edfff8');
    fern(c, x + 6, 30);
  }
  for (let x = 18; x < 63; x += 9) c.rect(x, 25, 5, 2, '#504e62');
  c.save(out + '/hollow-steps.png');
}
hollowSteps();
