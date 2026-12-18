// Generates Willowbrook village (public/assets/maps/willowbrook.tmj).
// Open the result in Tiled to edit it by hand; this script is only a starting point.
// Re-running it overwrites manual edits, so stop using it once the map is hand-edited.
import { seededRandom } from './lib/pixel-canvas.mjs';
import { bigTree, grid, ObjectLayer, T, writeMap } from './lib/tiled.mjs';

// The village is laid out so a person reads as small: houses stand six tiles tall and the
// trees around the edge are 2x3, rather than everything being one tile like a doll's house.
const W = 56;
const H = 42;
const ROAD_Y = 21;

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

// A band of full-size trees around the edge, open on the east where the road leaves.
for (let x = 0; x < W; x += 2) {
  bigTree(obstacles, x, 0);
  bigTree(obstacles, x, H - 3);
}
for (let y = 0; y < H - 2; y += 3) {
  bigTree(obstacles, 0, y);
  bigTree(obstacles, W - 2, y);
}
fill(obstacles, W - 2, ROAD_Y - 1, 2, 4, T.EMPTY);

// Central plaza and roads.
fill(ground, 20, 16, 16, 12, T.PLAZA);
fill(ground, 36, ROAD_Y, W - 36, 2, T.PATH); // east road to the woods
fill(ground, 27, 10, 2, 6, T.PATH); // north to the guild hall
fill(ground, 27, 28, 2, 7, T.PATH); // south

/**
 * A house: three rows of roof, a row of eaves, then two wall rows with windows and a door.
 * Six tiles tall, so it stands well above a person. Returns the tile below the door.
 */
function house(x, y, width) {
  fill(obstacles, x, y, width, 3, T.ROOF);
  fill(obstacles, x, y + 3, width, 1, T.EAVE);
  fill(obstacles, x, y + 4, width, 2, T.WALL);
  const door = x + Math.floor(width / 2);
  obstacles[y + 4][x + 1] = T.WINDOW;
  obstacles[y + 4][x + width - 2] = T.WINDOW;
  obstacles[y + 5][x + 1] = T.WINDOW;
  obstacles[y + 5][x + width - 2] = T.WINDOW;
  obstacles[y + 5][door] = T.DOOR;
  ground[y + 6][door] = T.PATH;
  return { x: door, y: y + 6 };
}

const guildDoor = house(22, 4, 12); // Adventurer's Guild hall (north)
const homeDoor = house(5, 9, 8); // home (north-west)
const shopDoor = house(5, 27, 9); // shop (south-west)
const weaverDoor = house(44, 7, 8); // home (north-east)
const gardenDoor = house(44, 28, 8); // home (south-east)

// Paths from the guild and shop doors to the plaza.
fill(ground, guildDoor.x, guildDoor.y, 1, 16 - guildDoor.y, T.PATH);
fill(ground, shopDoor.x, shopDoor.y, 1, 1, T.PATH);
fill(ground, shopDoor.x, shopDoor.y, 20 - shopDoor.x, 1, T.PATH);

// Crates by the shop, a few shade trees.
obstacles[34][18] = T.CRATE;
obstacles[35][18] = T.CRATE;

for (const [x, y] of [
  [15, 11],
  [38, 12],
  [16, 36],
  [38, 33],
  [49, 25],
]) {
  bigTree(obstacles, x, y);
}

const objects = new ObjectLayer();
// The rectangle gives both the footprint and the bottom anchor for the artwork.
for (const [key, x, y, w, h] of [
  ['spring', 26, 20, 4, 3],
  ['herbs', 5, 18, 7, 2],
  ['herbs', 5, 21, 7, 2],
  ['well', 46, 3, 3, 2],
]) {
  fill(obstacles, x, y, w, h, T.WALL);
  objects.rect(key, 'landmark', x, y, w, h);
}
// Remove one complete tree. The lower end of the trail frays into the grass.
fill(obstacles, 8, 0, 2, 3, T.EMPTY);
fill(ground, 8, 0, 2, 5, T.PATH);
ground[5][8] = ground[6][8] = ground[6][7] = T.PATH;
objects.rect('to-glade', 'exit', 8, 0, 2, 2, {
  targetMap: 'ashen-glade',
  targetSpawn: 'from-village',
});
objects.point('from-glade', 'spawn', 8.5, 3.5);
// Bram, planted across the trail mouth until Rowan sends the player up it.
objects.point('Bram', 'npc', 8.5, 2.5, {
  npcId: 'woodsman',
  facing: 'down',
  hiddenByFlag: 'glade:called',
});
objects.rect('Climb down', 'door', 45.5, 5, 4, 2, { targetMap: 'old-well' });
objects.point('from-old-well', 'spawn', 47, 5);
// Keep the original yard spawn for older saves.
objects.point('start', 'spawn', guildDoor.x, guildDoor.y + 3);
objects.point('from-woods', 'spawn', W - 5, ROAD_Y);
objects.rect('to-woods', 'exit', W - 0.5, ROAD_Y - 1, 0.5, 4, {
  targetMap: 'whispering-woods',
  targetSpawn: 'from-village',
});

for (const [door, id, label] of [
  [homeDoor, 'home', 'Home'],
  [guildDoor, 'guild-hall', 'Guild Hall'],
  [shopDoor, 'supplies', 'Tobin’s Supplies'],
  [weaverDoor, 'weavers-house', 'Weaver’s cottage'],
  [gardenDoor, 'garden-house', 'Garden cottage'],
]) {
  objects.rect(label, 'door', door.x - 0.5, door.y, 2, 2.5, { targetMap: id });
  objects.point('from-' + id, 'spawn', door.x, door.y + 0.5);
}

// Villagers. Their dialogue lives in src/data/npcs.ts under the same npcId.
objects.point('Mira', 'npc', guildDoor.x + 4, guildDoor.y + 2, {
  npcId: 'assistant',
  facing: 'left',
});
objects.point('Old Hessa', 'npc', 21, 24, { npcId: 'villager', facing: 'right' });
// Two children playing in the plaza, facing each other. Bree keeps finding crystals that have
// gone out and has no idea what she is telling anyone.
objects.point('Tam', 'npc', 25, 25.5, { npcId: 'child-boy', facing: 'right' });
objects.point('Bree', 'npc', 30, 25.5, { npcId: 'child-girl', facing: 'left' });
// Elin, once the news has reached Mira. She stands beside her, which is where someone who has
// just been carried out of a cave would be.
objects.point('Elin', 'npc', guildDoor.x + 5, guildDoor.y + 3, {
  npcId: 'herbalist',
  facing: 'left',
  needsFlag: 'elin-home',
});

writeMap('willowbrook', {
  ground,
  obstacles,
  objects,
  properties: { displayName: 'Willowbrook', safe: 'true' },
});
