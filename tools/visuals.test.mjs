import { readFileSync, readdirSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { MAP_IDS } from '../src/data/maps';
import { PLAYER } from '../src/data/player';
import {
  GRID,
  CLIPS,
  BODY,
  FOOTPRINT,
  regions,
  footing,
  obscuresSpeaker,
  HERO_CELL,
} from '../src/data/visuals';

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
  it('lets the player walk from every arrival to every exit', () => {
    for (const id of [...MAP_IDS, 'glade-aftermath']) {
      const map = JSON.parse(readFileSync('public/assets/maps/' + id + '.tmj', 'utf8'));
      const objects = map.layers.flatMap((layer) => layer.objects ?? []);
      const solid = new Set(
        map.tilesets
          .flatMap((set) =>
            (set.tiles ?? []).map((tile) => ({ ...tile, gid: set.firstgid + tile.id })),
          )
          .filter((tile) => tile.properties?.some((p) => p.name === 'collides' && p.value))
          .map((tile) => tile.gid),
      );
      const layers = map.layers.filter((layer) => layer.data);
      const open = (x, y) =>
        x >= 0 &&
        y >= 0 &&
        x < map.width &&
        y < map.height &&
        layers.every((layer) => !solid.has(layer.data[y * map.width + x]));
      for (const spawn of objects.filter((o) => o.type === 'spawn')) {
        const seen = new Set();
        const stack = [[Math.floor(spawn.x / 16), Math.floor(spawn.y / 16)]];
        while (stack.length) {
          const [x, y] = stack.pop();
          if (seen.has(x + ',' + y) || !open(x, y)) continue;
          seen.add(x + ',' + y);
          stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
        }
        for (const exit of objects.filter((o) => o.type === 'exit')) {
          const reached = [...seen].some((key) => {
            const [x, y] = key.split(',').map((n) => n * 16);
            return (
              x < exit.x + exit.width &&
              x + 16 > exit.x &&
              y < exit.y + exit.height &&
              y + 16 > exit.y
            );
          });
          expect(reached, `${id}: ${spawn.name} to ${exit.name}`).toBe(true);
        }
      }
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
  const HERO_SHEETS = [
    ['', CLIPS.walk.columns, GRID.person],
    ['-walk', CLIPS.heroWalk.columns, HERO_CELL.size],
    ['-run', CLIPS.run.columns, HERO_CELL.size],
    ['-attack', CLIPS.attack.columns, HERO_CELL.size],
  ];
  it('keeps both classes grounded through every pose', () => {
    // Trimmed back to a 48px frame, the larger cells have to put the boots on the same row.
    expect(HERO_CELL.left * 2 + GRID.person).toBe(HERO_CELL.size);
    expect(HERO_CELL.top + GRID.person).toBe(HERO_CELL.size);
    for (const hero of ['hunter', 'arcanist'])
      for (const [name, columns, size] of HERO_SHEETS) {
        const sheet = sprite('player-' + hero + name);
        expect([sheet.width, sheet.height]).toEqual([columns * size, 4 * size]);
        for (let y = 0; y < sheet.height; y += size)
          for (let x = 0; x < sheet.width; x += size) {
            let bottom = -1;
            for (let j = 0; j < size; j++)
              for (let i = 0; i < size; i++) {
                if (sheet.data[4 * ((y + j) * sheet.width + x + i) + 3] > 10) bottom = j;
              }
            const feet = GRID.feet - 1 + (size === HERO_CELL.size ? HERO_CELL.top : 0);
            expect(bottom, hero + ' ' + name + ' ' + x + ',' + y).toBe(feet);
          }
      }
  });
  it('leaves the classes a clear row to breathe into', () => {
    for (const hero of ['hunter', 'arcanist']) {
      const sheet = sprite('player-' + hero);
      for (let row = 0; row < 4; row++)
        for (let x = 0; x < GRID.person; x++)
          expect(sheet.data[4 * (row * GRID.person * sheet.width + x) + 3], hero + ' ' + row).toBe(
            0,
          );
    }
  });
  it('turns the classes round without changing what they look like', () => {
    for (const hero of ['hunter', 'arcanist'])
      for (const [name, columns, size] of HERO_SHEETS) {
        const sheet = sprite('player-' + hero + name);
        const at = (x, y) => sheet.data.readUInt32BE(4 * (y * sheet.width + x));
        let same = true;
        for (let c = 0; c < columns; c++)
          for (let y = 0; y < size; y++)
            for (let x = 0; x < size; x++)
              same &&= at(c * size + x, size + y) === at(c * size + size - 1 - x, size * 2 + y);
        expect(same, hero + name + ' left and right').toBe(true);
      }
  });
  it('draws every grown villager at the height of the heroes', () => {
    for (const name of ['guildmaster', 'assistant', 'merchant', 'villager', 'herbalist', 'bram']) {
      const sheet = sprite('npc-' + name);
      let top = GRID.person;
      for (let y = GRID.person - 1; y >= 0; y--)
        for (let x = 0; x < GRID.person; x++)
          if (sheet.data[4 * (y * sheet.width + x) + 3] > 10) top = y;
      expect(GRID.feet - top, name).toBeGreaterThanOrEqual(39);
    }
  });
  it('stands the hero in his pyjamas as tall as the class he dresses into', () => {
    const extent = (sheet, x0, width, height) => {
      const rows = [];
      for (let y = 0; y < height; y++)
        for (let x = x0; x < x0 + width; x++)
          if (sheet.data[4 * (y * sheet.width + x) + 3] > 10) rows.push(y);
      return [Math.min(...rows), Math.max(...rows)];
    };
    const [top, feet] = extent(sprite('morning'), 0, GRID.person, GRID.person);
    expect(feet).toBe(GRID.feet - 1);
    const hunter = extent(sprite('player-hunter'), 0, GRID.person, GRID.person);
    expect(Math.abs(top - hunter[0])).toBeLessThanOrEqual(2);
    // The last wake frame is swapped for the walking sprite, so the two must be one size.
    const waking = sprite('waking');
    const [from, to] = extent(waking, waking.width - 64, 64, 80);
    expect(to - from).toBe(feet - top);
  });
  it('only dims a player standing close in front of the speaker', () => {
    expect(obscuresSpeaker(0, 21)).toBe(true); // Nell, from below
    expect(obscuresSpeaker(-7, 14)).toBe(true);
    expect(obscuresSpeaker(0, -16)).toBe(false);
    expect(obscuresSpeaker(19, 2)).toBe(false);
    expect(obscuresSpeaker(0, 40)).toBe(false); // across a counter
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
