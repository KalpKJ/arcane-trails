// Generates original placeholder art for the world: tiles, props, enemies and objects.
// Run with: npm run assets:placeholder
//
// NOTE: the player and villager sprites are NOT generated here any more — they are real
// 48x48 art under public/assets/sprites/ (see characters/ for the PixelLab exports). This
// script only draws the tileset, enemies and interactive props, so running it can never
// overwrite the character art.
import path from 'node:path';
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';

const OUT = path.resolve('public/assets');
const T = 16;

/** Copies a block from one canvas into another, leaving transparent source pixels alone. */
function blit(dst, src, sx, sy, w, h, dx, dy) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (src.width * (sy + y) + (sx + x)) * 4;
      if (src.png.data[si + 3] === 0) continue;
      const di = (dst.width * (dy + y) + (dx + x)) * 4;
      for (let k = 0; k < 4; k++) dst.png.data[di + k] = src.png.data[si + k];
    }
  }
}

// ---------------------------------------------------------------------------
// Tileset: 30 tiles in one row. Index order is relied on by the map generators.
// 0 grass, 1 flowers, 2 path, 3 water, 4 tree, 5 rock, 6 bush, 7 tall grass,
// 8 plaza, 9 fence, 10 roof, 11 roof eave, 12 wall, 13 window, 14 door, 15 crate,
// 16 cave floor, 17 mossy floor, 18 cave wall, 19 wall face, 20 boulder, 21 cave mouth,
// 22 cracked floor, 23 stalagmite,
// 24-29 big tree (2 tiles wide x 3 tall: 24/25 crown, 26/27 canopy, 28/29 trunk)
// ---------------------------------------------------------------------------
function drawTileset() {
  const c = new PixelCanvas(T * 30, T);
  const rand = seededRandom(1234);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  // Textured grass base, reused by every grassy tile.
  const grass = (ox) => {
    c.rect(ox, 0, T, T, '#55903e');
    for (let i = 0; i < 70; i++) {
      const x = ox + Math.floor(rand() * T);
      const y = Math.floor(rand() * T);
      c.set(x, y, pick(['#436f2e', '#436f2e', '#639f4b', '#74b257']));
    }
    // A few upright blades for texture.
    for (let i = 0; i < 5; i++) {
      const x = ox + 1 + Math.floor(rand() * (T - 2));
      const y = 4 + Math.floor(rand() * (T - 8));
      c.set(x, y, '#3a6329');
      c.set(x, y + 1, '#3a6329');
      c.set(x, y - 1, '#7cc063');
    }
  };

  // 0 grass
  grass(0);

  // 1 flowers
  grass(16);
  for (const [x, y, petal, glow] of [
    [3, 4, '#f0d264', '#fff0a8'],
    [11, 6, '#e07a9a', '#f6b4c6'],
    [6, 12, '#e8e2d0', '#ffffff'],
  ]) {
    c.set(16 + x, y - 1, petal);
    c.set(16 + x - 1, y, petal);
    c.set(16 + x + 1, y, petal);
    c.set(16 + x, y + 1, petal);
    c.set(16 + x - 1, y - 1, glow);
    c.set(16 + x, y, '#c8862a');
  }

  // 2 dirt path
  c.rect(32, 0, T, T, '#ad8457');
  for (let i = 0; i < 46; i++) {
    const x = 32 + Math.floor(rand() * T);
    const y = Math.floor(rand() * T);
    c.set(x, y, pick(['#956f45', '#956f45', '#c0a079', '#80602f']));
  }
  for (const [px, py] of [
    [3, 5],
    [10, 4],
    [6, 11],
    [12, 12],
  ]) {
    c.rect(32 + px, py, 2, 2, '#9a9088');
    c.set(32 + px, py, '#bcb4aa');
    c.set(32 + px + 1, py + 1, '#6f675f');
  }

  // 3 water (gentle depth gradient with ripples)
  for (let y = 0; y < T; y++) {
    const col = y < 5 ? '#4f8bca' : y < 11 ? '#3f7cbb' : '#356fa8';
    c.rect(48, y, T, 1, col);
  }
  for (const [x, y, w] of [
    [2, 3, 4],
    [8, 6, 5],
    [4, 10, 3],
    [10, 12, 4],
  ]) {
    c.rect(48 + x, y, w, 1, '#79b2e4');
  }
  for (const [x, y] of [
    [5, 4],
    [11, 7],
    [3, 12],
  ]) {
    c.set(48 + x, y, '#c3e2f6');
  }

  // 4 tree (one-tile placeholder with a layered, textured canopy)
  grass(64);
  c.rect(64 + 7, 10, 3, 6, '#4a321f');
  c.rect(64 + 7, 10, 1, 6, '#6b4a2f');
  c.set(64 + 9, 10, '#3a2518');
  c.ellipse(64 + 8, 6.5, 7.5, 6.5, '#163b21');
  c.ellipse(64 + 8, 6.5, 6.6, 5.6, '#2a5f33');
  c.ellipse(64 + 7, 5.8, 5, 4.2, '#3b8244');
  c.ellipse(64 + 6, 4.8, 3, 2.4, '#54a258');
  const leaf = ['#1d4527', '#357a3c', '#58a85c'];
  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2;
    const rr = rand();
    const x = 64 + 8 + Math.round(Math.cos(a) * 6 * rr);
    const y = 6 + Math.round(Math.sin(a) * 5 * rr);
    c.set(x, y, pick(leaf));
  }

  // 5 rock
  grass(80);
  c.ellipse(80 + 8, 13, 6, 1.5, '#1c2a1a');
  c.ellipse(80 + 8, 10, 6.5, 5, '#3a3642');
  c.ellipse(80 + 8, 10, 5.5, 4, '#6f6a79');
  c.ellipse(80 + 7, 8.5, 3, 2, '#9a94a6');
  c.rect(80 + 9, 9, 1, 4, '#2e2a35');
  c.set(80 + 6, 7, '#c2bcce');

  // 6 bush
  grass(96);
  c.ellipse(96 + 8, 10.5, 7.5, 5.5, '#163b21');
  c.ellipse(96 + 8, 10, 6.6, 4.6, '#2f6b37');
  c.ellipse(96 + 7, 9, 4.5, 3, '#4a9a4a');
  for (const [x, y] of [
    [5, 9],
    [10, 11],
    [8, 8],
  ]) {
    c.set(96 + x, y, '#c0384a');
    c.set(96 + x, y - 1, '#e06a7a');
  }
  for (let i = 0; i < 6; i++) {
    c.set(96 + 3 + Math.floor(rand() * 10), 7 + Math.floor(rand() * 6), '#58a85c');
  }

  // 7 tall grass (decorative, walkable)
  grass(112);
  for (let i = 0; i < 8; i++) {
    const x = 112 + 2 + Math.floor(rand() * 12);
    const y = 4 + Math.floor(rand() * 9);
    c.set(x, y + 2, '#2f5a26');
    c.set(x, y + 1, '#3a7330');
    c.set(x, y, '#3a7330');
    c.set(x - 1, y + 2, '#3a7330');
    c.set(x + 1, y + 1, '#6fb556');
  }

  // --- Village tiles ---------------------------------------------------------
  // 8 stone plaza (irregular cobbles with mortar)
  c.rect(128, 0, T, T, '#6c665f');
  const cobbles = [
    [1, 1, 6, 6],
    [8, 1, 6, 5],
    [1, 8, 5, 7],
    [7, 8, 7, 6],
    [8, 7, 6, 3],
  ];
  const cobbleTone = ['#b2aca2', '#a69f95', '#bcb6ac'];
  cobbles.forEach(([x, y, w, h], i) => {
    c.rect(128 + x, y, w, h, cobbleTone[i % cobbleTone.length]);
    c.rect(128 + x, y, w, 1, '#c9c3b9');
    c.rect(128 + x, y + h - 1, w, 1, '#55504a');
    c.rect(128 + x + w - 1, y, 1, h, '#55504a');
  });

  // 9 fence (blocks)
  grass(144);
  c.rect(144, 6, T, 2, '#6b4a2f');
  c.rect(144, 6, T, 1, '#8a5a2b');
  c.rect(144, 11, T, 2, '#6b4a2f');
  c.rect(144, 11, T, 1, '#8a5a2b');
  for (const x of [2, 12]) {
    c.rect(144 + x, 3, 2, 12, '#4a321f');
    c.rect(144 + x, 3, 1, 12, '#8a5a2b');
    c.rect(144 + x, 3, 2, 1, '#a0702f');
  }

  // 10 roof (blocks; scalloped shingles)
  c.rect(160, 0, T, T, '#8a3827');
  for (let y = 0; y < T; y += 4) {
    c.rect(160, y, T, 4, '#a0422e');
    c.rect(160, y, T, 1, '#c25a40');
    for (let x = y % 8 === 0 ? 0 : 3; x < T; x += 6) {
      c.rect(160 + x, y, 1, 4, '#7a2e20');
    }
  }

  // 11 roof eave (bottom edge of a roof, blocks)
  c.rect(176, 0, T, T, '#a0422e');
  for (let y = 0; y < 10; y += 4) {
    c.rect(176, y, T, 1, '#c25a40');
    c.rect(176, y + 3, T, 1, '#7a2e20');
  }
  c.rect(176, 10, T, 3, '#5e2418');
  c.rect(176, 13, T, 3, '#e6d8b8');
  c.rect(176, 13, T, 1, '#f2e8cc');

  // 12 wall (blocks; plastered timber)
  c.rect(192, 0, T, T, '#e6d8b8');
  for (let i = 0; i < 16; i++)
    c.set(192 + Math.floor(rand() * T), Math.floor(rand() * T), '#dccea8');
  c.rect(192, 0, T, 1, '#f2e8cc');
  c.rect(192, 15, T, 1, '#b8a884');
  c.rect(192 + 1, 0, 2, T, '#8a5a2b');
  c.rect(192 + 13, 0, 2, T, '#8a5a2b');
  c.rect(192 + 1, 0, 1, T, '#a0702f');

  // 13 wall with window (blocks)
  c.rect(208, 0, T, T, '#e6d8b8');
  for (let i = 0; i < 12; i++)
    c.set(208 + Math.floor(rand() * T), Math.floor(rand() * T), '#dccea8');
  c.rect(208, 15, T, 1, '#b8a884');
  c.rect(208 + 4, 3, 8, 8, '#4a321f');
  c.rect(208 + 5, 4, 6, 6, '#7fb2d8');
  c.rect(208 + 5, 4, 3, 3, '#cfe8f8');
  c.rect(208 + 7, 4, 1, 6, '#4a321f');
  c.rect(208 + 5, 7, 6, 1, '#4a321f');

  // 14 door (blocks; interiors come later)
  c.rect(224, 0, T, T, '#e6d8b8');
  c.rect(224, 15, T, 1, '#b8a884');
  c.rect(224 + 3, 2, 10, 14, '#4a321f');
  c.rect(224 + 4, 3, 8, 13, '#8a5a2b');
  c.rect(224 + 4, 3, 8, 1, '#a0702f');
  c.rect(224 + 8, 3, 1, 13, '#6b4a2f');
  c.rect(224 + 10, 9, 1, 2, '#e8c46a');

  // 15 crate (blocks)
  c.rect(240, 0, T, T, '#6c665f');
  c.rect(240 + 2, 2, 12, 12, '#4a321f');
  c.rect(240 + 3, 3, 10, 10, '#a06a35');
  c.rect(240 + 3, 3, 10, 1, '#c08a4a');
  for (let i = 0; i < 10; i++) c.set(240 + 3 + i, 3 + i, '#6b4a2f');
  c.rect(240 + 3, 7, 10, 1, '#6b4a2f');
  c.rect(240 + 7, 3, 1, 10, '#6b4a2f');

  // --- Cave tiles ------------------------------------------------------------
  const caveFloor = (ox) => {
    c.rect(ox, 0, T, T, '#453f4d');
    for (let i = 0; i < 24; i++) {
      c.set(
        ox + Math.floor(rand() * T),
        Math.floor(rand() * T),
        pick(['#3c3744', '#3c3744', '#514b5a']),
      );
    }
    for (const [px, py] of [
      [4, 6],
      [11, 10],
    ]) {
      c.rect(ox + px, py, 2, 1, '#565060');
      c.set(ox + px, py, '#676073');
    }
  };

  // 16 cave floor
  caveFloor(256);

  // 17 mossy cave floor
  caveFloor(272);
  for (let i = 0; i < 16; i++) {
    c.set(272 + Math.floor(rand() * T), Math.floor(rand() * T), pick(['#4f6a3c', '#5f7d46']));
  }

  // 18 cave wall, seen from above (blocks)
  c.rect(288, 0, T, T, '#221e28');
  for (let i = 0; i < 14; i++)
    c.set(288 + Math.floor(rand() * T), Math.floor(rand() * T), pick(['#2e2936', '#1a1620']));

  // 19 cave wall face, the front of a wall above floor (blocks)
  c.rect(304, 0, T, T, '#3a3442');
  c.rect(304, 0, T, 3, '#221e28');
  c.rect(304, 3, T, 1, '#4d4657');
  c.rect(304, 13, T, 3, '#2a2530');
  for (const [x, y, w] of [
    [1, 5, 6],
    [9, 7, 5],
    [3, 10, 7],
  ]) {
    c.rect(304 + x, y, w, 1, '#4d4657');
  }

  // 20 boulder on cave floor (blocks)
  caveFloor(320);
  c.ellipse(320 + 8, 13, 6, 1.5, '#17141c');
  c.ellipse(320 + 8, 9, 6.5, 5.5, '#221e28');
  c.ellipse(320 + 8, 9, 5.5, 4.5, '#5e5868');
  c.ellipse(320 + 7, 8, 3, 2, '#7a7484');
  c.set(320 + 6, 6, '#948ea0');

  // 21 cave mouth: a dark opening in rock, walkable (an exit sits on it)
  c.rect(336, 0, T, T, '#3a3442');
  c.ellipse(336 + 8, 12, 7, 11, '#08060c');
  c.rect(336, 13, T, 3, '#08060c');
  c.ellipse(336 + 8, 4, 7, 2, '#4d4657');

  // 22 cracked cave floor
  caveFloor(352);
  for (const [x, y] of [
    [3, 4],
    [4, 5],
    [5, 5],
    [6, 6],
    [10, 9],
    [11, 10],
    [11, 11],
  ]) {
    c.set(352 + x, y, '#211d29');
  }

  // 23 stalagmite (blocks)
  caveFloor(368);
  c.ellipse(368 + 8, 13, 5, 2.5, '#221e28');
  for (let y = 2; y < 13; y++) {
    const half = Math.floor((y - 2) / 3) + 1;
    c.rect(368 + 8 - half, y, half * 2, 1, y < 5 ? '#8a8494' : '#625c6c');
    c.set(368 + 8 - half, y, '#4a4452');
  }

  // 24-29 big tree: drawn whole at 32x48, then sliced into six tiles so the world has
  // something that properly towers over a person. Transparent around the tree, so it can
  // stand on grass or a path.
  const tree = new PixelCanvas(32, 48);
  const trand = seededRandom(90210);
  // Trunk, widening into roots at the base.
  tree.rect(13, 26, 6, 21, '#4a321f');
  tree.rect(13, 26, 2, 21, '#6b4a2f');
  tree.rect(18, 26, 1, 21, '#33210f');
  for (const [x, y, w] of [
    [11, 44, 10],
    [10, 45, 12],
    [9, 46, 14],
  ]) {
    tree.rect(x, y, w, 1, '#4a321f');
  }
  tree.ellipse(16, 47, 9, 2, '#2f4a2a');
  // Layered canopy.
  tree.ellipse(16, 20, 15.5, 14, '#14351e');
  tree.ellipse(16, 19, 14, 12.5, '#24552e');
  tree.ellipse(14.5, 17, 11.5, 9.5, '#35773e');
  tree.ellipse(12.5, 14, 7.5, 5.5, '#4e9c52');
  tree.ellipse(11, 12, 4, 2.8, '#64b765');
  const treeLeaf = ['#1b4225', '#2f6d37', '#4a9a4e', '#5fb061'];
  for (let i = 0; i < 90; i++) {
    const a = trand() * Math.PI * 2;
    const rr = Math.sqrt(trand());
    const x = 16 + Math.round(Math.cos(a) * 14 * rr);
    const y = 20 + Math.round(Math.sin(a) * 12.5 * rr);
    tree.set(x, y, treeLeaf[Math.floor(trand() * treeLeaf.length)]);
  }
  // Slice into tiles 24..29, row by row (left tile then right tile).
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const index = 24 + row * 2 + col;
      blit(c, tree, col * 16, row * 16, T, T, index * T, 0);
    }
  }

  c.save(path.join(OUT, 'tilesets/placeholder.png'));
}

