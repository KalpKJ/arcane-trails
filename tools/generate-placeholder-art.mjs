// Generates original placeholder art so the game is playable before real sprites exist.
// Run with: npm run assets:placeholder
// Replace the generated PNGs with real art of the same layout whenever it is ready.
import path from 'node:path';
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';

const OUT = path.resolve('public/assets');
const T = 16;

// ---------------------------------------------------------------------------
// Tileset: 8 tiles in one row. Index order is relied on by generate-test-map.mjs.
// 0 grass, 1 flowers, 2 path, 3 water, 4 tree, 5 rock, 6 bush, 7 tall grass
// ---------------------------------------------------------------------------
function drawTileset() {
  const c = new PixelCanvas(T * 8, T);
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

drawTileset();
drawPlayer();
for (const [name, overrides] of Object.entries(CLASS_PALETTES))
  drawPlayer(`player-${name}`, overrides);
drawChest();
drawSlime();
drawWolf();
