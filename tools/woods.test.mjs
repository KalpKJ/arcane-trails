import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { QUESTS } from '../src/data/quests';
import { WAYSTONE, woodStrips } from '../src/data/woods';
import { floor, trailLine, woodsMap } from './woods/floor.mjs';

const png = (name) => PNG.sync.read(readFileSync('public/assets/woods/' + name + '.png'));
const map = woodsMap();
const layer = (name) => map.layers.find((l) => l.name === name);
const ground = png('ground');
const colour = (x, y) => [
  ...ground.data.subarray(4 * (y * ground.width + x), 4 * (y * ground.width + x) + 3),
];

describe('Whispering Woods art', () => {
  it('ships every strip at the size the scene slices it', () => {
    for (const [name, [width, height, frames]] of Object.entries(woodStrips)) {
      const image = png(name);
      expect([image.width, image.height], name).toEqual([width * frames, height]);
    }
    expect([ground.width, ground.height]).toEqual([map.width * 16, map.height * 16]);
  });
  it('follows the current map', () => {
    expect(ground.data.equals(floor(map).png.data)).toBe(true);
  });
  it('covers every solid pond tile with water, so there is no invisible wall', () => {
    layer('Ground').data.forEach((tile, i) => {
      if (tile !== 4) return;
      const left = (i % map.width) * 16,
        top = Math.floor(i / map.width) * 16;
      let wet = 0;
      for (let y = top; y < top + 16; y++)
        for (let x = left; x < left + 16; x++) {
          // Moss and earth both have more green than blue. Water never does.
          const [, green, blue] = colour(x, y);
          if (blue > green) wet++;
        }
      expect(wet / 256, `tile ${left / 16},${top / 16}`).toBeGreaterThan(0.5);
    });
  });
  it('keeps the painted trail on walkable ground and joined to the village road', () => {
    const line = trailLine(map),
      walls = layer('Obstacles').data;
    for (let x = 4; x < 860; x += 4) {
      const y = line(x);
      const [red, green] = colour(x, Math.round(y));
      expect(red, `trail at ${x}`).toBeGreaterThan(green);
      expect(walls[Math.floor(y / 16) * map.width + Math.floor(x / 16)], `trail at ${x}`).toBe(0);
    }
    const exit = layer('Objects').objects.find((o) => o.name === 'to-willowbrook');
    expect(line(4)).toBeGreaterThan(exit.y);
    expect(line(4)).toBeLessThan(exit.y + exit.height);
  });
  it('stands the waystone on a rock that already blocks the way', () => {
    expect(layer('Obstacles').data[WAYSTONE.y * map.width + WAYSTONE.x]).toBe(6);
  });
});

describe('Whispering Woods encounters', () => {
  const spawned = (id) =>
    map.layers
      .flatMap((layer) => layer.objects ?? [])
      .filter(
        (o) =>
          o.type === 'enemy' && o.properties.some((p) => p.name === 'enemyId' && p.value === id),
      ).length;

  it('carries more of each quarry than the contracts ask for', () => {
    // Defeated enemies stay down until the area is loaded again, so a map holding exactly
    // the number a contract wants leaves no room to miss one.
    for (const [quest, enemyId] of [
      ['slime-bounty', 'slime'],
      ['missing-herbalist', 'wolf'],
    ]) {
      const objective = QUESTS[quest].objectives.find(
        (o) => o.type === 'kill' && o.enemyId === enemyId,
      );
      expect(spawned(enemyId), enemyId).toBeGreaterThan(objective.count);
    }
  });
});