// ---------------------------------------------------------------------------
// Slime: 3 frames (rest, squash = wind-up, stretch = hop).
// ---------------------------------------------------------------------------
function drawSlime() {
  const c = new PixelCanvas(T * 3, T);
  const frames = [
    { cx: 8, cy: 10.5, rx: 6.5, ry: 5 },
    { cx: 8, cy: 11.8, rx: 7.5, ry: 3.8 },
    { cx: 8, cy: 9, rx: 5.5, ry: 6.2 },
  ];
  frames.forEach(({ cx, cy, rx, ry }, i) => {
    const ox = i * T;
    c.ellipse(ox + cx, cy + ry * 0.95, rx * 0.9, 1.3, '#14200f');
    c.ellipse(ox + cx, cy, rx + 1, ry + 1, '#1e3817');
    c.ellipse(ox + cx, cy, rx, ry, '#5ab23e');
    c.ellipse(ox + cx, cy + ry * 0.45, rx * 0.85, ry * 0.5, '#469130');
    c.ellipse(ox + cx - rx * 0.35, cy - ry * 0.35, rx * 0.35, ry * 0.3, '#7fd05a');
    c.rect(ox + Math.round(cx - rx * 0.45), Math.round(cy - ry * 0.6), 2, 1, '#d8f7b8');
    const ey = Math.round(cy - 1);
    c.rect(ox + Math.round(cx - 2.5), ey, 1, 2, '#141018');
    c.rect(ox + Math.round(cx + 1.5), ey, 1, 2, '#141018');
    c.set(ox + Math.round(cx - 2.5), ey, '#f4fff0');
    c.set(ox + Math.round(cx + 1.5), ey, '#f4fff0');
  });
  c.save(path.join(OUT, 'sprites/slime.png'));
}

