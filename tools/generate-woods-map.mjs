// Generates Whispering Woods (public/assets/maps/whispering-woods.tmj).
// Open the result in Tiled to edit it by hand; this script is only a starting point.
// Re-running it overwrites manual edits, so stop using it once the map is hand-edited.
import { seededRandom } from './lib/pixel-canvas.mjs';
import { bigTree, grid, ObjectLayer, T, writeMap } from './lib/tiled.mjs';

const W = 60;
const H = 42;

const rand = seededRandom(42);
const ground = grid(W, H, T.GRASS);
const obstacles = grid(W, H, T.EMPTY);

const start = { x: 10, y: 20 };
const camp = { x: 51, y: 32 };
const isNear = (x, y, p, r) => Math.hypot(x - p.x, y - p.y) < r;

// Ground decoration.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const r = rand();
    if (r < 0.05) ground[y][x] = T.FLOWERS;
    else if (r < 0.11) ground[y][x] = T.TALL_GRASS;
  }
}

// A winding path from the west edge (the road to Willowbrook) to the east edge.
const pathRow = [];
let py = 20;
for (let x = 0; x < W; x++) {
  if (x % 4 === 0) py = Math.max(8, Math.min(H - 8, py + Math.round((rand() - 0.5) * 3)));
  pathRow[x] = py;
  ground[py][x] = T.PATH;
  ground[py + 1][x] = T.PATH;
}
const isPath = (x, y) => ground[y][x] === T.PATH;

// A pond in the north-east.
const pond = { x: 44, y: 10, rx: 6, ry: 4 };
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const dx = (x - pond.x) / pond.rx;
    const dy = (y - pond.y) / pond.ry;
    if (dx * dx + dy * dy <= 1 && !isPath(x, y)) ground[y][x] = T.WATER;
  }
}

// A band of full-size trees around the edge, with a gap on the west for the village road.
for (let x = 0; x < W; x += 2) {
  bigTree(obstacles, x, 0);
  bigTree(obstacles, x, H - 3);
}
for (let y = 0; y < H - 2; y += 3) {
  bigTree(obstacles, 0, y);
  bigTree(obstacles, W - 2, y);
}
const roadY = pathRow[0];
for (let y = roadY - 1; y <= roadY + 2; y++) for (let x = 0; x < 2; x++) obstacles[y][x] = T.EMPTY;

// Tree clusters and scattered rocks/bushes, keeping the path, pond and start clear.
const canPlace = (x, y) =>
  x >= 2 &&
  y >= 2 &&
  x < W - 2 &&
  y < H - 2 &&
  obstacles[y][x] === T.EMPTY &&
  ground[y][x] !== T.WATER &&
  !isPath(x, y) &&
  !(y > 0 && isPath(x, y - 1)) &&
  !(y < H - 1 && isPath(x, y + 1)) &&
  !isNear(x, y, start, 5);

/** A big tree needs its whole 2x3 footprint clear. */
const canPlaceBig = (x, y) => {
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) if (!canPlace(x + col, y + row)) return false;
  }
  return true;
};

for (let i = 0; i < 16; i++) {
  const cx = 3 + Math.floor(rand() * (W - 8));
  const cy = 3 + Math.floor(rand() * (H - 8));
  const size = 2 + Math.floor(rand() * 4);
  for (let j = 0; j < size; j++) {
    const x = cx + Math.floor((rand() - 0.5) * 7);
    const y = cy + Math.floor((rand() - 0.5) * 6);
    if (canPlaceBig(x, y)) bigTree(obstacles, x, y);
  }
}
for (let y = 2; y < H - 2; y++) {
  for (let x = 2; x < W - 2; x++) {
    const r = rand();
    if (r < 0.012 && canPlace(x, y)) obstacles[y][x] = T.ROCK;
    else if (r < 0.024 && canPlace(x, y)) obstacles[y][x] = T.BUSH;
  }
}

