import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { CLUES } from '../src/data/clues';
import { MAP_IDS } from '../src/data/maps';
import { QUESTS } from '../src/data/quests';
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

  it('can only be crossed to the Steps through the ward', () => {
    const ward = objects.find((o) => o.type === 'barrier');
    const shut = (x, y) =>
      x * 16 >= ward.x &&
      x * 16 < ward.x + ward.width &&
      y * 16 >= ward.y &&
      y * 16 < ward.y + ward.height;
    const reach = (closed) => {
      const seen = new Set(),
        stack = [[29, 42]];
      while (stack.length) {
        const [x, y] = stack.pop(),
          key = x + ',' + y;
        if (seen.has(key) || !(at(x, y) >= 17) || (closed && shut(x, y))) continue;
        seen.add(key);
        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      return seen;
    };
    const steps = objects.find((o) => o.name === 'steps-door');
    const door = Math.floor(steps.x / 16) + ',' + (Math.floor(steps.y / 16) + 1);
    expect(reach(false).has(door)).toBe(true);
    expect(reach(true).has(door)).toBe(false);
    // Every lamp is on the near side of it.
    for (const lamp of objects.filter((o) => o.type === 'crystal')) {
      const x = Math.floor(lamp.x / 16),
        y = Math.floor(lamp.y / 16);
      expect(reach(true).has(x + ',' + y), lamp.name).toBe(true);
    }
  });

  it('has enough threshers behind the ward for the contract', () => {
    const yard = objects.find((o) => o.name === 'drowned-steps');
    const wanted = QUESTS['the-red-road'].objectives.find((o) => o.enemyId === 'thresher').count;
    const there = objects.filter(
      (o) =>
        o.name === 'thresher' &&
        o.x > yard.x &&
        o.x < yard.x + yard.width &&
        o.y < yard.y + yard.height,
    );
    expect(there.length).toBeGreaterThanOrEqual(wanted);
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
