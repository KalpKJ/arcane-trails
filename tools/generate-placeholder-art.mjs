// Generates original placeholder art so the game is playable before real sprites exist.
// Run with: npm run assets:placeholder
// Replace the generated PNGs with real art of the same layout whenever it is ready.
import path from 'node:path';
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';

const OUT = path.resolve('public/assets');
const T = 16;

// ---------------------------------------------------------------------------
// Tileset: 24 tiles in one row. Index order is relied on by the map generators.
// 0 grass, 1 flowers, 2 path, 3 water, 4 tree, 5 rock, 6 bush, 7 tall grass,
// 8 plaza, 9 fence, 10 roof, 11 roof eave, 12 wall, 13 window, 14 door, 15 crate,
// 16 cave floor, 17 mossy floor, 18 cave wall, 19 wall face, 20 boulder, 21 cave mouth,
// 22 cracked floor, 23 stalagmite
// ---------------------------------------------------------------------------
function drawTileset() {
  const c = new PixelCanvas(T * 24, T);
  const rand = seededRandom(1234);

  const grass = (ox) => {
    c.rect(ox, 0, T, T, '#5a9a4a');
    for (let i = 0; i < 40; i++) {
      const x = ox + Math.floor(rand() * T);
      const y = Math.floor(rand() * T);
      c.set(x, y, rand() < 0.5 ? '#4e8a40' : '#69a957');
    }
  };

  // 0 grass
  grass(0);

  // 1 flowers
  grass(16);
  for (const [x, y, col] of [
    [3, 4, '#f0d264'],
    [11, 6, '#e07a9a'],
    [6, 12, '#f4f0e0'],
  ]) {
    c.set(16 + x, y, col);
    c.set(16 + x - 1, y, col);
    c.set(16 + x + 1, y, col);
    c.set(16 + x, y - 1, col);
    c.set(16 + x, y + 1, col);
    c.set(16 + x, y, '#c8862a');
  }

  // 2 dirt path
  c.rect(32, 0, T, T, '#b89466');
  for (let i = 0; i < 30; i++) {
    c.set(
      32 + Math.floor(rand() * T),
      Math.floor(rand() * T),
      rand() < 0.6 ? '#a07c52' : '#c9a679',
    );
  }

  // 3 water
  c.rect(48, 0, T, T, '#3f7fbf');
  for (const [x, y] of [
    [2, 3],
    [9, 6],
    [4, 11],
    [11, 13],
  ]) {
    c.rect(48 + x, y, 3, 1, '#6ea8de');
  }

  // 4 tree (one-tile placeholder)
  grass(64);
  c.rect(64 + 6, 11, 4, 5, '#4a321f');
  c.rect(64 + 7, 11, 2, 5, '#6b4a2f');
  c.ellipse(64 + 8, 6.5, 7.5, 6.5, '#1f4a29');
  c.ellipse(64 + 8, 6.5, 6.5, 5.5, '#2f6b3a');
  c.ellipse(64 + 7, 5.5, 4.5, 3.5, '#3f8a48');
  c.rect(64 + 5, 3, 2, 1, '#56a45a');

  // 5 rock
  grass(80);
  c.ellipse(80 + 8, 10, 6.5, 5, '#3e3e4a');
  c.ellipse(80 + 8, 10, 5.5, 4, '#7e7e8c');
  c.ellipse(80 + 7, 9, 3, 2, '#a2a2b0');

  // 6 bush
  grass(96);
  c.ellipse(96 + 8, 10, 7.5, 5.5, '#1f4a29');
  c.ellipse(96 + 8, 10, 6.5, 4.5, '#3c7a3e');
  c.set(96 + 5, 9, '#c0384a');
  c.set(96 + 10, 11, '#c0384a');
  c.set(96 + 8, 8, '#56a45a');

  // 7 tall grass (decorative, walkable)
  grass(112);
  for (let i = 0; i < 6; i++) {
    const x = 112 + 2 + Math.floor(rand() * 12);
    const y = 4 + Math.floor(rand() * 10);
    c.set(x, y, '#3a7330');
    c.set(x, y + 1, '#3a7330');
    c.set(x - 1, y + 2, '#3a7330');
    c.set(x + 1, y + 2, '#3a7330');
  }

  // --- Village tiles ---------------------------------------------------------
  // 8 stone plaza
  c.rect(128, 0, T, T, '#a8a29a');
  for (const [x, y, w] of [
    [0, 0, 7],
    [8, 0, 8],
    [0, 8, 4],
    [5, 8, 11],
  ]) {
    c.rect(128 + x, y, w, 7, '#bab4ab');
    c.rect(128 + x, y + 7, w, 1, '#8a847c');
  }

  // 9 fence (blocks)
  grass(144);
  c.rect(144, 6, T, 2, '#6b4a2f');
  c.rect(144, 11, T, 2, '#6b4a2f');
  for (const x of [2, 12]) {
    c.rect(144 + x, 3, 2, 12, '#4a321f');
    c.rect(144 + x, 3, 2, 1, '#8a5a2b');
  }

  // 10 roof (blocks)
  c.rect(160, 0, T, T, '#a0422e');
  for (let y = 1; y < T; y += 4) c.rect(160, y, T, 1, '#7a2e20');
  for (let y = 3; y < T; y += 4)
    for (let x = (y % 8) - 3; x < T; x += 6) c.set(160 + x, y, '#c25a40');

  // 11 roof eave (bottom edge of a roof, blocks)
  c.rect(176, 0, T, T, '#a0422e');
  for (let y = 1; y < 10; y += 4) c.rect(176, y, T, 1, '#7a2e20');
  c.rect(176, 10, T, 3, '#5e2418');
  c.rect(176, 13, T, 3, '#e6d8b8');

  // 12 wall (blocks)
  c.rect(192, 0, T, T, '#e6d8b8');
  c.rect(192, 0, T, 1, '#c8b896');
  c.rect(192, 15, T, 1, '#8a7a5a');
  c.rect(192 + 1, 0, 2, T, '#8a5a2b');
  c.rect(192 + 13, 0, 2, T, '#8a5a2b');

  // 13 wall with window (blocks)
  c.rect(208, 0, T, T, '#e6d8b8');
  c.rect(208, 15, T, 1, '#8a7a5a');
  c.rect(208 + 4, 3, 8, 8, '#4a321f');
  c.rect(208 + 5, 4, 6, 6, '#7fb2d8');
  c.rect(208 + 5, 4, 2, 2, '#cfe8f8');
  c.rect(208 + 7, 4, 1, 6, '#4a321f');

  // 14 door (blocks; interiors come later)
  c.rect(224, 0, T, T, '#e6d8b8');
  c.rect(224, 15, T, 1, '#8a7a5a');
  c.rect(224 + 3, 2, 10, 14, '#4a321f');
  c.rect(224 + 4, 3, 8, 13, '#8a5a2b');
  c.rect(224 + 8, 3, 1, 13, '#6b4a2f');
  c.rect(224 + 10, 9, 1, 2, '#e8c46a');

  // 15 crate (blocks)
  c.rect(240, 0, T, T, '#a8a29a');
  c.rect(240 + 2, 2, 12, 12, '#4a321f');
  c.rect(240 + 3, 3, 10, 10, '#a06a35');
  for (let i = 0; i < 10; i++) c.set(240 + 3 + i, 3 + i, '#6b4a2f');
  c.rect(240 + 3, 7, 10, 1, '#6b4a2f');

  // --- Cave tiles ------------------------------------------------------------
  const caveFloor = (ox) => {
    c.rect(ox, 0, T, T, '#4a4452');
    for (let i = 0; i < 18; i++) {
      c.set(
        ox + Math.floor(rand() * T),
        Math.floor(rand() * T),
        rand() < 0.5 ? '#3e3946' : '#575060',
      );
    }
  };

  // 16 cave floor
  caveFloor(256);

  // 17 mossy cave floor
  caveFloor(272);
  for (let i = 0; i < 14; i++) {
    c.set(
      272 + Math.floor(rand() * T),
      Math.floor(rand() * T),
      rand() < 0.5 ? '#4f6a3c' : '#5f7d46',
    );
  }

  // 18 cave wall, seen from above (blocks)
  c.rect(288, 0, T, T, '#221e28');
  for (let i = 0; i < 10; i++)
    c.set(288 + Math.floor(rand() * T), Math.floor(rand() * T), '#2e2936');

  // 19 cave wall face, the front of a wall above floor (blocks)
  c.rect(304, 0, T, T, '#3a3442');
  c.rect(304, 0, T, 3, '#221e28');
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
  c.ellipse(320 + 8, 9, 6.5, 5.5, '#221e28');
  c.ellipse(320 + 8, 9, 5.5, 4.5, '#5e5868');
  c.ellipse(320 + 7, 8, 3, 2, '#7a7484');

  // 21 cave mouth: a dark opening in rock, walkable (an exit sits on it)
  c.rect(336, 0, T, T, '#3a3442');
  c.ellipse(336 + 8, 12, 7, 11, '#08060c');
  c.rect(336, 13, T, 3, '#08060c');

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
    c.set(352 + x, y, '#2a2530');
  }

  // 23 stalagmite (blocks)
  caveFloor(368);
  c.ellipse(368 + 8, 13, 5, 2.5, '#221e28');
  for (let y = 2; y < 13; y++) {
    const half = Math.floor((y - 2) / 3) + 1;
    c.rect(368 + 8 - half, y, half * 2, 1, y < 5 ? '#8a8494' : '#625c6c');
  }

  c.save(path.join(OUT, 'tilesets/placeholder.png'));
}