// ---------------------------------------------------------------------------
// Wolf: 4 frames facing right (run A, run B, crouch = wind-up, leap). Flipped in code for left.
// ---------------------------------------------------------------------------
const WOLF_PALETTE = {
  o: '#201b28',
  g: '#8a8f9e',
  G: '#5d6170',
  w: '#c8ccd6',
  e: '#f0cf4a',
  n: '#141018',
};
const WOLF_BODY = [
  '..........o.o...',
  '.........ogog...',
  '.........ogggoo.',
  'o.......oggeggno',
  'og.....ogggggoo.',
  '.ogooooggggggo..',
  '..oGggggggggwo..',
  '..oGGgggggggwo..',
  '...oGGGgggwwo...',
];
const WOLF_FRAMES = [
  {
    bodyY: 4,
    legs: ['...oGo.....oGo..', '..oGo.......oGo.', '..oo.........oo.'],
  },
  {
    bodyY: 4,
    legs: ['....oGo...oGo...', '....oGo...oGo...', '....oo....oo....'],
  },
  { bodyY: 6, legs: ['...oGo....oGo...'] },
  {
    bodyY: 2,
    legs: ['..oGo.......oGo.', '.oGo.........oGo', 'oo............oo'],
  },
];

function drawWolf() {
  const c = new PixelCanvas(T * WOLF_FRAMES.length, T);
  WOLF_FRAMES.forEach(({ bodyY, legs }, i) => {
    c.pattern(i * T, bodyY, WOLF_BODY, WOLF_PALETTE);
    c.pattern(i * T, bodyY + WOLF_BODY.length, legs, WOLF_PALETTE);
  });
  c.save(path.join(OUT, 'sprites/wolf.png'));
}