// The herbalist's abandoned camp (quest location): a clearing with scattered crates.
for (let y = camp.y - 3; y <= camp.y + 3; y++) {
  for (let x = camp.x - 4; x <= camp.x + 4; x++) obstacles[y][x] = T.EMPTY;
}
for (const [dx, dy] of [
  [-2, -1],
  [1, -2],
  [2, 1],
]) {
  obstacles[camp.y + dy][camp.x + dx] = T.CRATE;
}
ground[camp.y][camp.x] = T.PATH;
ground[camp.y][camp.x - 1] = T.PATH;

// A cave mouth in the rocks just south of the camp: the way into Whisperroot Hollow.
const caveRow = camp.y + 4;
for (let x = camp.x - 2; x <= camp.x + 2; x++) {
  obstacles[caveRow][x] = T.CAVE_WALL;
  obstacles[caveRow + 1][x] = T.CAVE_WALL;
}
for (let x = camp.x - 1; x <= camp.x + 1; x++) {
  obstacles[caveRow][x] = T.EMPTY;
  ground[caveRow][x] = T.CAVE_MOUTH;
  obstacles[caveRow - 1][x] = T.EMPTY;
}

const objects = new ObjectLayer();
objects.point('start', 'spawn', start.x, start.y);
objects.point('from-village', 'spawn', 3, roadY);
objects.point('from-hollow', 'spawn', camp.x, caveRow - 2);
objects.rect('to-willowbrook', 'exit', 0, roadY - 1, 0.5, 4, {
  targetMap: 'willowbrook',
  targetSpawn: 'from-woods',
});
objects.rect('to-hollow', 'exit', camp.x - 1, caveRow + 0.5, 3, 0.5, {
  targetMap: 'whisperroot-hollow',
  targetSpawn: 'from-woods',
});
objects.rect('herbalist-camp', 'zone', camp.x - 4, camp.y - 3, 9, 7);

// Enemy spawn points on open grass, away from the entrance. The slime bounty asks for
// five, and defeated enemies now stay down until the area is loaded again, so the wood
// carries nine: enough to miss a few without walking out and back to reset them.
const enemies = [];
let attempts = 0;
while (enemies.length < 12 && attempts++ < 5000) {
  const x = 3 + Math.floor(rand() * (W - 6));
  const y = 3 + Math.floor(rand() * (H - 6));
  const tooClose = enemies.some((e) => Math.hypot(e.x - x, e.y - y) < 6);
  if (!canPlace(x, y) || isNear(x, y, start, 12) || tooClose) continue;
  // One wolf for every three slimes, plus the pair at the camp below.
  const enemyId = enemies.length % 4 === 3 ? 'wolf' : 'slime';
  enemies.push({ x, y, enemyId });
}
// Wolves prowl around the camp - they are what drove the herbalist away.
enemies.push({ x: camp.x - 3, y: camp.y + 2, enemyId: 'wolf' });
enemies.push({ x: camp.x + 3, y: camp.y - 2, enemyId: 'wolf' });
for (const { x, y, enemyId } of enemies) objects.point(enemyId, 'enemy', x, y, { enemyId });

// Treasure chests: an item and some gold each. The first is close to the entrance.
const chests = [
  { near: { x: start.x + 6, y: start.y - 6 }, itemId: 'barbed-arrowheads', gold: 15 },
  { near: { x: pond.x - 2, y: pond.y + pond.ry + 3 }, itemId: 'sinew-string', gold: 25 },
];
for (const chest of chests) {
  let placed = false;
  for (let r = 0; r < 6 && !placed; r++) {
    for (let dy = -r; dy <= r && !placed; dy++) {
      for (let dx = -r; dx <= r && !placed; dx++) {
        const x = chest.near.x + dx;
        const y = chest.near.y + dy;
        if (!canPlace(x, y) || isNear(x, y, start, 3)) continue;
        // Chests are named by position so their opened state can be saved.
        objects.point(`chest-${x}-${y}`, 'chest', x, y, { itemId: chest.itemId, gold: chest.gold });
        placed = true;
      }
    }
  }
  if (!placed) throw new Error(`Could not place chest near ${JSON.stringify(chest.near)}`);
}

writeMap('whispering-woods', {
  ground,
  obstacles,
  objects,
  properties: { displayName: 'Whispering Woods' },
});
