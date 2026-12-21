import { describe, expect, it } from 'vitest';
import { CLASSES } from '../data/classes';
import { ITEMS, isEquipment } from '../data/items';
import { Inventory } from '../systems/Inventory';
import { computeStats } from '../systems/stats';
import { bagStacks, moveCursor, PAGE_SIZE, SLOT_COUNT, tryOn } from './loadout';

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
  it('keeps the cursor on real items when the bag is empty or the final row is short', () => {
    for (const count of [0, 1, PAGE_SIZE, PAGE_SIZE + 1, 27]) {
      const total = SLOT_COUNT + count;
      let index = 0;
      for (let i = 0; i < total; i++) {
        expect(index).toBe(i);
        for (const dir of [1, -1]) {
          const vertical = moveCursor(index, count, 0, dir);
          expect(vertical).toBeGreaterThanOrEqual(0);
          expect(vertical).toBeLessThan(total);
        }
        index = moveCursor(index, count, 1, 0);
      }
      expect(index).toBe(0);
      expect(moveCursor(index, count, -1, 0)).toBe(total - 1);
    }
  });
});
