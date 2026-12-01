// Generates a Tiled-compatible test map (public/assets/maps/test-meadow.tmj).
// Open the result in Tiled to edit it by hand; this script is only a starting point.
// Re-running it overwrites manual edits, so stop using it once the map is hand-edited.
import fs from 'node:fs';
import path from 'node:path';
import { seededRandom } from './lib/pixel-canvas.mjs';

const W = 60;
const H = 40;
const TILE = 16;

// Tile indices in tilesets/placeholder.png (see generate-placeholder-art.mjs).
const GRASS = 0;
const FLOWERS = 1;
const PATH = 2;
const WATER = 3;
const TREE = 4;
const ROCK = 5;
const BUSH = 6;
const TALL_GRASS = 7;
const EMPTY = -1;

const rand = seededRandom(42);
const ground = Array.from({ length: H }, () => Array(W).fill(GRASS));
const obstacles = Array.from({ length: H }, () => Array(W).fill(EMPTY));

const spawn = { x: 10, y: 20 };
const isNear = (x, y, p, r) => Math.hypot(x - p.x, y - p.y) < r;

// Ground decoration.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const r = rand();
    if (r < 0.05) ground[y][x] = FLOWERS;
    else if (r < 0.11) ground[y][x] = TALL_GRASS;
  }
}

// A winding path from the west edge to the east edge.
let py = 20;
for (let x = 0; x < W; x++) {
  if (x % 4 === 0) py = Math.max(8, Math.min(H - 8, py + Math.round((rand() - 0.5) * 3)));
  ground[py][x] = PATH;
  ground[py + 1][x] = PATH;
}
const isPath = (x, y) => ground[y][x] === PATH;

// A pond in the north-east.
const pond = { x: 44, y: 10, rx: 6, ry: 4 };
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const dx = (x - pond.x) / pond.rx;
    const dy = (y - pond.y) / pond.ry;
    if (dx * dx + dy * dy <= 1 && !isPath(x, y)) ground[y][x] = WATER;
  }
}

// A two-tile tree border so the player cannot leave the map.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) obstacles[y][x] = TREE;
  }
}

// Tree clusters and scattered rocks/bushes, keeping the path, pond and spawn clear.
const canPlace = (x, y) =>
  x >= 2 &&
  y >= 2 &&
  x < W - 2 &&
  y < H - 2 &&
  obstacles[y][x] === EMPTY &&
  ground[y][x] !== WATER &&
  !isPath(x, y) &&
  !(y > 0 && isPath(x, y - 1)) &&
  !(y < H - 1 && isPath(x, y + 1)) &&
  !isNear(x, y, spawn, 5);

for (let i = 0; i < 14; i++) {
  const cx = 3 + Math.floor(rand() * (W - 6));
  const cy = 3 + Math.floor(rand() * (H - 6));
  const size = 3 + Math.floor(rand() * 6);
  for (let j = 0; j < size; j++) {
    const x = cx + Math.floor((rand() - 0.5) * 5);
    const y = cy + Math.floor((rand() - 0.5) * 4);
    if (canPlace(x, y)) obstacles[y][x] = TREE;
  }
}
for (let y = 2; y < H - 2; y++) {
  for (let x = 2; x < W - 2; x++) {
    const r = rand();
    if (r < 0.012 && canPlace(x, y)) obstacles[y][x] = ROCK;
    else if (r < 0.024 && canPlace(x, y)) obstacles[y][x] = BUSH;
  }
}

