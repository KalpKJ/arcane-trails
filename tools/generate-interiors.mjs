// Each room has a baked pixel backdrop and a matching invisible collision layer.
// Work in design pixels here, snapping solid furniture to the 16px map grid.
import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';
import { grid, ObjectLayer, T, writeMap } from './lib/tiled.mjs';

const ink = '#211926',
  shade = '#3e2430',
  timber = '#6b3931',
  oak = '#9f5a39',
  honey = '#da9151',
  gold = '#f2bd64',
  cream = '#ffe7ab';
const out = 'public/assets/interiors';
const rooms = [
  ['home', 'Your cottage', '#50663e', '#829352'],
  ['guild-hall', 'Guild Hall', '#73333a', '#bd5541'],
  ['supplies', 'Tobin’s Supplies', '#245455', '#49887a'],
  ['weavers-house', 'Weaver’s cottage', '#5d375e', '#a75e74'],
  ['garden-house', 'Elin’s Herbs', '#425b42', '#788748'],
];

/** Draws one of the herbalist's things, reduced the way the item icons are. */
function stamp(canvas, name, x, y, size) {
  const own = 'tools/interiors/' + name + '.png';
  const png = PNG.sync.read(
    readFileSync(existsSync(own) ? own : 'public/assets/sprites/items/' + name + '.png'),
  );
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = Math.floor(((i + 0.5) * png.width) / size),
        v = Math.floor(((j + 0.5) * png.height) / size);
      const at = 4 * (v * png.width + u);
      if (png.data[at + 3] < 128) continue;
      const hex = [0, 1, 2].map((k) => png.data[at + k].toString(16).padStart(2, '0')).join('');
      canvas.set(x + i, y + j, '#' + hex);
    }
}

