import { readFileSync, readdirSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { MAP_IDS } from '../src/data/maps';
import { PLAYER } from '../src/data/player';
import { GRID, CLIPS, BODY, FOOTPRINT, regions, footing } from '../src/data/visuals';

const sprite = (name) => PNG.sync.read(readFileSync('public/assets/sprites/' + name + '.png'));

describe('Visual identity', () => {
  it('matches the native stage and tile pitch on every map', () => {
    expect([GRID.width, GRID.height, GRID.tile]).toEqual([480, 270, 16]);
    for (const id of [...MAP_IDS, 'glade-aftermath']) {
      const map = JSON.parse(readFileSync('public/assets/maps/' + id + '.tmj', 'utf8'));
      expect([map.tilewidth, map.tileheight], id).toEqual([GRID.tile, GRID.tile]);
      expect(regions[id].detail, id).toBeLessThanOrEqual(0.32);
      expect(regions[id].contact, id).toBeGreaterThan(0);
    }
  });
  it('leaves every boss arena a spawn point outside it', () => {
    for (const id of [...MAP_IDS, 'glade-aftermath']) {
      const map = JSON.parse(readFileSync('public/assets/maps/' + id + '.tmj', 'utf8'));
      const objects = map.layers.flatMap((layer) => layer.objects ?? []);
      const arena = objects.find((o) => o.name === 'boss-arena');
      if (!arena) continue;
      const outside = (o) =>
        o.x < arena.x ||
        o.y < arena.y ||
        o.x > arena.x + arena.width ||
        o.y > arena.y + arena.height;
      // A defeat puts the player on one of these, and landing inside drops them on the boss.
      expect(objects.filter((o) => o.type === 'spawn').some(outside), id).toBe(true);
    }
  });
  it('anchors the feet at the bottom edge of both collision boxes', () => {
    for (const role of ['player', 'npc']) {
      const { width, height, x, y } = BODY[role];
      expect(width / 2 + x).toBe(GRID.person / 2);
      expect(height + y).toBe(GRID.feet);
    }
    expect(footing(92.4, 18.7, 14)).toEqual({ x: 92, y: 18, width: 20 });
  });
  it('keeps both classes grounded through every pose', () => {
    const size = GRID.person;
    for (const hero of ['hunter', 'arcanist'])
      for (const [name, { columns }] of Object.entries(CLIPS)) {
        const sheet = sprite('player-' + hero + (name === 'walk' ? '' : '-' + name));
        expect([sheet.width, sheet.height]).toEqual([columns * size, 4 * size]);
        for (let y = 0; y < sheet.height; y += size)
          for (let x = 0; x < sheet.width; x += size) {
            let bottom = -1;
            for (let j = 0; j < size; j++)
              for (let i = 0; i < size; i++) {
                if (sheet.data[4 * ((y + j) * sheet.width + x + i) + 3] > 10) bottom = j;
              }
            expect(bottom, hero + ' ' + name + ' ' + x + ',' + y).toBe(GRID.feet - 1);
          }
      }
  });
  it('keeps idle and running villagers in the same frame size', () => {
    for (const file of readdirSync('public/assets/sprites').filter(
      (f) => f.startsWith('npc-') && f.endsWith('.png'),
    )) {
      const { width, height } = sprite(file.slice(0, -4));
      const clip = file.endsWith('-run.png') ? CLIPS.run : CLIPS.walk;
      expect([width, height], file).toEqual([GRID.person * clip.columns, GRID.person * 4]);
    }
  });
  it('keeps a complete attack inside the recovery window', () => {
    expect((CLIPS.attack.columns * 1000) / CLIPS.attack.fps).toBeLessThanOrEqual(
      PLAYER.attackRecoveryMs,
    );
    expect(CLIPS.run.fps).toBeGreaterThan(CLIPS.walk.fps);
  });
  it('keeps building fronts, trees and chest frames at their authored scale', () => {
    for (const n of [8, 9, 12]) {
      const img = sprite('house-' + n);
      expect([img.width, img.height]).toEqual([
        n * GRID.tile,
        FOOTPRINT.houseRows * GRID.tile + 10,
      ]);
    }
    for (const name of ['oak-1', 'oak-2']) {
      const img = sprite(name);
      expect([img.width, img.height]).toEqual([
        FOOTPRINT.treeCols * GRID.tile + 12,
        FOOTPRINT.treeRows * GRID.tile + 14,
      ]);
    }
    const img = sprite('chest');
    expect([img.width / 2, img.height]).toEqual([GRID.chest, GRID.chest]);
    expect(BODY.chest.y + BODY.chest.height).toBe(GRID.chest);
  });
});
