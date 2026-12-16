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

  /**
   * Tileable value noise: a 4x4 grid of random values read with wraparound and interpolated,
   * so the pattern varies at tile scale and the tile still repeats seamlessly.
   */
  const tileNoise = (N = 8) => {
    const g = Array.from({ length: N * N }, () => rand());
    const lerp = (a, b, k) => a + (b - a) * k;
    const at = (a, b) => g[(((b % N) + N) % N) * N + (((a % N) + N) % N)];
    return (x, y) => {
      const fx = (x / T) * N,
        fy = (y / T) * N;
      const x0 = Math.floor(fx),
        y0 = Math.floor(fy),
        tx = fx - x0,
        ty = fy - y0;
      return lerp(
        lerp(at(x0, y0), at(x0 + 1, y0), tx),
        lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), tx),
        ty,
      );
    };
  };

  /**
   * Lay a ground texture from four tones picked by the noise, then cluster a few marks on top.
   * Clusters, never lone pixels: single scattered px read as static, which is what the old
   * grass did. Marks wrap inside the tile so the seam stays invisible.
   */
  const ground = (ox, tones, marks, dark, light) => {
    const n = tileNoise(5);
    for (let y = 0; y < T; y++) {
      for (let x = 0; x < T; x++) {
        const v = n(x, y);
        c.set(ox + x, y, tones[v < 0.26 ? 0 : v < 0.5 ? 1 : v < 0.78 ? 2 : 3]);
      }
    }
    for (let i = 0; i < marks; i++) {
      const x = Math.floor(rand() * T),
        y = Math.floor(rand() * T);
      const w = (k) => ox + ((x + k) % T),
        h = (k) => (y + k + T) % T;
      c.set(w(0), h(0), dark);
      c.set(w(0), h(1), dark);
      if (rand() < 0.6) c.set(w(1), h(1), tones[0]);
      if (rand() < 0.45) c.set(w(0), h(-1), light);
    }
  };

  // Textured grass base, reused by every grassy tile.
  const grass = (ox) =>
    ground(ox, ['#487e42', '#4e8544', '#548c48', '#58914b'], 6, '#487d40', '#689e51');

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
  ground(32, ['#a67e53', '#ad8659', '#b18c5e', '#b79162'], 5, '#86623c', '#c5a884');
  // two faint ruts along the way, so it reads as ground people walk on
  for (const [ry, tone] of [
    [5, '#a17c50'],
    [11, '#a17c50'],
  ]) {
    for (let x = 0; x < T; x++) if ((x + Math.floor(rand() * 2)) % 4 !== 0) c.set(32 + x, ry, tone);
  }
  for (const [px, py] of [
    [3, 8],
    [11, 3],
    [7, 13],
  ]) {
    c.rect(32 + px, py, 2, 2, '#a18162');
    c.set(32 + px, py, '#b0a89e');
    c.set(32 + px + 1, py + 1, '#856441');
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

  // Chipped facets, a shaded right face and lichen along the ridge.
  function rock(ox, palette) {
    const rows = [
      '     000000     ',
      '   0033333200   ',
      '  034444322210  ',
      ' 0333333222210  ',
      ' 03222322221110 ',
      '032222222211110 ',
      '032222222011210 ',
      '032222221011110 ',
      '022211110111110 ',
      '021111110111100 ',
      '011111101110020 ',
      ' 00000000002210 ',
      '   0110   01100 ',
      '    00     00   ',
    ];
    rows.forEach((row, y) =>
      [...row].forEach((pixel, x) => {
        if (pixel !== ' ') c.set(ox + x, y + 2, palette[Number(pixel)]);
      }),
    );
  }
  rock(80, ['#273134', '#454953', '#747883', '#adb0a5', '#9bb85b']);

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
  // The stones WRAP across the tile edge. Keeping every cobble inside its own 16 px cell puts
  // a mortar line on every seam, and a square paved with it reads as bathroom tiling.
  c.rect(128, 0, T, T, '#777168');
  const wrapRect = (ox, x, y, w, h, colour) => {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        c.set(ox + ((((x + i) % T) + T) % T), (((y + j) % T) + T) % T, colour);
      }
    }
  };
  // Tones kept close together on purpose. One tile covers the whole square, so every step of
  // contrast between stone and mortar is a grid line drawn 200 times.
  const cobbleTone = ['#8e887f', '#8a8379', '#938d84', '#857f76'];
  const cobbles = [
    [-3, -2, 8, 7],
    [6, -1, 7, 6],
    [13, 4, 6, 7],
    [-1, 6, 6, 6],
    [6, 7, 6, 7],
    [2, 13, 7, 6],
    [11, 12, 6, 6],
  ];
  cobbles.forEach(([x, y, w, h], i) => {
    wrapRect(128, x, y, w, h, cobbleTone[i % cobbleTone.length]);
    if (i % 2 === 0) wrapRect(128, x, y, w - 1, 1, '#9c968d');
    wrapRect(128, x, y + h - 1, w, 1, '#6d675f');
    wrapRect(128, x + w - 1, y + h - 1, 1, 1, '#5f5a53');
    const wx = x + 1 + Math.floor(rand() * Math.max(1, w - 2));
    const wy = y + 1 + Math.floor(rand() * Math.max(1, h - 2));
    wrapRect(128, wx, wy, 2, 1, '#817b72');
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
    // Damp stone: cool, close tones so the darkness has something to sit on, and clustered
    // wear rather than scattered px (speckle under a light pool reads as dirt on the screen).
    ground(ox, ['#3b3849', '#403d50', '#464256', '#4b4859'], 4, '#322e3c', '#5a5366');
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
  // Moss grows in patches, not as dust: each one a 2-3 px clump with a lighter crown.
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(rand() * T),
      y = Math.floor(rand() * T);
    const w = (k) => 272 + ((x + k) % T),
      h = (k) => (y + k) % T;
    c.set(w(0), h(0), '#445c33');
    c.set(w(1), h(0), '#4f6a3c');
    c.set(w(0), h(1), '#4f6a3c');
    if (rand() < 0.6) c.set(w(1), h(1), '#5f7d46');
  }

  // 18 cave wall, seen from above (blocks)
  ground(288, ['#1d1a24', '#221e28', '#262230', '#2b2634'], 3, '#171420', '#352f3f');
  c.rect(288, 0, 0, 0, '#221e28');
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
  rock(320, ['#201f30', '#353247', '#625e77', '#8b8aaa', '#a6bacc']);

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
// Enemies are NOT generated here any more - the slime, wolf and Mire Heart are real art
// built from the PixelLab exports in characters/ (see tools/build-enemy-sheets.py), so
// running this script can never overwrite them.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Chest: 2 frames (closed, open).
// ---------------------------------------------------------------------------
function drawChest() {
  const c = new PixelCanvas(64, 32);
  const ink = '#251b2b',
    brass = '#d69842',
    glint = '#ffe49c';
  for (const x of [8, 40]) {
    const open = x === 40;
    // A carved plinth leaves the lock visible over an approaching character.
    c.rect(x, 16, 16, 16, ink);
    c.rect(x + 1, 17, 14, 14, '#454054');
    for (const y of [17, 28]) {
      c.rect(x + 1, y, 14, 2, '#787385');
      c.rect(x + 1, y, 13, 1, '#a8a095');
    }
    for (const dx of [2, 12]) c.rect(x + dx, 20, 2, 7, '#706b77');
    for (let i = -3; i <= 3; i++) {
      const h = 3 - Math.abs(i);
      c.rect(x + 8 + i, 23 - h, 1, 2 * h + 1, ink);
      if (h) c.rect(x + 8 + i, 24 - h, 1, 2 * h - 1, brass);
    }
    c.rect(x, 5, 16, 11, ink);
    c.rect(x + 1, open ? 0 : 2, 14, 7, ink);
    c.rect(x + 2, open ? 1 : 3, 12, 5, open ? '#552e2c' : '#a64b2e');
    c.rect(x + 2, open ? 1 : 3, 12, 1, brass);
    c.rect(x + 1, 9, 14, 6, '#763124');
    c.rect(x + 1, 10, 14, 2, '#aa502b');
    c.rect(x + 1, 14, 14, 1, '#542939');
    for (const dx of [2, 12]) {
      c.rect(x + dx, open ? 2 : 4, 2, open ? 4 : 11, brass);
      c.rect(x + dx, 9, 2, 6, brass);
      c.set(x + dx, 4, glint);
      c.set(x + dx, 13, glint);
    }
    c.rect(x + 1, 8, 14, 1, brass);
    if (open) {
      c.rect(x + 1, 6, 14, 3, ink);
      c.rect(x + 4, 7, 7, 1, glint);
    } else {
      c.rect(x + 6, 7, 4, 5, ink);
      c.rect(x + 7, 8, 2, 3, glint);
      c.set(x + 8, 10, brass);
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

drawTileset();
drawChest();
drawCrystal();
drawShrine();
drawBarrier();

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