// ---------------------------------------------------------------------------
// Player: 16x16 frames, 3 columns (stand, step A, step B) x 4 rows (down, left, right, up).
// ---------------------------------------------------------------------------
const PLAYER_PALETTE = {
  o: '#2a1f2e',
  s: '#f2c9a0',
  h: '#7a4428',
  e: '#1a1420',
  t: '#3d6fb6',
  T: '#2d5590',
  b: '#8a5a2b',
  l: '#4a3b5c',
  f: '#3a2a22',
};

const HEAD_FRONT = [
  '................',
  '.....oooooo.....',
  '....ohhhhhho....',
  '...ohhhhhhhho...',
  '...ohssssssho...',
  '...osesssseso...',
  '....osssssso....',
];
const HEAD_BACK = [
  '................',
  '.....oooooo.....',
  '....ohhhhhho....',
  '...ohhhhhhhho...',
  '...ohhhhhhhho...',
  '...ohhhhhhhho...',
  '....ohhhhhho....',
];
const HEAD_SIDE = [
  '................',
  '.....oooooo.....',
  '....ohhhhhho....',
  '...ohhhhhhhho...',
  '...osshhhhhho...',
  '...osesshhhho...',
  '....ossssshho...',
];
const BODY = [
  '...otTttttTto...',
  '..osttttttttso..',
  '..osttbbbbttso..',
  '...otttttttto...',
  '...oTTTTTTTTo...',
];
const LEGS = {
  stand: ['....olloollo....', '....olloollo....', '....offooffo....', '................'],
  stepA: ['....olloollo....', '....offoollo....', '........offo....', '................'],
  stepB: ['....olloollo....', '....olloooffo...', '....offo........', '................'],
};

