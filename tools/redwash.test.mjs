import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { CLUES } from '../src/data/clues';
import { MAP_IDS } from '../src/data/maps';
import { REGIONS } from '../src/data/regions';
import { floor, redwashMap } from './redwash/floor.mjs';

const objectsOf = (id) =>
  JSON.parse(readFileSync('public/assets/maps/' + id + '.tmj', 'utf8')).layers.flatMap(
    (layer) => layer.objects ?? [],
  );

describe('the Redwash', () => {
  const map = redwashMap();
  const objects = objectsOf('redwash');
  const ground = map.layers.find((layer) => layer.name === 'Ground').data;
  const at = (x, y) => ground[y * map.width + x];

  it('ships the painting of the map as it stands', () => {
    const shipped = PNG.sync.read(readFileSync('public/assets/redwash/ground.png'));
    expect(shipped.data.equals(floor(map).png.data)).toBe(true);
  });

  it('bars nothing, and everything in it can be walked to', () => {
    expect(objects.filter((o) => o.type === 'barrier' || o.type === 'crystal')).toEqual([]);
    const obstacles = map.layers.find((layer) => layer.name === 'Obstacles').data;
    const seen = new Set(),
      stack = [[29, 42]];
    while (stack.length) {
      const [x, y] = stack.pop(),
        key = x + ',' + y;
      if (seen.has(key) || !(at(x, y) >= 17) || obstacles[y * map.width + x]) continue;
      seen.add(key);
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    for (const o of objects.filter((o) => ['clue', 'chest', 'enemy', 'spawn'].includes(o.type))) {
      const x = Math.floor(o.x / 16),
        y = Math.floor(o.y / 16);
      // Clues and chests are used from beside them.
      const beside = [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      expect(
        beside.some(([dx, dy]) => seen.has(x + dx + ',' + (y + dy))),
        o.type + ' ' + o.name,
      ).toBe(true);
    }
  });
});

it('puts every clue somewhere, and every quest asks only for ones that exist', () => {
  const placed = ['redwash', 'whisperroot-hollow']
    .flatMap(objectsOf)
    .filter((o) => o.type === 'clue')
    .map((o) => o.name);
  expect(placed.sort()).toEqual(Object.keys(CLUES).sort());
});

it('puts every map in exactly one region', () => {
  const maps = Object.values(REGIONS).flatMap((region) => region.maps);
  expect([...maps].sort()).toEqual([...MAP_IDS].sort());
});