// ---------------------------------------------------------------------------
// Chest: 2 frames (closed, open).
// ---------------------------------------------------------------------------
function drawChest() {
  const c = new PixelCanvas(T * 2, T);
  for (const [i, open] of [
    [0, false],
    [1, true],
  ]) {
    const ox = i * T;
    c.rect(ox + 2, 6, 12, 9, '#2a1f2e');
    c.rect(ox + 3, 7, 10, 7, '#8a5a2b');
    c.rect(ox + 3, 10, 10, 1, '#5e3b1c');
    if (open) {
      c.rect(ox + 3, 7, 10, 3, '#2a1f2e');
      c.rect(ox + 2, 2, 12, 4, '#2a1f2e');
      c.rect(ox + 3, 3, 10, 2, '#a06a35');
      c.rect(ox + 5, 8, 6, 1, '#ffd75e');
    } else {
      c.rect(ox + 2, 4, 12, 3, '#2a1f2e');
      c.rect(ox + 3, 5, 10, 2, '#a06a35');
      c.rect(ox + 7, 9, 2, 3, '#e8c46a');
    }
  }
  c.save(path.join(OUT, 'sprites/chest.png'));
}

// ---------------------------------------------------------------------------
// Dungeon objects.
// ---------------------------------------------------------------------------

