import { describe, expect, it } from 'vitest';
import { CLASSES } from '../data/classes';
import { ITEMS, EQUIP_SLOTS, isEquipment, type ItemId } from '../data/items';
import { Inventory } from '../systems/Inventory';
import { computeStats } from '../systems/stats';
import { bagStacks, moveCursor, PAGE_SIZE, SECTIONS, groupBag, SLOT_COUNT, tryOn } from './loadout';

describe('inventory preview', () => {
  it.each(['hunter', 'arcanist'] as const)(
    'matches actual equip results for every %s item',
    (hero) => {
      const character = CLASSES[hero];
      for (const id of Object.keys(ITEMS) as (keyof typeof ITEMS)[]) {
        const inv = new Inventory(character);
        inv.add(id);
        const before = inv.toJSON();
        const preview = tryOn(inv, id);
        expect(inv.toJSON()).toEqual(before);
        const item = ITEMS[id];
        if (!isEquipment(item) || !inv.canEquip(id).ok || inv.equippedIn(item.slot)?.id === id) {
          expect(preview, id).toBeNull();
          continue;
        }
        expect(preview?.filter((piece) => piece.slot === item.slot)).toEqual([item]);
        expect(inv.equip(id).ok).toBe(true);
        expect(computeStats(character, 4, preview!)).toEqual(
          computeStats(character, 4, inv.equippedItems()),
        );
      }
    },
  );
  it('groups repeated items without consuming any copies', () => {
    const inv = new Inventory(CLASSES.hunter);
    inv.add('wolf-fang');
    inv.add('copper-ring');
    inv.add('wolf-fang');
    inv.add('copper-ring');
    expect(bagStacks(inv.items)).toEqual([
      { id: 'wolf-fang', count: 2 },
      { id: 'copper-ring', count: 2 },
    ]);
    inv.equip('copper-ring');
    expect(bagStacks(inv.items)[1].count).toBe(1);
  });
  it('makes every item reachable in exactly one section, with no grid overflow', () => {
    const all = Object.keys(ITEMS) as ItemId[];
    const groups = groupBag(all);
    const found = SECTIONS.flatMap((section) => {
      const group = groups.get(section) ?? [];
      expect(group.length, section).toBeLessThanOrEqual(PAGE_SIZE);
      expect(group.length, section).toBeGreaterThan(0);
      return group.map((entry) => entry.id);
    });
    expect(found.sort()).toEqual(all.sort());
  });
  it('moves between the two equipment columns and back from a short bag row', () => {
    expect(moveCursor(0, 0, 1, 0, 'weapon')).toBe(4);
    expect(moveCursor(0, 0, 0, -1, 'weapon')).toBe(3);
    expect(moveCursor(4, 2, 1, 0, 'head')).toBe(SLOT_COUNT);
    expect(moveCursor(SLOT_COUNT, 2, 0, 1, 'head')).toBe(4);
    for (let count = 0; count <= PAGE_SIZE; count++) {
      for (let i = 0; i < SLOT_COUNT + count; i++)
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ]) {
          const next = moveCursor(i, count, dx, dy, 'head');
          expect(next).toBeGreaterThanOrEqual(0);
          expect(next).toBeLessThan(count + SLOT_COUNT);
        }
    }
  });
  it('equips all eight slots independently, including a ring and a charm together', () => {
    const inv = new Inventory(CLASSES.hunter);
    for (const id of [
      'iron-helm',
      'leather-armour',
      'windstep-boots',
      'ranger-pants',
      'iron-gauntlets',
      'copper-ring',
      'swift-charm',
      'longbow',
    ] as const) {
      inv.add(id);
      expect(inv.equip(id).ok).toBe(true);
    }
    expect(inv.equippedItems().map((item) => item.slot)).toEqual(EQUIP_SLOTS);
    expect(Inventory.restore(CLASSES.hunter, inv.toJSON()).toJSON()).toEqual(inv.toJSON());
    const stats = computeStats(CLASSES.hunter, 1, inv.equippedItems());
    expect(stats.attack).toBe(3);
    expect(stats.defense).toBe(3);
    expect(stats.maxHp).toBe(CLASSES.hunter.maxHp + 13);
  });
});
