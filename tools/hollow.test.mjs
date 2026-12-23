import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { floor, hollowMap } from './hollow/floor.mjs';

const map = hollowMap();
const objects = map.layers.flatMap((layer) => layer.objects ?? []);
const named = (name) => objects.find((o) => o.name === name);
const inside = (o, zone) =>
  o.x >= zone.x && o.x < zone.x + zone.width && o.y >= zone.y && o.y < zone.y + zone.height;

describe('Whisperroot Hollow', () => {
  const arena = named('boss-arena');

  it('keeps Elin out of the fight', () => {
    expect(inside(named('Elin'), arena)).toBe(false);
    expect(inside(named('mire-heart'), arena)).toBe(true);
    // Well clear of where it sleeps, not tucked in behind it.
    expect(named('mire-heart').y - named('Elin').y).toBeGreaterThan(96);
  });

  it('seals the arena behind a ward the player is clear of when the fight starts', () => {
    expect(named('hollow-barrier').y).toBeGreaterThanOrEqual(arena.y + arena.height + 16);
  });

  it('leaves the arena dark until the fight', () => {
    const kindling = objects.filter(
      (o) => o.type === 'light' && o.properties.some((p) => p.name === 'kindle'),
    );
    expect(kindling.length).toBeGreaterThan(0);
    const burning = objects.filter(
      (o) => o.type === 'light' && !kindling.includes(o) && inside(o, arena),
    );
    expect(burning).toEqual([]);
  });

  it('ships the painting of the map as it stands', () => {
    const shipped = PNG.sync.read(readFileSync('public/assets/hollow/ground.png'));
    expect(shipped.data.equals(floor(map).png.data)).toBe(true);
  });
});
