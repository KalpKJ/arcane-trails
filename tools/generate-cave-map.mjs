// Generates Whisperroot Hollow, the first dungeon (public/assets/maps/whisperroot-hollow.tmj).
// Open the result in Tiled to edit it by hand; this script is only a starting point.
// Re-running it overwrites manual edits, so stop using it once the map is hand-edited.
//
// Layout, bottom to top:
//   entrance hall (shrine with the Light Orb) -> dark hub with two lumen crystals, a side
//   tunnel to a third crystal and a chest -> magic barrier -> boss arena (Elin is trapped here)
import { seededRandom } from './lib/pixel-canvas.mjs';
import { grid, ObjectLayer, T, writeMap } from './lib/tiled.mjs';

const W = 36;
const H = 36;

const rand = seededRandom(99);
// Start as solid rock, then carve rooms out of it.
const ground = grid(W, H, T.CAVE_FLOOR);
const obstacles = grid(W, H, T.CAVE_WALL);

const carve = (x, y, w, h) => {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) obstacles[yy][xx] = T.EMPTY;
};

carve(8, 2, 20, 10); // boss arena
carve(16, 12, 4, 3); // barrier corridor
carve(5, 15, 26, 8); // hub
carve(2, 17, 3, 2); // west tunnel...
carve(2, 19, 2, 8); // ...heading south...
carve(2, 26, 8, 5); // ...to the deep room
carve(16, 23, 4, 3); // corridor down to the entrance
carve(11, 26, 14, 7); // entrance hall
carve(16, 33, 4, 3); // way out

// Walls with open floor below them show their front face.
for (let y = 0; y < H - 1; y++) {
  for (let x = 0; x < W; x++) {
    if (obstacles[y][x] === T.CAVE_WALL && obstacles[y + 1][x] === T.EMPTY) {
      obstacles[y][x] = T.WALL_FACE;
    }
  }
}

// Floor variety.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const r = rand();
    if (r < 0.12) ground[y][x] = T.MOSS;
    else if (r < 0.18) ground[y][x] = T.CRACKED;
  }
}

// Cover in the hub, pillars in the arena, a few stalagmites for character.
const place = (tile, points) => {
  for (const [x, y] of points) obstacles[y][x] = tile;
};
place(T.BOULDER, [
  [11, 18],
  [12, 18],
  [23, 19],
  [24, 19],
  [7, 28],
]);
place(T.STALAGMITE, [
  [11, 5],
  [24, 5],
  [11, 9],
  [24, 9],
  [13, 27],
  [22, 31],
  [29, 21],
]);
// The way out: the cave mouth at the bottom edge.
for (let x = 16; x < 20; x++) ground[H - 1][x] = T.CAVE_MOUTH;

const objects = new ObjectLayer();
objects.point('from-woods', 'spawn', 17, 31);
objects.rect('to-woods', 'exit', 16, H - 0.5, 4, 0.5, {
  targetMap: 'whispering-woods',
  targetSpawn: 'from-hollow',
});
objects.rect('hollow-entrance', 'zone', 11, 26, 14, 7);
objects.rect('boss-arena', 'zone', 8, 2, 20, 9);

objects.point('light-orb-shrine', 'shrine', 14, 28, { spell: 'light-orb' });
objects.point('crystal-west', 'crystal', 6, 16);
objects.point('crystal-east', 'crystal', 29, 16);
objects.point('crystal-deep', 'crystal', 3, 28);
objects.rect('hollow-barrier', 'barrier', 16, 12, 4, 1);

objects.point('mire-heart', 'enemy', 17, 6, { enemyId: 'mire-heart' });
objects.point('Elin', 'npc', 17, 3, {
  npcId: 'herbalist',
  facing: 'down',
  hiddenByFlag: 'elin-rescued',
});
for (const [x, y] of [
  [20, 18],
  [8, 21],
  [27, 21],
  [4, 22],
  [21, 29],
]) {
  objects.point('slime', 'enemy', x, y, { enemyId: 'slime' });
}
objects.point('chest-hollow-deep', 'chest', 8, 27, { itemId: 'swift-charm', gold: 40 });

// Light sources (radius in pixels). The arena is torch-lit so the boss fight is readable;
// the hub is left dark on purpose - that's what the Light Orb is for.
for (const [x, y] of [
  [9, 3],
  [26, 3],
  [9, 10],
  [26, 10],
]) {
  objects.point('torch', 'light', x, y, { radius: 80 });
}
objects.point('daylight', 'light', 17.5, H - 1, { radius: 60 });

writeMap('whisperroot-hollow', {
  ground,
  obstacles,
  objects,
  properties: { displayName: 'Whisperroot Hollow', dark: 'true' },
});
