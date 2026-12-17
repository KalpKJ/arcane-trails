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
  it('keeps both herb beds, the fountain, the well and the shack solid', () => {
    const props = objects.filter((o) => o.type === 'landmark');
    expect(props.map((o) => o.name).sort()).toEqual(['herbs', 'herbs', 'shack', 'spring', 'well']);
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