/** Lumen crystal: 2 frames (dormant, lit). */
function drawCrystal() {
  const c = new PixelCanvas(T * 2, T);
  [
    ['#3a4660', '#566482', '#7a88a6'],
    ['#2f8fb0', '#6fe0ff', '#e8fbff'],
  ].forEach(([dark, mid, light], i) => {
    const ox = i * T;
    c.ellipse(ox + 8, 14, 5, 1.5, '#1a1420');
    for (let y = 2; y < 14; y++) {
      const half = y < 6 ? Math.floor((y - 1) / 1.5) : 3;
      c.rect(ox + 8 - half, y, half * 2, 1, dark);
      if (half > 1) c.rect(ox + 8 - half + 1, y, half - 1, 1, mid);
    }
    c.rect(ox + 6, 4, 1, 7, light);
  });
  c.save(path.join(OUT, 'sprites/crystal.png'));
}

/** Ancient shrine: 2 frames (glowing rune, spent). */
function drawShrine() {
  const c = new PixelCanvas(T * 2, T);
  [false, true].forEach((spent, i) => {
    const ox = i * T;
    c.rect(ox + 3, 12, 10, 3, '#221e28');
    c.rect(ox + 4, 12, 8, 2, '#6a6474');
    c.rect(ox + 5, 3, 6, 10, '#221e28');
    c.rect(ox + 6, 4, 4, 8, '#8a8494');
    c.rect(ox + 7, 6, 2, 4, spent ? '#4a4452' : '#ffe08a');
    if (!spent) {
      c.set(ox + 7, 5, '#fff6c8');
      c.set(ox + 8, 10, '#fff6c8');
    }
  });
  c.save(path.join(OUT, 'sprites/shrine.png'));
}