// Class colour variants: same frames, different clothes and hair.
const CLASS_PALETTES = {
  arcanist: { t: '#6a4bb0', T: '#4a3288', h: '#d8d2e8', b: '#e8c46a' },
  hunter: { t: '#4f7a3a', T: '#365a28', h: '#a0522d', b: '#6b4a2f' },
};

// Villagers reuse the same frames with their own colours until they get real art.
const NPC_PALETTES = {
  guildmaster: { t: '#7a2e3a', T: '#5a1e28', h: '#9a9a9a', b: '#e8c46a', l: '#3a2a22' },
  assistant: { t: '#d8a040', T: '#a87420', h: '#3a2418', b: '#6b4a2f' },
  merchant: { t: '#3a8a8a', T: '#266464', h: '#e8d070', b: '#8a5a2b' },
  villager: { t: '#8a6aa0', T: '#664a7a', h: '#5a3a22', b: '#4a321f' },
  herbalist: { t: '#5a7a4a', T: '#3f5a32', h: '#b5562e', b: '#c8a050' },
};

function drawPlayer(file = 'player', overrides = {}) {
  const palette = { ...PLAYER_PALETTE, ...overrides };
  const c = new PixelCanvas(T * 3, T * 4);
  const rows = [
    { head: HEAD_FRONT, flip: false },
    { head: HEAD_SIDE, flip: false },
    { head: HEAD_SIDE, flip: true },
    { head: HEAD_BACK, flip: false },
  ];
  rows.forEach(({ head, flip }, row) => {
    ['stand', 'stepA', 'stepB'].forEach((pose, col) => {
      const sprite = [...head, ...BODY, ...LEGS[pose]];
      c.pattern(col * T, row * T, sprite, palette, flip);
    });
  });
  c.save(path.join(OUT, `sprites/${file}.png`));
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
    c.ellipse(ox + cx, cy, rx + 1, ry + 1, '#24401c');
    c.ellipse(ox + cx, cy, rx, ry, '#6cc04a');
    c.ellipse(ox + cx, cy + ry * 0.45, rx * 0.8, ry * 0.45, '#4f9a36');
    c.rect(ox + Math.round(cx - rx * 0.5), Math.round(cy - ry * 0.55), 2, 1, '#d4f5b0');
    const ey = Math.round(cy - 1);
    c.rect(ox + Math.round(cx - 2.5), ey, 1, 2, '#1a1420');
    c.rect(ox + Math.round(cx + 1.5), ey, 1, 2, '#1a1420');
  });
  c.save(path.join(OUT, 'sprites/slime.png'));
}

