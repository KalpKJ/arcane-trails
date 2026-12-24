// Generates Whisperroot Hollow, the first dungeon (public/assets/maps/whisperroot-hollow.tmj).
// Open the result in Tiled to edit it by hand; this script is only a starting point.
// Re-running it overwrites manual edits, so stop using it once the map is hand-edited.
//
// Layout, bottom to top:
//   entrance hall (shrine with the Light Orb) -> dark hub with two lumen crystals, a side
//   tunnel to a third crystal and a chest -> the throat, sealed by the barrier -> the arena.
//   Elin is held in an alcove recessed into the north wall, well clear of the fight.
//
// Rooms are carved as rectangles and then eroded against a smooth noise field, so no wall in
// the cave runs straight. Corridors are cut afterwards at their exact size: they are what
// holds the map together, and a wobbling one could pinch itself shut. Erosion can still eat
// a room's last row, so everything placed is checked against the finished map at the bottom.
import { seededRandom } from './lib/pixel-canvas.mjs';
import { grid, ObjectLayer, T, writeMap } from './lib/tiled.mjs';

const W = 36;
const H = 36;

const rand = seededRandom(99);
// Start as solid rock, then carve rooms out of it.
const ground = grid(W, H, T.CAVE_FLOOR);
const obstacles = grid(W, H, T.CAVE_WALL);

/** Smooth noise in roughly [-1, 1]. Drives every ragged wall. */
const field = (x, y) =>
  (Math.sin(x / 3.1 + y / 4.7) +
    Math.sin(y / 2.3 - x / 5.3) * 0.7 +
    Math.cos(x / 1.7 + y / 2.9) * 0.4) /
  2.1;

/** A corridor, cut exactly. Nothing erodes these, so the cave always hangs together. */
const cut = (x, y, w, h) => {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++)
      // The bottom row stays open to a corridor: it is the way out.
      if (yy > 0 && yy < H && xx > 0 && xx < W - 1) obstacles[yy][xx] = T.EMPTY;
};

/**
 * A chamber. Its edge is pushed in and out by the noise field, so the room keeps its size and
 * its exits but gains bays and buttresses. `wobble` is how far the wall may travel, in tiles;
 * a tile deeper inside the rectangle than that is never touched.
 */
const cave = (x, y, w, h, wobble) => {
  const reach = Math.ceil(wobble);
  for (let yy = y - reach; yy < y + h + reach; yy++) {
    for (let xx = x - reach; xx < x + w + reach; xx++) {
      if (yy <= 0 || yy >= H - 1 || xx <= 0 || xx >= W - 1) continue;
      // How deep inside the rectangle this tile sits; negative outside it.
      const inset = Math.min(xx - x, x + w - 1 - xx, yy - y, y + h - 1 - yy);
      if (inset + field(xx, yy) * wobble >= 0) obstacles[yy][xx] = T.EMPTY;
    }
  }
};

// --- The cave, top to bottom -----------------------------------------------------------------
cave(9, 2, 4, 3, 0.7); // Elin's alcove, barely more than a crack in the rock
cave(6, 6, 23, 10, 2.1); // the arena
cave(4, 21, 27, 6, 1.9); // the hub
cave(2, 29, 8, 5, 1.2); // the deep room
cave(11, 29, 15, 5, 1.6); // the entrance hall

cut(10, 4, 2, 3); // the alcove's neck, down into the arena
cut(17, 13, 3, 9); // the throat: the only way up, and the barrier plugs it
cut(3, 23, 4, 2); // the west tunnel's mouth on the hub
cut(2, 24, 3, 7); // ...and the tunnel down to the deep room
cut(17, 26, 3, 4); // hub down to the entrance hall
cut(17, 33, 3, 3); // the way out

// Walls with open floor below them show their front face.
for (let y = 0; y < H - 1; y++) {
  for (let x = 0; x < W; x++) {
    if (obstacles[y][x] === T.CAVE_WALL && obstacles[y + 1][x] === T.EMPTY) {
      obstacles[y][x] = T.WALL_FACE;
    }
  }
}

// Floor variety. Damp moss gathers near the entrance; the arena floor is broken, not wet.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const r = rand();
    const deep = y < 18;
    if (r < (deep ? 0.05 : 0.14)) ground[y][x] = T.MOSS;
    else if (r < (deep ? 0.28 : 0.2)) ground[y][x] = T.CRACKED;
  }
}