/** One 16x16 piece of the magic barrier; several are placed side by side. */
function drawBarrier() {
  const c = new PixelCanvas(T, T);
  c.rect(0, 0, T, T, '#6a3cc880');
  for (let y = 0; y < T; y += 3) c.rect((y * 5) % 7, y, 6, 1, '#b58cffc0');
  c.rect(0, 0, T, 1, '#e8d8ff');
  c.rect(0, 15, T, 1, '#e8d8ff');
  c.save(path.join(OUT, 'sprites/barrier.png'));
}

/** The Mire Heart, first boss: a huge corrupted slime. 32x32 frames: rest, squash, stretch. */
function drawBoss() {
  const S = 32;
  const c = new PixelCanvas(S * 3, S);
  [
    { cy: 20, rx: 13, ry: 10 },
    { cy: 23, rx: 15, ry: 7.5 },
    { cy: 17, rx: 11, ry: 13 },
  ].forEach(({ cy, rx, ry }, i) => {
    const ox = i * S;
    const cx = ox + 16;
    c.ellipse(cx, cy + ry * 0.95, rx * 0.9, 2.2, '#0c0a12');
    c.ellipse(cx, cy, rx + 1, ry + 1, '#14101a');
    c.ellipse(cx, cy, rx, ry, '#3d5a3a');
    c.ellipse(cx, cy + ry * 0.4, rx * 0.85, ry * 0.5, '#2c4229');
    c.ellipse(cx - rx * 0.35, cy - ry * 0.4, rx * 0.4, ry * 0.32, '#4f7049');
    // Corrupted core, glowing through the body.
    c.ellipse(cx, cy + 1, rx * 0.35, ry * 0.4, '#5a1f6e');
    c.ellipse(cx, cy + 1, rx * 0.22, ry * 0.27, '#c15cff');
    c.ellipse(cx, cy + 1, rx * 0.1, ry * 0.12, '#f2c8ff');
    // Thorny growths on top.
    for (const dx of [-7, -2, 4, 8]) {
      const top = Math.round(cy - ry);
      c.rect(cx + dx, top - 2, 1, 3, '#14101a');
      c.set(cx + dx, top - 3, '#7a4a8a');
    }
    // Eyes.
    const ey = Math.round(cy - ry * 0.35);
    c.rect(cx - 6, ey, 3, 2, '#ffd75e');
    c.rect(cx + 4, ey, 3, 2, '#ffd75e');
    c.rect(cx - 5, ey, 1, 2, '#14101a');
    c.rect(cx + 5, ey, 1, 2, '#14101a');
    // Shine.
    c.rect(cx - Math.round(rx * 0.6), Math.round(cy - ry * 0.6), 3, 1, '#8fb080');
  });
  c.save(path.join(OUT, 'sprites/mire-heart.png'));
}

drawTileset();
drawChest();
drawSlime();
drawWolf();
drawCrystal();
drawShrine();
drawBarrier();
drawBoss();

// ---------------------------------------------------------------------------
// Favicon: a lumen crystal on a dark tile, 32x32 (served from public/).
// ---------------------------------------------------------------------------
function drawFavicon() {
  const c = new PixelCanvas(32, 32);
  c.rect(0, 0, 32, 32, '#14121b');
  c.ellipse(16, 27, 9, 2.5, '#2a2438');
  for (let y = 4; y < 27; y++) {
    const half = y < 12 ? Math.ceil((y - 3) * 0.9) : 7;
    c.rect(16 - half, y, half * 2, 1, '#2f8fb0');
    if (half > 2) c.rect(16 - half + 2, y, half - 2, 1, '#6fe0ff');
  }
  c.rect(12, 8, 2, 14, '#e8fbff');
  c.save(path.resolve('public/favicon.png'));
}
drawFavicon();
