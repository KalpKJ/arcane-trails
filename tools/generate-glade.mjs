// Both versions share paths and collision. See docs/GLADE.md for the story switch.
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';
import { grid, ObjectLayer, T, writeMap } from './lib/tiled.mjs';

const W = 40,
  H = 26,
  width = W * 16,
  height = H * 16;
const rand = seededRandom(1947),
  n = (max) => Math.floor(rand() * max),
  pick = (a) => a[n(a.length)];
const ground = grid(W, H, T.EMPTY),
  obstacles = grid(W, H, T.EMPTY),
  objects = new ObjectLayer();
const c = new PixelCanvas(width, height);
const ink = '#191d2b',
  dark = '#303541',
  edge = '#4c5359',
  silver = '#a6aba6';
function line(canvas, x, y, x2, y2, w, col) {
  const len = Math.max(1, Math.abs(x2 - x), Math.abs(y2 - y));
  for (let i = 0; i <= len; i++)
    canvas.rect(
      Math.round(x + ((x2 - x) * i) / len),
      Math.round(y + ((y2 - y) * i) / len),
      w,
      w,
      col,
    );
}
// Interlocking patches of cold, desaturated turf.
c.rect(0, 0, width, height, '#636c70');
for (let i = 0; i < 2300; i++) {
  const x = n(width),
    y = n(height),
    colour = pick(['#687174', '#626a70', '#71787a', '#5b646a', '#646d71']);
  for (let k = 0; k < 7; k++) c.ellipse(x + n(30) - 15, y + n(15) - 7, 6 + n(16), 2 + n(7), colour);
}
for (let i = 0; i < 8500; i++) {
  const x = n(width),
    y = n(height);
  c.rect(x, y, n(4) + 1, 1, pick(['#525c62', '#747e7d', '#838987', '#566169']));
  if (i % 6 === 0) {
    for (let k = 0; k < 3; k++) {
      const h = 2 + n(5),
        a = x + k * 2;
      line(c, a, y, a + k - 1, y - h, 1, '#424b55');
      c.rect(a + k - 1, y - h, 1, 2, '#919890');
    }
  }
}
// A winding trail dissolves into grass at the heart of the clearing.
for (let y = height - 1; y > 155; y--) {
  const x = 320 + Math.round(22 * Math.sin((height - y) / 48));
  const w = Math.min(17, (y - 155) / 5);
  for (let dx = -23; dx <= 23; dx++) {
    if (Math.abs(dx) > w + n(7) - 3 || n(100) < Math.max(0, 240 - y)) continue;
    c.set(x + dx, y, pick(['#787572', '#827e79', '#777475', '#817d79']));
    if (n(60) === 0) c.rect(x + dx, y, 3, 1, '#5d5d61');
  }
}
function pine(x, y, h, col, light) {
  c.rect(x - 3, y - h, 6, h, ink);
  for (let j = 0; j < 6; j++) {
    const cy = y - 10 - j * Math.floor(h / 8);
    for (let k = 0; k < 22; k++) {
      const span = Math.round((1 - j * 0.13) * (22 - k) * 1.3) + n(4);
      c.rect(x - span, cy - k, 2 * span, 1, col);
      if (k < 10) {
        for (let a = -span; a < span; a += 4) {
          const b = cy - k + n(4);
          c.rect(x + a, b, 3, 2, a < 0 && n(3) === 0 ? light : col);
        }
      }
      if (k % 2 === 0) c.rect(x - span, cy - k, Math.min(span, 3), 1, light);
    }
  }
}
// An uneven ring of pines, with a single southern gap.
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const gap = x >= 19 && x <= 20 && y >= H - 2;
    if (!gap && (x < 2 || x >= W - 2 || y < 4 || y >= H - 2)) obstacles[y][x] = T.WALL;
  }
for (let x = 0; x < width; x += 13) pine(x, 54 + n(8), 65 + n(45), '#394353', '#545d69');
for (let x = 0; x < width; x += 31 + n(13)) pine(x, 62 + n(9), 56 + n(28), '#262e3c', '#404856');
for (let y = 72; y < height + 40; y += 28 + n(12)) {
  for (const x of [n(11), width - n(11)]) pine(x, y, 63 + n(22), '#252c39', '#414957');
}
for (let x = 0; x < width; x += 30) {
  if (x > 278 && x < 362) continue;
  pine(x, 435 + n(14), 56 + n(14), '#242a38', '#414653');
}
// Blue-grey shale, mushrooms and the occasional last trace of lumen.
for (let i = 0; i < 64; i++) {
  const x = 38 + n(width - 76),
    y = 70 + n(height - 104);
  if (Math.abs(x - 320) < 42 && y > 160) continue;
  for (let j = 0; j < 4; j++) {
    const a = x + n(18),
      b = y + n(11),
      r = 1 + n(4);
    c.ellipse(a, b, r + 1, 2, dark);
    c.ellipse(a, b - 1, r, 2, edge);
    c.rect(a - 1, b - 3, 2, 1, silver);
  }
  if (i % 5 === 0)
    for (let j = 0; j < 3; j++) {
      const a = x + n(12),
        b = y + n(8);
      c.rect(a, b, 1, 4, '#bacfc5');
      c.ellipse(a, b, 3, 2, '#4d999d');
      c.rect(a - 1, b - 2, 2, 1, '#98e2d8');
    }
}
// A weathered animal skull, ribs and scattered long bones in the north-west corner.
const bone = '#d4cdb5',
  ivory = '#f4edcf';