const isOpen = (x, y) => obstacles[y]?.[x] === T.EMPTY;
/** Drops a prop on open floor, so an eroded wall never swallows one. */
const place = (tile, points) => {
  for (const [x, y] of points) if (isOpen(x, y)) obstacles[y][x] = tile;
};
// Cover to break the sightlines in the hub, and teeth in the arena to fight around.
place(T.BOULDER, [
  [11, 23],
  [12, 23],
  [24, 24],
  [25, 24],
  [6, 31],
  [22, 31],
]);
place(T.STALAGMITE, [
  [10, 9],
  [25, 9],
  [10, 13],
  [25, 13],
  [15, 31],
  [30, 22],
  [6, 23],
]);
// A great root, dead for longer than anyone remembers. The arena is what grew up around it.
for (let x = 16; x < 20; x++) obstacles[7][x] = T.WALL;
// The way out: the cave mouth at the bottom edge.
for (let x = 17; x < 20; x++) ground[H - 1][x] = T.CAVE_MOUTH;

const objects = new ObjectLayer();
// Far enough up the hall that the HUD's hints do not cover the player on arrival.
objects.point('from-woods', 'spawn', 18, 31);
objects.rect('to-woods', 'exit', 17, H - 0.5, 3, 0.5, {
  targetMap: 'whispering-woods',
  targetSpawn: 'from-hollow',
});
objects.rect('hollow-entrance', 'zone', 11, 29, 15, 5);
// The fight's floor. It starts below the alcove, so Elin is never in it, and ends a row short
// of the throat, so the ward can come down behind the player rather than on top of them.
objects.rect('boss-arena', 'zone', 6, 6, 23, 9);

objects.point('light-orb-shrine', 'shrine', 14, 31, { spell: 'light-orb' });
objects.point('crystal-west', 'crystal', 6, 24);
objects.point('crystal-east', 'crystal', 28, 23);
objects.point('crystal-deep', 'crystal', 4, 31);
objects.rect('hollow-barrier', 'barrier', 17, 16, 3, 1);
// Shuts Elin in, and the fight out, until the Mire Heart is dead.
objects.rect('alcove-ward', 'ward', 10, 5, 2, 1);

objects.rect('root-dead', 'landmark', 16, 7, 4, 1);
objects.point('dead-root', 'clue', 17.5, 8);
objects.point('mire-heart', 'enemy', 18, 11, { enemyId: 'mire-heart' });
objects.point('Elin', 'npc', 11, 3, {
  npcId: 'herbalist',
  facing: 'down',
  hiddenByFlag: 'elin-home',
});
for (const [x, y] of [
  [21, 23],
  [9, 24],
  [27, 24],
  [4, 26],
  // Nothing in the entrance hall: arriving should not cost a hit.
  [15, 23],
]) {
  objects.point('slime', 'enemy', x, y, { enemyId: 'slime' });
}
objects.point('chest-hollow-deep', 'chest', 7, 31, { itemId: 'root-fletching', gold: 40 });

// The arena's torches are dead until the fight starts: `kindle` names the zone that lights
// them. Without this the boss sits in its own torchlight, in plain view from down the throat.
for (const [x, y] of [
  // Two to show what is standing at the back of the room, then the four corners.
  [12, 7],
  [23, 7],
  [10, 10],
  [25, 10],
  [10, 14],
  [25, 14],
]) {
  objects.point('torch', 'light', x, y, { radius: 140, kindle: 'boss-arena' });
}
// The one light up there already burning, over Elin. It is how you know she is still alive.
objects.point('alcove-glow', 'light', 11, 3, { radius: 30 });
objects.point('daylight', 'light', 18.5, H - 1, { radius: 60 });

// --- Check the finished cave ------------------------------------------------------------------
// Erosion is blind: it will happily wall in a crystal or pinch off the arena. Rather than hope,
// walk the map from the entrance and refuse to write one the player cannot finish.
const reachable = (() => {
  const seen = new Set();
  const stack = [[18, 31]];
  while (stack.length) {
    const [x, y] = stack.pop();
    const key = y * W + x;
    if (seen.has(key) || !isOpen(x, y)) continue;
    seen.add(key);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return seen;
})();

const faults = [];
for (const obj of objects.objects) {
  if (obj.width || obj.height) continue;
  const x = Math.floor(obj.x / 16),
    y = Math.floor(obj.y / 16);
  // A light may sit in the rock; anything the player has to walk to may not.
  if (obj.type === 'light') continue;
  if (!reachable.has(y * W + x)) faults.push(`${obj.name} (${obj.type}) at ${x},${y}`);
}
if (!reachable.has((H - 1) * W + 18)) faults.push('the way out');
if (faults.length) {
  throw new Error('Walled in or cut off by the cave erosion:\n  ' + faults.join('\n  '));
}

writeMap('whisperroot-hollow', {
  ground,
  obstacles,
  objects,
  properties: { displayName: 'Whisperroot Hollow', dark: 'true' },
});
