import { describe, expect, it } from 'vitest';
import { ARCANIST, HUNTER } from '../data/classes';
import { ITEMS } from '../data/items';
import { Inventory } from './Inventory';
import { rollLoot } from './loot';
import { computeStats } from './stats';

describe('Inventory', () => {
  it('starts with the class starting gear equipped', () => {
    const inv = new Inventory(HUNTER);
    expect(inv.equippedIn('weapon')?.id).toBe('short-bow');
    expect(inv.items).toEqual([]);
  });

  it('swaps the previous item back into the bag when equipping', () => {
    const inv = new Inventory(HUNTER);
    inv.add('longbow');
    expect(inv.equip('longbow')).toEqual({ ok: true });
    expect(inv.equippedIn('weapon')?.id).toBe('longbow');
    expect(inv.items).toEqual(['short-bow']);
  });

  it('refuses weapons for another class and keeps them in the bag', () => {
    const inv = new Inventory(ARCANIST);
    inv.add('longbow');
    const result = inv.equip('longbow');
    expect(result.ok).toBe(false);
    expect(inv.items).toContain('longbow');
  });

  it('refuses items that are not in the bag', () => {
    const inv = new Inventory(HUNTER);
    expect(inv.equip('swift-charm').ok).toBe(false);
  });

  it('drops a quarter of carried gold on death, rounded down', () => {
    const inv = new Inventory(HUNTER);
    inv.addGold(41);
    expect(inv.dropGoldOnDeath()).toBe(10);
    expect(inv.gold).toBe(31);
  });
});

describe('computeStats', () => {
  it('returns class base stats at level 1 with no bonuses', () => {
    const stats = computeStats(ARCANIST, 1, []);
    expect(stats.maxHp).toBe(ARCANIST.maxHp);
    expect(stats.attack).toBe(0);
    expect(stats.moveSpeed).toBe(ARCANIST.moveSpeed);
  });

  it('adds level growth and equipment bonuses', () => {
    const stats = computeStats(HUNTER, 3, [ITEMS['ashwood-bow'], ITEMS['forest-cloak']]);
    expect(stats.maxHp).toBe(HUNTER.maxHp + 2 * HUNTER.growth.maxHp);
    expect(stats.attack).toBe(2 + 2);
    expect(stats.defense).toBe(1 + 1);
    expect(stats.critChance).toBeCloseTo(HUNTER.critChance + 0.08);
    expect(stats.moveSpeed).toBeCloseTo(HUNTER.moveSpeed * 1.06);
  });
});

describe('rollLoot', () => {
  it('rolls gold within range and items by chance', () => {
    const rolls = [0.99, 0.1, 0.9];
    const loot = rollLoot(
      {
        gold: [2, 5],
        items: [
          { id: 'longbow', chance: 0.2 },
          { id: 'copper-ring', chance: 0.2 },
        ],
      },
      () => rolls.shift() ?? 0,
    );
    expect(loot.gold).toBe(5);
    expect(loot.items).toEqual(['longbow']);
  });
});

describe('potions', () => {
  it('start at two, cap at the carry limit and can be used up', () => {
    const inv = new Inventory(HUNTER);
    expect(inv.potions).toBe(2);
    expect(inv.addPotions(20)).toBe(7);
    expect(inv.potions).toBe(9);
    for (let i = 0; i < 9; i++) expect(inv.usePotion()).toBe(true);
    expect(inv.usePotion()).toBe(false);
  });

  it('drop from loot tables by chance', () => {
    const rolls = [0, 0.05];
    const loot = rollLoot({ gold: [1, 1], potionChance: 0.1 }, () => rolls.shift() ?? 1);
    expect(loot.potions).toBe(1);
  });
});