function femur(x, y, dx, dy) {
  for (const [offset, col] of [
    [1, dark],
    [0, bone],
  ]) {
    line(c, x, y + offset, x + dx, y + dy + offset, 2, col);
    for (const [a, b] of [
      [x, y],
      [x + dx, y + dy],
    ])
      c.rect(a - 1, b - 1 + offset, 3, 4, col);
  }
}
femur(59, 116, 14, 6);
femur(107, 95, 8, -5);
femur(99, 127, 15, -5);
femur(76, 128, -9, 4);
for (let i = 0; i < 5; i++) {
  const x = 92 + 4 * i,
    y = 108 + i;
  c.ellipse(x, y, 3, 7, dark);
  c.ellipse(x, y - 1, 3, 7, bone);
  c.ellipse(x + 1, y - 1, 2, 5, '#596269');
}
c.ellipse(78, 105, 11, 9, dark);
c.pattern(
  68,
  94,
  [
    '.....########.....',
    '...##wwwwwwww##...',
    '..#wwwbbbbbbbwb#..',
    '..#wwbbbbbbbbbb#..',
    '..#wbb###bb###b#..',
    '..#bb####bb####b#.',
    '..#bb####bb####b#.',
    '..#bbb##bbbb##b#..',
    '...##bbbb##bbb#...',
    '.....#bwbbbbw#....',
    '.....#bb#bb#b#....',
    '.....#bb#bb#b#....',
    '......#######.....',
  ],
  { '#': ink, b: bone, w: ivory },
);
function snag(id) {
  const t = new PixelCanvas(96, 100);
  // Tapered limbs with forks and bark picked out along the moonlit edge.
  function branch(x, y, dx, dy, w, depth) {
    const mx = x + Math.round(dx / 2) + n(7) - 3,
      my = y + Math.round(dy / 2);
    const tx = x + dx,
      ty = y + dy;
    for (const [a, b, u, v, size] of [
      [x, y, mx, my, w],
      [mx, my, tx, ty, Math.max(1, w - 2)],
    ]) {
      const m = Math.floor(size / 2);
      line(t, a - m, b - m, u - m, v - m, size + 1, ink);
      if (size > 2) line(t, a - m + 1, b - m + 1, u - m + 1, v - m + 1, size - 1, '#393644');
      if (size > 3) line(t, a - m + 1, b - m + 1, u - m + 1, v - m + 1, 1, '#746774');
    }
    if (depth) {
      const sign = dx > 0 ? 1 : -1;
      branch(tx, ty, sign * (4 + n(7)), -8 - n(9), Math.max(1, w - 3), depth - 1);
      branch(mx, my, -sign * (2 + n(6)), -10 - n(9), Math.max(1, w - 4), depth - 1);
    }
  }
  t.ellipse(48, 91, 22, 8, '#12152166');
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++) branch(47, 85, s * (9 + n(12)), n(9) + 2, 5, 0);
  const bend = [-6, 6, -1][id - 1];
  branch(48, 87, bend, -39, 12, 0);
  for (const s of [-1, 1]) branch(48 + bend, 53 + n(8), s * (15 + n(9)), -12 - n(12), 7, 2);
  branch(48 + bend, 49, -bend * 2, -19, 8, 1);
  for (let i = 0; i < 16; i++) {
    const y = 60 + n(23);
    t.rect(46 + Math.round((bend * (87 - y)) / 39) + n(6), y, 1, n(5) + 1, ink);
  }
  t.ellipse(48 + bend, 55, 3, 6, ink);
  t.save('public/assets/sprites/snag-' + id + '.png');
}
for (let i = 1; i <= 3; i++) snag(i);
const trees = [
  [10, 8, 1],
  [23, 6, 2],
  [32, 10, 3],
  [5, 16, 2],
  [15, 14, 3],
  [26, 17, 1],
  [35, 20, 2],
  [10, 21, 1],
  // Beside the great root, not in front of it.
  [23, 10, 2],
];
for (const [x, y, id] of trees) {
  obstacles[y][x] = obstacles[y][x + 1] = T.WALL;
  objects.rect('snag-' + id, 'landmark', x, y, 2, 1);
  c.ellipse((x + 1) * 16, y * 16 + 8, 25, 10, '#464c55');
}
// The guild's old road north, into the Redwash. It has its own seed, so nothing above it moved.
const north = seededRandom(77),
  road = 28 * 16;
