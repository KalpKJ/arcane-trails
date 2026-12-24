import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function readMap(id) {
  const map = JSON.parse(readFileSync('public/assets/maps/' + id + '.tmj', 'utf8'));
  const objects = map.layers.find((l) => l.name === 'Objects').objects;
  const obstacles = map.layers.find((l) => l.name === 'Obstacles').data;
  const blocked = (x, y) => obstacles[y * map.width + x] !== 0;
  return { objects, blocked };
}

describe('Willowbrook landmarks', () => {
  const { objects, blocked } = readMap('willowbrook');
  it('keeps both herb beds, the fountain and the well solid', () => {
    const props = objects.filter((o) => o.type === 'landmark');
    expect(props.map((o) => o.name).sort()).toEqual(['herbs', 'herbs', 'spring', 'well']);
    for (const prop of props) {
      for (let y = prop.y; y < prop.y + prop.height; y += 16)
        for (let x = prop.x; x < prop.x + prop.width; x += 16)
          expect(blocked(x / 16, y / 16)).toBe(true);
    }
  });
  it('leaves a walkable approach to every door and a clear return from the well', () => {
    for (const obj of objects.filter((o) => o.type === 'door' || o.name === 'from-old-well')) {
      expect(blocked(Math.floor((obj.x + obj.width / 2) / 16), Math.floor(obj.y / 16))).toBe(false);
    }
  });
  it('connects the ladder to the village and blocks the statue plinth', () => {
    const well = readMap('old-well');
    const ladder = well.objects.find((o) => o.type === 'exit');
    expect(ladder.properties).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'targetMap', value: 'willowbrook' }),
        expect.objectContaining({ name: 'targetSpawn', value: 'from-old-well' }),
      ]),
    );
    expect(well.blocked(15, 7)).toBe(true);
    for (let y = 8; y <= ladder.y / 16; y++) expect(well.blocked(15, y)).toBe(false);
  });
});

describe('Ashen Glade trail', () => {
  const village = readMap('willowbrook'),
    glade = readMap('ashen-glade');
  for (const [name, source, target, spawn] of [
    ['ashen-glade', village, glade, 'from-village'],
    ['willowbrook', glade, village, 'from-glade'],
  ]) {
    it('has a clear passage and return point for ' + name, () => {
      const exit = source.objects.find(
        (o) =>
          o.type === 'exit' && o.properties.some((p) => p.name === 'targetMap' && p.value === name),
      );
      expect(exit.properties).toContainEqual(
        expect.objectContaining({ name: 'targetSpawn', value: spawn }),
      );
      const start = target.objects.find((o) => o.name === spawn && o.type === 'spawn');
      expect(target.blocked(Math.floor(start.x / 16), Math.floor((start.y + 12) / 16))).toBe(false);
      for (let y = exit.y / 16; y < (exit.y + exit.height) / 16; y++)
        for (let x = exit.x / 16; x < (exit.x + exit.width) / 16; x++)
          expect(source.blocked(x, y)).toBe(false);
    });
  }
  it('keeps the path to the village clear of tree trunks', () => {
    for (let y = 21; y < 26; y++) for (const x of [19, 20]) expect(glade.blocked(x, y)).toBe(false);
    for (const obj of glade.objects.filter((o) => o.type === 'landmark'))
      expect(glade.blocked(obj.x / 16, obj.y / 16)).toBe(true);
  });
});

it('keeps both glade layouts aligned and dead trees exclusive to the aftermath', () => {
  const before = readMap('ashen-glade'),
    after = readMap('glade-aftermath');
  const trees = (map) => map.objects.filter((o) => o.type === 'landmark');
  expect(trees(before).every((o) => o.name.startsWith('oak-'))).toBe(true);
  expect(trees(after).every((o) => o.name.startsWith('snag-'))).toBe(true);
  for (const tree of trees(after))
    expect(trees(before)).toContainEqual(expect.objectContaining({ x: tree.x, y: tree.y }));
  for (let y = 0; y < 26; y++)
    for (let x = 0; x < 40; x++) {
      // The one difference: the old road north shows once the trees over it are dead.
      const road = y < 4 && (x === 27 || x === 28);
      expect(before.blocked(x, y)).toEqual(road || after.blocked(x, y));
      if (road) expect(after.blocked(x, y)).toBe(false);
    }
});
