import type { ItemId } from '../data/items';

export interface LootTable {
  /** Inclusive range of gold dropped. */
  gold: [min: number, max: number];
  /** Each entry is rolled independently. */
  items?: { id: ItemId; chance: number }[];
  /** Chance (0..1) of dropping a health potion. */
  potionChance?: number;
}

export interface Loot {
  gold: number;
  items: ItemId[];
  potions: number;
}

/** Rolls a loot table. Pass a seeded `random` in tests for repeatable results. */
export function rollLoot(table: LootTable, random: () => number = Math.random): Loot {
  const [min, max] = table.gold;
  const gold = min + Math.floor(random() * (max - min + 1));
  const items = (table.items ?? []).filter((entry) => random() < entry.chance).map((e) => e.id);
  const potions = table.potionChance && random() < table.potionChance ? 1 : 0;
  return { gold, items, potions };
}
