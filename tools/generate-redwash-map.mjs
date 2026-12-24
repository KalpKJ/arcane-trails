// Generates the Redwash (public/assets/maps/redwash.tmj), the first ground of the Drowned Steps.
//
// A drowned road north of the glade. The firm ground is a tangle of narrow banks between deep
// red water: most turnings are wrong, two are dead ends, and the short cuts are all silt, which
// drags at the feet. The guild's three old lamps stand at its corners. Lighting all three drops
// the ward on the forecourt of the Steps.
//
//              K lamp ----.   forecourt (ward) M
//                |         `~~~~ T ---- I ~~~~ H chest
//                J               |      |
//                |      X chest--F      |
//                E ~~~~~~~~~~~~~~~'  .--G lamp
//               / \                 /
//      lamp D--B   `----- S -------C        S: up from the glade
import { seededRandom } from './lib/pixel-canvas.mjs';
import { grid, ObjectLayer, T, writeMap } from './lib/tiled.mjs';

const W = 60,
  H = 48;
const rand = seededRandom(4242);
const FIRM = T.CAVE_FLOOR,
  SILT = T.MOSS;
const ground = grid(W, H, T.WATER),
  obstacles = grid(W, H, T.EMPTY);

const field = (x, y) =>
  (Math.sin(x / 2.7 + y / 3.9) +
    Math.sin(y / 2.1 - x / 4.6) * 0.8 +
    Math.cos(x / 1.6 - y / 2.4) * 0.4) /
  2.2;
const land = (x, y, tile) => {
  if (x < 2 || y < 2 || x >= W - 2 || y >= H) return;
  if (tile === SILT && ground[y][x] === FIRM) return;
  ground[y][x] = tile;
};
/** An island: a rough disc whose shore the noise pushes in and out. */
const island = ([cx, cy], r, tile = FIRM) => {
  for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y++)
    for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++)
      if (Math.hypot((x - cx) * 0.86, y - cy) + field(x, y) * 1.1 < r) land(x, y, tile);
};
/** A bank between two points. It wanders, and is never less than two tiles across. */
const bank = (from, to, tile = FIRM, sway = 2.2, half = 1) => {
  const [x0, y0] = from,
    [x1, y1] = to;
  const length = Math.hypot(x1 - x0, y1 - y0),
    nx = -(y1 - y0) / length,
    ny = (x1 - x0) / length;
  const phase = rand() * 6,
    turns = Math.max(1, Math.round(length / 9));
  for (let i = 0; i <= length * 2; i++) {
    const t = i / (length * 2);
    const off = Math.sin(t * Math.PI * turns + phase * 0) * sway * Math.sin(t * Math.PI);
    const x = Math.round(x0 + (x1 - x0) * t + nx * off),
      y = Math.round(y0 + (y1 - y0) * t + ny * off);
    for (let j = 0; j <= half; j++) for (let k = 0; k <= half; k++) land(x + k, y + j, tile);
  }
};

const S = [29, 43],
  B = [17, 38],
  C = [43, 39],
  D = [7, 31],
  E = [22, 30],
  F = [36, 28],
  G = [52, 30],
  X = [30, 22],
  J = [12, 20],
  K = [19, 9],
  I = [45, 19],
  H_ = [54, 13],
  T_ = [31, 16],
  M = [31, 7];

for (const [at, r] of [
  [S, 3.4],
  [B, 2.6],
  [C, 2.8],
  [D, 3.4],
  [E, 4.2],
  [F, 3.2],
  [G, 3.6],
  [X, 2.4],
  [J, 3.4],
  [K, 3.8],
  [I, 3.4],
  [H_, 2.6],
  [T_, 2.4],
  [M, 5],
])
  island(at, r);
bank([29, 44], [29, 47], FIRM, 0);
bank(S, B);
bank(S, C, FIRM, -2.4);
bank(B, D, FIRM, 1.6);
bank(B, E, FIRM, -1.4);
bank(C, G, FIRM, 2.4);
bank(C, F, FIRM, -2);
bank(F, X, FIRM, 1.6);
bank(E, J, FIRM, 2.6);
bank(J, K, FIRM, -2.2);
bank(F, I, FIRM, 2.2);
bank(I, T_, FIRM, -1.8);
// The short cuts. Every one of them is silt.
bank(E, F, SILT, 1.6, 2);
bank(G, I, SILT, -2, 2);
bank(I, H_, SILT, 1.2, 2);
bank(K, T_, SILT, 1.8, 2);
bank(D, J, SILT, -1.6, 2);
// Silt collects round the shores as well, so even good ground has bad edges.
for (let y = 3; y < H - 3; y++)
  for (let x = 3; x < W - 3; x++) {
    if (ground[y][x] !== FIRM) continue;
    const shore = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([i, j]) => ground[y + j][x + i] === T.WATER);
    if (shore && field(x * 1.7, y * 1.3) > 0.52) ground[y][x] = SILT;
  }
// Open water between the north lamp and the forecourt, or the ward could be walked round.
for (let y = 2; y < 14; y++) for (const x of [25, 26]) ground[y][x] = T.WATER;
// The throat up to the forecourt, cut exactly: the ward has to plug it.
for (let y = 10; y < 16; y++)
  for (let x = 26; x < 37; x++) if (y < 14 && y > 11) ground[y][x] = T.WATER;
for (let y = 10; y < 16; y++) for (let x = 30; x < 33; x++) ground[y][x] = FIRM;

