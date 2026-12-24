import { WARP_SPAWNS } from '../src/dev/checkpoints';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MAP_IDS } from '../src/data/maps';
import { BODY, GRID } from '../src/data/visuals';

const maps = new Map(
  [...MAP_IDS, 'glade-aftermath'].map((id) => [
    id,
    JSON.parse(readFileSync('public/assets/maps/' + id + '.tmj', 'utf8')),
  ]),
);
const objects = (map) => map.layers.flatMap((layer) => layer.objects ?? []);
const arrivals = (map) => objects(map).filter((o) => o.type === 'spawn');

for (const [name, map] of maps) {
  it(name + ' has clear player footprints and valid travel destinations', () => {
    const solid = new Set();
    for (const set of map.tilesets) {
      for (const tile of set.tiles ?? []) {
        if (tile.properties?.some((p) => p.name === 'collides' && p.value))
          solid.add(set.firstgid + tile.id);
      }
    }
    // Spawns place the sprite centre. The collision rectangle starts lower down.
    const box = BODY.player;
    for (const spawn of arrivals(map)) {
      const x0 = spawn.x - GRID.person / 2 + box.x;
      const y0 = spawn.y - GRID.person / 2 + box.y;
      const tag = name + '/' + spawn.name;
      expect(
        x0 >= 0 &&
          y0 >= 0 &&
          x0 + box.width <= map.width * GRID.tile &&
          y0 + box.height <= map.height * GRID.tile,
        tag,
      ).toBe(true);
      for (let y = Math.floor(y0 / GRID.tile); y * GRID.tile < y0 + box.height; y++) {
        for (let x = Math.floor(x0 / GRID.tile); x * GRID.tile < x0 + box.width; x++) {
          for (const layer of map.layers.filter((l) => l.data)) {
            expect(solid.has(layer.data[y * map.width + x]), tag + ' on ' + layer.name).toBe(false);
          }
        }
      }
    }
    for (const exit of objects(map).filter((o) => o.type === 'door' || o.type === 'exit')) {
      const props = Object.fromEntries(exit.properties.map((p) => [p.name, p.value]));
      const destinations =
        props.targetMap === 'ashen-glade' ? ['ashen-glade', 'glade-aftermath'] : [props.targetMap];
      for (const to of destinations) {
        const tag = name + '/' + exit.name + ' to ' + to;
        expect(maps.has(to), tag).toBe(true);
        expect(
          arrivals(maps.get(to)).map((s) => s.name),
          tag,
        ).toContain(props.targetSpawn ?? 'start');
      }
    }
  });
}

it('has somewhere to stand in every map the developer menu can warp to', () => {
  for (const id of MAP_IDS) {
    const spawns = JSON.parse(readFileSync('public/assets/maps/' + id + '.tmj', 'utf8'))
      .layers.flatMap((layer) => layer.objects ?? [])
      .filter((o) => o.type === 'spawn')
      .map((o) => o.name);
    expect(spawns, id).toContain(WARP_SPAWNS[id] ?? 'start');
  }
});