for (const [id, name, dark, bright] of rooms) {
  const c = new PixelCanvas(480, 270),
    rand = seededRandom(184 + id.length);
  const obstacles = grid(30, 17, T.EMPTY),
    objects = new ObjectLayer();
  const solid = (x, y, w, h) => {
    for (let j = y / 16; j < (y + h) / 16; j++) obstacles[j].fill(T.WALL, x / 16, (x + w) / 16);
  };
  const box = (x, y, w, h, col, edge = ink) => {
    c.rect(x, y, w, h, edge);
    c.rect(x + 1, y + 1, w - 2, h - 2, col);
  };
  const npc = (id, x, y, facing = 'down') =>
    objects.point(id, 'npc', x / 16 - 0.5, y / 16 - 0.5, { npcId: id, facing });
  const beam = (x, y, w, h) => {
    box(x, y, w, h, timber);
    c.rect(x + 1, y + 1, w - 2, 2, oak);
    c.rect(x + 1, y + 1, 2, h - 2, oak);
  };
  const pot = (x, y) => {
    box(x - 6, y, 12, 10, '#a44f35');
    box(x - 8, y - 2, 16, 5, '#d57e46');
    for (const dx of [-6, 6, 0]) {
      c.ellipse(x + dx, y - 7 + (dx ? 1 : -4), 5, 7, '#28493a');
      c.ellipse(x + dx - 1, y - 9 + (dx ? 1 : -4), 4, 4, '#608049');
      c.rect(x + dx - 2, y - 11 + (dx ? 1 : -4), 3, 2, '#abc062');
    }
  };
  const shelf = (x, y) => {
    solid(x, y, 48, 16);
    box(x, y - 31, 48, 47, shade);
    for (let j = 0; j < 3; j++) {
      const sy = y - 30 + j * 14;
      for (let dx = 4; dx <= 40; dx += 4) {
        const h = 6 + Math.floor(rand() * 6);
        c.rect(
          x + dx,
          sy + 12 - h,
          3,
          h,
          [oak, '#7e9459', '#5d7783', '#b05341', '#d69452'][Math.floor(rand() * 5)],
        );
        c.rect(x + dx, sy + 10, 3, 1, gold);
      }
      beam(x, sy + 12, 48, 4);
    }
    beam(x - 1, y - 34, 50, 5);
  };
  const table = (x, y, w) => {
    solid(x, y, w, 32);
    c.rect(x - 2, y + 4, w + 4, 31, '#48252a');
    for (const dx of [3, w - 9]) beam(x + dx, y + 8, 6, 24);
    beam(x, y, w, 24);
    for (let i = 0; i < 3; i++) c.rect(x + 2, y + 3 + 6 * i, w - 4, 5, oak);
  };
  const bed = (x, y) => {
    solid(x, y, 80, 48);
    box(x, y + 3, 80, 45, shade);
    box(x + 3, y + 4, 74, 35, '#c7a678');
    box(x + 6, y + 7, 19, 27, '#f0d7a6', '#a88163');
    c.rect(x + 8, y + 8, 15, 3, '#fff1cf');
    for (const dx of [0, 75]) beam(x + dx, y, 5, 46);
    box(x + 28, y + 3, 47, 39, dark);
    c.rect(x + 29, y + 4, 45, 28, bright);
    for (const dx of [31, 34, 68, 71]) c.rect(x + dx, y + 5, 1, 34, gold);
    for (let i = -5; i <= 5; i++) c.rect(x + 51 + i, y + 13 + Math.abs(i), 2, 2, cream);
  };
  c.rect(0, 0, 480, 270, '#100e19');
  solid(0, 0, 480, 80);
  solid(0, 80, 64, 144);
  solid(416, 80, 64, 144);
  solid(0, 224, 480, 48);
  // Floorboards with staggered joins, knots and a woven runner.
  c.rect(64, 80, 352, 144, shade);
  for (let y = 80; y < 224; y += 8) {
    c.rect(64, y, 352, 7, ['#875036', '#945638', '#8d5238'][Math.floor(rand() * 3)]);
    c.rect(64, y, 352, 1, '#aa6a43');
    for (let x = 67 + Math.floor(rand() * 60); x < 410; x += 72) {
      c.rect(x, y, 1, 7, timber);
      c.rect(x + 2, y + 3, 2, 1, timber);
      if (x < 367) c.rect(x + 12, y + 4, 26, 1, '#995939');
    }
  }
  const rugWidth = id === 'guild-hall' ? 128 : 96;
  const rx = 240 - rugWidth / 2;
  for (let i = 0; i < rugWidth; i += 3) c.rect(rx + i, 105, 2, 107, '#d39b60');
  box(rx, 108, rugWidth, 100, dark);
  box(rx + 4, 112, rugWidth - 8, 92, bright, gold);
  box(rx + 9, 117, rugWidth - 18, 82, dark, gold);
  for (let i = -24; i <= 24; i++) {
    const h = 24 - Math.abs(i);
    c.rect(240 + i, 158 - h, 1, 2 * h + 1, bright);
    if (h > 3) c.rect(240 + i, 161 - h, 1, 2 * h - 5, dark);
    if (h > 12) c.rect(240 + i, 170 - h, 1, 2 * h - 23, gold);
  }
  // Timber-framed walls and morning windows.
  box(56, 20, 368, 60, '#bb8150');
  for (let x = 68; x < 416; x += 8) c.rect(x, 28, 1, 50, '#a36943');
  for (const x of [56, 416]) beam(x, 20, 8, 210);
  for (const x of [64, 176, 296, 408]) beam(x, 22, 8, 58);
  beam(54, 16, 372, 12);
  beam(64, 72, 352, 8);
  // The right-hand one stands clear of the bookcase.
  for (const x of [133, 320]) {
    box(x, 32, 28, 34, shade);
    c.rect(x + 3, 35, 22, 27, cream);
    c.rect(x + 3, 53, 22, 9, '#cecc79');
    for (let i = 0; i < 6; i++)
      c.ellipse(x + 5 + i * 3, 59, 3, Math.floor(rand() * 6) + 2, '#8fa853');
    c.rect(x + 13, 34, 2, 29, timber);
    c.rect(x + 2, 47, 24, 2, timber);
    beam(x - 3, 63, 34, 5);
    for (let y = 0; y < 15; y++)
      c.rect(x - 4 - y * 2, 80 + y * 2, 22, 2, y < 8 ? '#bd8050' : '#ac6d45');
  }
  for (const x of [64, 272]) beam(x, 224, x === 64 ? 160 : 144, 10);
  for (let i = 0; i < 3; i++) beam(224, 224 + i * 4, 48, 5);
  for (let i = 0; i < 4; i++) c.rect(241 - i * 2, 216 - i, 4 + i * 4, 1, cream);
  objects.rect('outside', 'exit', 14, 13, 3, 1, {
    targetMap: 'willowbrook',
    targetSpawn: 'from-' + id,
  });
  objects.point('start', 'spawn', 14.5, 10);
  if (id === 'guild-hall' || id === 'supplies') {
    const guild = id === 'guild-hall';
    box(224, 26, 32, 43, dark, gold);
    for (let i = -10; i <= 10; i++) {
      const h = 10 - Math.abs(i);
      c.rect(240 + i, 47 - h, 1, 2 * h + 1, gold);
      if (h > 3) c.rect(240 + i, 50 - h, 1, 2 * h - 5, dark);
    }
    shelf(80, 80);
    shelf(352, 80);
    // The desk top is drawn in front of the clerk at runtime.
    solid(192, 112, 96, 16);
    npc(guild ? 'guildmaster' : 'merchant', 240, 89);
    // In front of the desk: where class select hands the player back.
    if (guild) objects.point('desk', 'spawn', 14.5, 7.5);
    table(80, 144, 64);
    table(336, 144, 64);
    for (const x of [88, 344]) {
      if (guild) {
        box(x, 145, 32, 18, cream, timber);
        for (let j = 0; j < 4; j++) c.rect(x + 4, 149 + j * 3, 12 + j * 3, 1, oak);
      } else {
        for (let j = 0; j < 4; j++) {
          c.ellipse(x + 6 + j * 12, 154, 5, 6, j % 2 ? '#6ebec9' : '#d3574d');
          c.rect(x + 4 + j * 12, 145, 4, 4, gold);
        }
      }
      pot(x + 42, 146);
    }
    if (!guild) npc('porter', 304, 152, 'left');
    // Bram, once he has run down here with the news. He is the reason the next job exists.
    if (guild)
      objects.point('Bram', 'npc', 184 / 16 - 0.5, 150 / 16 - 0.5, {
        npcId: 'woodsman',
        facing: 'right',
        needsFlag: 'glade:called',
      });
  } else {
    bed(96, 96);
    shelf(352, 80);
    table(304, 144, 80);
    pot(363, 149);
    box(315, 146, 26, 17, cream, oak);
    for (let j = 0; j < 4; j++) c.rect(319, 150 + j * 3, 14, 1, oak);
    pot(87, 84);
    solid(80, 80, 16, 16);
    if (id === 'home') {
      objects.point('bedside', 'spawn', 9, 9);
      solid(208, 80, 48, 16);
      objects.rect('Wardrobe', 'wardrobe', 12.5, 6, 4, 2);
      box(208, 38, 48, 58, timber);
      for (const x of [211, 233]) {
        box(x, 42, 20, 47, oak);
        for (const y of [45, 69]) box(x + 3, y, 14, 17, timber, honey);
        for (const y of [47, 71]) c.rect(x + 5, y, 2, 13, oak);
      }
      for (const x of [227, 235]) box(x - 1, 62, 5, 6, gold);
      beam(205, 36, 54, 6);
      beam(206, 89, 52, 5);
      for (let i = -4; i <= 4; i++) c.rect(232 + i, 31 + Math.abs(i), 1, 5 - Math.abs(i), gold);
    }
    if (id === 'weavers-house') {
      npc('weaver', 336, 119);
      for (let j = 0; j < 4; j++) box(194 + j * 20, 53, 14, 19, j % 2 ? bright : dark);
    } else if (id === 'garden-house') {
      // Behind her table, once the news of her has reached Mira.
      objects.point('Elin', 'npc', 336 / 16 - 0.5, 119 / 16 - 0.5, {
        npcId: 'herbalist',
        facing: 'down',
        needsFlag: 'elin-home',
      });
      // Bunches drying along a rail, and the day's work out on the table.
      beam(188, 34, 104, 4);
      for (const [i, name] of [
        'lavender',
        'marigold',
        'moonleaf',
        'lavender',
        'marigold',
      ].entries())
        stamp(c, name, 187 + i * 21, 36, 20);
      for (let x = 208; x <= 288; x += 20) pot(x, 76);
      stamp(c, 'mortar', 346, 138, 20);
      stamp(c, 'jar', 304, 128, 20);
    }
  }
  c.save(out + '/' + id + '.png');
  writeMap(id, {
    ground: grid(30, 17, T.EMPTY),
    obstacles,
    objects,
    properties: { safe: 'true', displayName: name },
  });
}

const desk = new PixelCanvas(96, 26);
desk.rect(0, 0, 96, 26, ink);
desk.rect(2, 2, 92, 22, timber);
for (let y = 2; y < 15; y += 4) desk.rect(2, y, 92, 3, oak);
desk.rect(1, 16, 94, 2, honey);
for (const x of [4, 44, 88]) desk.rect(x, 18, 4, 6, honey);
for (const x of [35, 48]) {
  desk.rect(x, 2, 13, 12, cream);
  for (let y = 4; y < 13; y += 3) desk.rect(x + 2, y, 8, 1, oak);
}
desk.rect(47, 2, 1, 12, honey);
desk.rect(11, 5, 8, 8, ink);
desk.rect(13, 2, 4, 9, cream);
desk.ellipse(15, 2, 2, 2, gold);
desk.save(out + '/desk.png');
