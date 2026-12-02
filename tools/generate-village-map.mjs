// Generates Willowbrook village (public/assets/maps/willowbrook.tmj).
// Open the result in Tiled to edit it by hand; this script is only a starting point.
// Re-running it overwrites manual edits, so stop using it once the map is hand-edited.
import { seededRandom } from './lib/pixel-canvas.mjs';
import { grid, ObjectLayer, T, writeMap } from './lib/tiled.mjs';

const W = 40;
const H = 30;
const ROAD_Y = 15;

const rand = seededRandom(7);
const ground = grid(W, H, T.GRASS);
const obstacles = grid(W, H, T.EMPTY);

const fill = (layer, x, y, w, h, tile) => {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) layer[yy][xx] = tile;
};

// Grass with a few flowers.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) if (rand() < 0.06) ground[y][x] = T.FLOWERS;
}

// Tree border, open on the east where the road leaves for Whispering Woods.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) obstacles[y][x] = T.TREE;
  }
}
fill(obstacles, W - 2, ROAD_Y - 1, 2, 4, T.EMPTY);

// Central plaza and roads.
fill(ground, 14, 11, 12, 9, T.PLAZA);
fill(ground, 26, ROAD_Y, W - 26, 2, T.PATH); // east road to the woods
fill(ground, 19, 4, 2, 7, T.PATH); // north to the guild hall
fill(ground, 19, 20, 2, 4, T.PATH); // south

/**
 * A house: two rows of roof, a row of eaves, then a wall row with windows and a door.
 * Returns the tile just below the door, where NPCs can stand.
 */
function house(x, y, width) {
  fill(obstacles, x, y, width, 2, T.ROOF);
  fill(obstacles, x, y + 2, width, 1, T.EAVE);
  fill(obstacles, x, y + 3, width, 1, T.WALL);
  const door = x + Math.floor(width / 2);
  obstacles[y + 3][x + 1] = T.WINDOW;
  obstacles[y + 3][x + width - 2] = T.WINDOW;
  obstacles[y + 3][door] = T.DOOR;
  ground[y + 4][door] = T.PATH;
  return { x: door, y: y + 4 };
}

house(16, 2, 8); // Adventurer's Guild hall (north)
house(4, 5, 6); // home (north-west)
const shopDoor = house(4, 19, 7); // shop (south-west)
house(28, 4, 6); // home (north-east)
house(28, 20, 6); // home (south-east)

// A path from the shop door to the plaza.
fill(ground, shopDoor.x, shopDoor.y, 1, 1, T.PATH);
fill(ground, shopDoor.x, shopDoor.y, 14 - shopDoor.x, 1, T.PATH);

// Crates by the shop, a fenced garden and a few trees for shade.
obstacles[23][13] = T.CRATE;
obstacles[24][13] = T.CRATE;
fill(obstacles, 4, 13, 6, 1, T.FENCE);
fill(obstacles, 4, 16, 6, 1, T.FENCE);
for (const [x, y] of [
  [11, 9],
  [26, 9],
  [33, 12],
  [12, 25],
  [25, 25],
  [35, 25],
]) {
  obstacles[y][x] = T.TREE;
}

const objects = new ObjectLayer();
objects.point('start', 'spawn', 20, 16);
objects.point('from-woods', 'spawn', W - 4, ROAD_Y);
objects.rect('to-woods', 'exit', W - 0.5, ROAD_Y - 1, 0.5, 4, {
  targetMap: 'whispering-woods',
  targetSpawn: 'from-village',
});

// Villagers. Their dialogue lives in src/data/npcs.ts under the same npcId.
objects.point('Guildmaster Rowan', 'npc', 20, 8, { npcId: 'guildmaster', facing: 'down' });
objects.point('Mira', 'npc', 23, 13, { npcId: 'assistant', facing: 'left' });
objects.point('Tobin', 'npc', shopDoor.x + 1, shopDoor.y + 1, {
  npcId: 'merchant',
  facing: 'down',
});
objects.point('Old Hessa', 'npc', 15, 18, { npcId: 'villager', facing: 'right' });

writeMap('willowbrook', {
  ground,
  obstacles,
  objects,
  properties: { displayName: 'Willowbrook', safe: 'true' },
});