// ---------------------------------------------------------------------------
// Wolf: 4 frames facing right (run A, run B, crouch = wind-up, leap). Flipped in code for left.
// ---------------------------------------------------------------------------
const WOLF_PALETTE = {
  o: '#2a2430',
  g: '#8a8f9e',
  G: '#5d6170',
  w: '#c8ccd6',
  e: '#e8c84a',
  n: '#1a1420',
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
    c.ellipse(cx, cy, rx + 1, ry + 1, '#14101a');
    c.ellipse(cx, cy, rx, ry, '#3d5a3a');
    c.ellipse(cx, cy + ry * 0.4, rx * 0.85, ry * 0.5, '#2c4229');
    // Corrupted core, glowing through the body.
    c.ellipse(cx, cy + 1, rx * 0.35, ry * 0.4, '#5a1f6e');
    c.ellipse(cx, cy + 1, rx * 0.2, ry * 0.25, '#c15cff');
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
    c.rect(cx - Math.round(rx * 0.6), Math.round(cy - ry * 0.6), 3, 1, '#7fa070');
  });
  c.save(path.join(OUT, 'sprites/mire-heart.png'));
}

drawTileset();
drawPlayer();
for (const [name, overrides] of Object.entries(CLASS_PALETTES))
  drawPlayer(`player-${name}`, overrides);
for (const [name, overrides] of Object.entries(NPC_PALETTES)) drawPlayer(`npc-${name}`, overrides);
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