for (let y = 0; y < 128; y++) {
  const middle = road + Math.round(5 * Math.sin(y / 17)),
    half = y < 74 ? 22 : 22 - (y - 74) * 0.42;
  for (let dx = -30; dx <= 30; dx++) {
    const edge = Math.abs(dx) - half + north() * 6;
    if (edge > 0) continue;
    // Red at the far end. Whatever is up there has been running down the ruts.
    const red = north() * 90 > y + Math.abs(dx);
    const worn = Math.abs(dx) < half - 7;
    const tones = red
      ? ['#5c3036', '#6b373a', '#4d292f']
      : worn
        ? ['#787572', '#827e79', '#6f6c6b']
        : ['#626a70', '#687174', '#5b646a'];
    c.set(middle + dx, y, tones[Math.floor(north() * 3)]);
  }
}
for (let y = 0; y < 4; y++) for (const x of [27, 28]) obstacles[y][x] = T.EMPTY;
c.save('public/assets/maps/glade-aftermath.png');
// Everything the incident needs, in both versions, so the clearing does not move when the
// wood dies: the ambush markers in the living glade line up with the arena in the dead one.
function trail(objects) {
  objects.point('from-village', 'spawn', 19.5, 21.5);
  // Back down from the Redwash. Clear of the northern trees in both versions.
  objects.point('from-redwash', 'spawn', 27.5, 5.5);
  objects.rect('to-village', 'exit', 19, H - 1, 2, 1, {
    targetMap: 'willowbrook',
    targetSpawn: 'from-glade',
  });
  // Where the player stands when the wood turns, so the reload lands them where they were.
  objects.point('clearing', 'spawn', 19.5, 17.5);
  objects.rect('glade-clearing', 'zone', 13, 11, 14, 9);
  objects.point('fallen', 'marker', 19.5, 15.5);
  objects.point('roots', 'marker', 17.5, 7.5);
  objects.point('wolf-1', 'marker', 15.5, 15.5);
  objects.point('wolf-2', 'marker', 23.5, 15.5);
}
// The roots occupy the same ground before and after the blast.
obstacles[7].fill(T.WALL, 16, 20);
trail(objects);
// The way on opens only once the wood has died. MAP_REQUIRES decides when it may be taken.
objects.rect('to-redwash', 'exit', 27, 0, 2, 0.7, {
  targetMap: 'redwash',
  targetSpawn: 'from-glade',
});
// Only the dead wood has a boss in it. The arena is the clearing it rose in.
objects.rect('boss-arena', 'zone', 13, 11, 14, 9);
objects.point('The Ashen Howl', 'enemy', 19.5, 15.5, { enemyId: 'ashen-howl' });
writeMap('glade-aftermath', {
  ground,
  obstacles,
  objects,
  properties: { displayName: 'Ashen Glade' },
});

// Willowbrook turf and oak sprites keep the trail continuous across the map boundary.
const meadow = grid(W, H, T.GRASS),
  grove = new ObjectLayer();
const green = seededRandom(34);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    if (green() < 0.07) meadow[y][x] = T.FLOWERS;
  }
for (let y = H - 1; y >= 11; y--) {
  const x = y >= H - 2 ? 19 : 19 + Math.round(1.4 * Math.sin((H - y - 0.5) / 3));
  meadow[y][x] = T.PATH;
  if (y >= 14) meadow[y][x + 1] = T.PATH;
}
function oak(x, y, h = 1) {
  grove.rect(green() < 0.5 ? 'oak-1' : 'oak-2', 'landmark', x, y, 2, h);
}
for (const [x, y] of trees) oak(x, y);
// Hide the boundary's solid tiles beneath layered woodland, leaving the southern trail open.
for (let x = 0; x < W; x += 2) {
  oak(x, 0, 2);
  oak(x, 2, 2);
}
for (let y = 5; y < H; y += 2) {
  oak(0, y - 1, 2);
  oak(W - 2, y - 1, 2);
}
for (let x = 1; x < W - 2; x += 2) if (x !== 19) oak(x, H - 2, 2);
trail(grove);
// The road north is overgrown until the wood dies.
for (let y = 0; y < 4; y++) for (const x of [27, 28]) obstacles[y][x] = T.WALL;
writeMap('ashen-glade', {
  ground: meadow,
  obstacles,
  objects: grove,
  properties: { displayName: 'Willowbrook Glade' },
});