const objects = new ObjectLayer();
const taken = new Set();
/** A prop that stands in the way. Its art is drawn from the map object. */
const stand = (name, x, y, w = 2) => {
  for (let i = 0; i < w; i++) {
    obstacles[y][x + i] = T.WALL;
    taken.add(x + i + ',' + y);
  }
  objects.rect('rw-' + name, 'landmark', x, y, w, 1);
};
objects.point('from-glade', 'spawn', 29, 42);
// In front of the stairs. Only the developer menu arrives here.
objects.point('steps', 'spawn', 31, 6);
objects.rect('to-glade', 'exit', 28, H - 0.6, 4, 0.6, {
  targetMap: 'ashen-glade',
  targetSpawn: 'from-redwash',
});
objects.rect('redwash-edge', 'zone', 24, 38, 12, 6);
objects.rect('drowned-steps', 'zone', 25, 3, 13, 8);

// The guild's lamps, and what was left beside each.
objects.point('lamp-west', 'crystal', 6, 30);
objects.point('lamp-east', 'crystal', 53, 29);
objects.point('lamp-north', 'crystal', 18, 7);
objects.rect('steps-ward', 'barrier', 30, 13, 3, 1);
objects.point('redwash-contract', 'clue', 9, 32);
objects.point('redwash-cloth', 'clue', 50, 31);
objects.point('redwash-stone', 'clue', 21, 9);
objects.point('steps-door', 'clue', 31, 4);
stand('lamp', 5, 29, 1);
stand('lamp', 54, 28, 1);
stand('lamp', 17, 6, 1);
stand('stone', 20, 8);
stand('gate', 30, 3, 3);

// Beside the lamps, and small enough to step over.
objects.rect('rw-satchel', 'landmark', 9, 32, 1, 1);
objects.rect('rw-cloth', 'landmark', 50, 31, 1, 1);

stand('ribs', 21, 28, 3);
stand('tree', 24, 32, 1);
stand('stag', 34, 27, 3);
stand('tree', 38, 30, 1);
stand('arch', 10, 18, 3);
stand('antlers', 14, 22, 1);
stand('tree', 47, 17, 1);
stand('cart', 42, 38, 3);
stand('sign', 31, 41, 1);
stand('boulder', 16, 37);
stand('ribs', 46, 20, 3);
stand('tree', 27, 6, 1);
stand('tree', 35, 8, 1);

for (const [x, y] of [
  [23, 30],
  [37, 28],
  [11, 21],
  [44, 18],
  [28, 8],
  [34, 6],
])
  objects.point('thresher', 'enemy', x, y, { enemyId: 'thresher' });
for (const [x, y] of [
  [17, 39],
  [20, 32],
  [44, 40],
  [13, 19],
  [51, 32],
  [31, 15],
  [31, 9],
])
  objects.point('rootling', 'enemy', x, y, { enemyId: 'rootling' });
objects.point('chest-drowned', 'chest', 30, 21, { itemId: 'whisper-lens', gold: 70 });
objects.point('chest-silt', 'chest', 54, 12, { itemId: 'swift-charm', gold: 90 });
objects.point('steps-glow', 'light', 31, 3, { radius: 54 });
objects.point('road', 'light', 29.5, H - 1, { radius: 70 });

// --- Refuse to write a map the player cannot finish --------------------------------------------
const open = (x, y) =>
  x >= 0 && y >= 0 && x < W && y < H && ground[y][x] !== T.WATER && obstacles[y][x] === T.EMPTY;
const seen = new Set(),
  stack = [[29, 42]];
while (stack.length) {
  const [x, y] = stack.pop();
  if (seen.has(x + ',' + y) || !open(x, y)) continue;
  seen.add(x + ',' + y);
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
const near = (x, y) =>
  [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
  ].some(([i, j]) => seen.has(x + i + ',' + (y + j)));
const faults = objects.objects
  .filter((o) => ['spawn', 'crystal', 'clue', 'enemy', 'chest'].includes(o.type))
  .filter((o) => {
    const x = Math.floor(o.x / 16),
      y = Math.floor(o.y / 16);
    // Clues and lamps are used from beside them. Everything else has to be stood on.
    return ['clue', 'crystal'].includes(o.type) ? !near(x, y) : !seen.has(x + ',' + y);
  })
  .map((o) => `${o.name} at ${o.x / 16 - 0.5},${o.y / 16 - 0.5}`);
if (faults.length) throw new Error('Out of reach in the Redwash:\n  ' + faults.join('\n  '));

if (process.argv.includes('--show')) {
  const marks = new Map(
    objects.objects
      .filter((o) => !o.width)
      .map((o) => [
        Math.floor(o.x / 16) + ',' + Math.floor(o.y / 16),
        { enemy: o.name[0], crystal: 'L', clue: '?', chest: '$', spawn: '@', light: '*' }[o.type],
      ]),
  );
  for (let y = 0; y < H; y++)
    console.log(
      String(y).padStart(2) +
        ' ' +
        ground[y]
          .map(
            (t, x) =>
              marks.get(x + ',' + y) ??
              (obstacles[y][x] !== T.EMPTY ? 'X' : t === T.WATER ? ' ' : t === SILT ? '~' : '.'),
          )
          .join(''),
    );
}
writeMap('redwash', {
  ground,
  obstacles,
  objects,
  properties: {
    displayName: 'The Redwash',
    dark: 'true',
    // Murk rather than a cave's black: the shape of the ground shows, the way through does not.
    gloom: 0.4,
    lampRadius: 104,
    // Tiled id of the ground that slows whoever is standing in it.
    silt: SILT + 1,
  },
});
