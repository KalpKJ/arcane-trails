import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { breeze, brookStrips, elevations } from '../src/data/willowbrook';
import { glade, gladeMap, meadow, villageMap } from './willowbrook/meadow.mjs';

const image = (name) => PNG.sync.read(readFileSync('public/assets/willowbrook/' + name + '.png'));
const map = villageMap();

describe('Willowbrook artwork', () => {
  it('follows the current map and fountain position', () => {
    const ground = image('ground');
    expect([ground.width, ground.height]).toEqual([
      map.width * map.tilewidth,
      map.height * map.tileheight,
    ]);
    expect(ground.data.equals(meadow(map).png.data)).toBe(true);
    expect(image('glade').data.equals(glade(gladeMap()).png.data)).toBe(true);
  });
  it('aligns each facade with its solid tiles and entrance', () => {
    const walls = map.layers.find((l) => l.name === 'Obstacles').data;
    const doors = map.layers
      .find((l) => l.name === 'Objects')
      .objects.filter((o) => o.type === 'door');
    for (const [target, name] of Object.entries(elevations)) {
      const door = doors.find((d) =>
        d.properties.some((p) => p.name === 'targetMap' && p.value === target),
      );
      const x = (door.x + door.width / 2 - 8) / 16,
        y = door.y / 16 - 6;
      const roof = (u) => walls[y * map.width + u] === 11;
      let left = x,
        right = x;
      while (roof(left - 1)) left--;
      while (roof(right + 1)) right++;
      const front = image(name);
      expect([front.width, front.height], name).toEqual([(right - left + 1) * 16, 106]);
      expect(left + Math.floor(front.width / 32), name).toBe(x);
    }
  });
  it('loads complete animation strips with fixed contact points', () => {
    for (const [name, [width, height, count]] of Object.entries(brookStrips)) {
      const strip = image(name);
      expect([strip.width, strip.height], name).toEqual([width * count, height]);
      const row = (i, y) =>
        strip.data.subarray((y * count + i) * width * 4, (y * count + i + 1) * width * 4);
      for (let i = 1; i < count; i++) {
        const changes = Array.from({ length: height }, (_, y) => !row(i, y).equals(row(0, y)));
        expect(changes.some(Boolean), name).toBe(true);
        if (/^(oak|garden|fountain)/.test(name))
          expect(changes.slice(-5).some(Boolean), name).toBe(false);
      }
    }
  });
  it('keeps the wind in range with passing gusts across a stationary view', () => {
    const sample = (x) => Array.from({ length: 144 }, (_, i) => breeze(i / 12, x, 240));
    expect(new Set(sample(128))).toEqual(new Set([0, 1, 2, 3, 4]));
    expect(sample(128)).not.toEqual(sample(240));
  });
});