// Enemy spawn points on open grass, away from the player spawn.
const objects = [
  {
    id: 1,
    name: 'player-spawn',
    type: 'spawn',
    x: (spawn.x + 0.5) * TILE,
    y: (spawn.y + 0.5) * TILE,
    width: 0,
    height: 0,
    rotation: 0,
    visible: true,
    point: true,
  },
];
let nextId = 2;
let attempts = 0;
while (objects.length < 9 && attempts++ < 5000) {
  const x = 3 + Math.floor(rand() * (W - 6));
  const y = 3 + Math.floor(rand() * (H - 6));
  const tooClose = objects.some((o) => Math.hypot(o.x / TILE - x, o.y / TILE - y) < 6);
  if (!canPlace(x, y) || isNear(x, y, spawn, 12) || tooClose) continue;
  // Roughly one wolf for every two slimes.
  const enemyId = (objects.length - 1) % 3 === 1 ? 'wolf' : 'slime';
  objects.push({
    id: nextId++,
    name: enemyId,
    type: 'enemy',
    x: (x + 0.5) * TILE,
    y: (y + 0.5) * TILE,
    width: 0,
    height: 0,
    rotation: 0,
    visible: true,
    point: true,
    properties: [{ name: 'enemyId', type: 'string', value: enemyId }],
  });
}

// Treasure chests: an item and some gold each. The first is close to spawn so it's found early.
const chests = [
  { near: { x: spawn.x + 6, y: spawn.y - 6 }, itemId: 'forest-cloak', gold: 15 },
  { near: { x: pond.x - 2, y: pond.y + pond.ry + 3 }, itemId: 'ember-ring', gold: 25 },
];
for (const chest of chests) {
  let placed = false;
  for (let r = 0; r < 6 && !placed; r++) {
    for (let dy = -r; dy <= r && !placed; dy++) {
      for (let dx = -r; dx <= r && !placed; dx++) {
        const x = chest.near.x + dx;
        const y = chest.near.y + dy;
        if (!canPlace(x, y) || isNear(x, y, spawn, 3)) continue;
        objects.push({
          id: nextId++,
          name: 'chest',
          type: 'chest',
          x: (x + 0.5) * TILE,
          y: (y + 0.5) * TILE,
          width: 0,
          height: 0,
          rotation: 0,
          visible: true,
          point: true,
          properties: [
            { name: 'itemId', type: 'string', value: chest.itemId },
            { name: 'gold', type: 'int', value: chest.gold },
          ],
        });
        placed = true;
      }
    }
  }
  if (!placed) throw new Error(`Could not place chest near ${JSON.stringify(chest.near)}`);
}

// Tiled stores tiles as global IDs: 0 = empty, otherwise tile index + firstgid (1).
const toData = (grid) => grid.flat().map((t) => (t === EMPTY ? 0 : t + 1));
const tileLayer = (id, name, grid) => ({
  id,
  name,
  type: 'tilelayer',
  width: W,
  height: H,
  x: 0,
  y: 0,
  opacity: 1,
  visible: true,
  data: toData(grid),
});
const collides = [{ name: 'collides', type: 'bool', value: true }];

const map = {
  type: 'map',
  version: '1.10',
  tiledversion: '1.11.0',
  orientation: 'orthogonal',
  renderorder: 'right-down',
  infinite: false,
  compressionlevel: -1,
  width: W,
  height: H,
  tilewidth: TILE,
  tileheight: TILE,
  nextlayerid: 4,
  nextobjectid: nextId,
  layers: [
    tileLayer(1, 'Ground', ground),
    tileLayer(2, 'Obstacles', obstacles),
    {
      id: 3,
      name: 'Objects',
      type: 'objectgroup',
      draworder: 'topdown',
      x: 0,
      y: 0,
      opacity: 1,
      visible: true,
      objects,
    },
  ],
  tilesets: [
    {
      firstgid: 1,
      name: 'placeholder',
      image: '../tilesets/placeholder.png',
      imagewidth: 128,
      imageheight: 16,
      tilewidth: TILE,
      tileheight: TILE,
      tilecount: 8,
      columns: 8,
      margin: 0,
      spacing: 0,
      tiles: [WATER, TREE, ROCK, BUSH].map((id) => ({ id, properties: collides })),
    },
  ],
};

const file = path.resolve('public/assets/maps/test-meadow.tmj');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(map));
console.log(
  `wrote ${path.relative(process.cwd(), file)} with ${objects.length - 1} objects besides the spawn`,
);
