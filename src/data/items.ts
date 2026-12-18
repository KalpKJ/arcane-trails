import type { WeaponType } from './classes';

export type EquipSlot = 'weapon' | 'armour' | 'accessory';

export const EQUIP_SLOTS: readonly EquipSlot[] = ['weapon', 'armour', 'accessory'];

/** Bonuses an item adds on top of the character's base stats. */
export interface StatBonus {
  /** Added to the power of every attack. */
  attack?: number;
  /** Each point removes half a point of incoming damage. */
  defense?: number;
  maxHp?: number;
  maxResource?: number;
  /** Added to the class crit chance (0.05 = +5%). */
  critChance?: number;
  /** Movement speed multiplier bonus (0.08 = +8%). */
  moveSpeed?: number;
}

export interface ItemDef {
  id: string;
  name: string;
  slot: EquipSlot;
  /** Only for weapons: which class can use it. */
  weaponType?: WeaponType;
  description: string;
  bonus: StatBonus;
  /** Icon colour until real item art exists. */
  tint: number;
}

const defineItems = <T extends Record<string, Omit<ItemDef, 'id'>>>(items: T) =>
  Object.fromEntries(Object.entries(items).map(([id, item]) => [id, { ...item, id }])) as {
    [K in keyof T]: ItemDef;
  };

/**
 * Every item in the game, keyed by id. Ids are stored in save files later,
 * so don't rename an id once it has shipped.
 */
export const ITEMS = defineItems({
  'apprentice-staff': {
    name: 'Apprentice Staff',
    slot: 'weapon',
    weaponType: 'staff',
    description: 'A plain staff given to every new Arcanist.',
    bonus: {},
    tint: 0xa0785a,
  },
  'oak-staff': {
    name: 'Oak Staff',
    slot: 'weapon',
    weaponType: 'staff',
    description: 'Sturdy and well balanced.',
    bonus: { attack: 2 },
    tint: 0x7a5230,
  },
  'crystal-staff': {
    name: 'Crystal Staff',
    slot: 'weapon',
    weaponType: 'staff',
    description: 'Hums quietly. Spells come easier.',
    bonus: { attack: 3, maxResource: 8 },
    tint: 0x8fd4ff,
  },
  'elder-staff': {
    name: 'Elder Staff',
    slot: 'weapon',
    weaponType: 'staff',
    description: "Elin's own staff, carved from whisperroot.",
    bonus: { attack: 5, maxResource: 10 },
    tint: 0x9fe8a0,
  },
  'short-bow': {
    name: 'Short Bow',
    slot: 'weapon',
    weaponType: 'bow',
    description: 'A light bow for a new Hunter.',
    bonus: {},
    tint: 0xa0785a,
  },
  longbow: {
    name: 'Longbow',
    slot: 'weapon',
    weaponType: 'bow',
    description: 'Hits harder at the cost of nothing at all.',
    bonus: { attack: 2 },
    tint: 0x6b4a2f,
  },
  'ashwood-bow': {
    name: 'Ashwood Bow',
    slot: 'weapon',
    weaponType: 'bow',
    description: 'Pale wood, deadly accurate.',
    bonus: { attack: 2, critChance: 0.08 },
    tint: 0xe6dcc0,
  },
  'heartwood-bow': {
    name: 'Heartwood Bow',
    slot: 'weapon',
    weaponType: 'bow',
    description: 'Strung with moonleaf fibre. It never seems to miss.',
    bonus: { attack: 4, critChance: 0.1 },
    tint: 0xd8a060,
  },
  'travellers-tunic': {
    name: "Traveller's Tunic",
    slot: 'armour',
    description: 'Comfortable, if not very protective.',
    bonus: {},
    tint: 0x3d6fb6,
  },
  'leather-armour': {
    name: 'Leather Armour',
    slot: 'armour',
    description: 'Takes the edge off a wolf bite.',
    bonus: { defense: 2, maxHp: 4 },
    tint: 0x8a5a2b,
  },
  'forest-cloak': {
    name: 'Forest Cloak',
    slot: 'armour',
    description: 'Light and quiet.',
    bonus: { defense: 1, moveSpeed: 0.06 },
    tint: 0x3c7a3e,
  },
  'ashen-mantle': {
    name: 'Ashen Mantle',
    slot: 'armour',
    description: 'Grey wool that never quite warms up.',
    bonus: { defense: 4, maxHp: 8, moveSpeed: 0.04 },
    tint: 0xc2bcce,
  },
  'copper-ring': {
    name: 'Copper Ring',
    slot: 'accessory',
    description: 'A little sturdier.',
    bonus: { maxHp: 6 },
    tint: 0xd08a4a,
  },
  'ember-ring': {
    name: 'Ring of Embers',
    slot: 'accessory',
    description: 'Warm to the touch.',
    bonus: { attack: 1, critChance: 0.03 },
    tint: 0xff7a2a,
  },
  'swift-charm': {
    name: 'Swift Charm',
    slot: 'accessory',
    description: 'Your feet feel lighter.',
    bonus: { moveSpeed: 0.1 },
    tint: 0xf0d264,
  },
});

export type ItemId = keyof typeof ITEMS;

export function isItemId(value: unknown): value is ItemId {
  return typeof value === 'string' && value in ITEMS;
}

export function getItem(id: ItemId): ItemDef {
  return ITEMS[id];
}

/** Human-readable bonus lines, e.g. ["+2 attack", "+5% crit"]. */
export function describeBonus(bonus: StatBonus): string[] {
  const lines: string[] = [];
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  if (bonus.attack) lines.push(`+${bonus.attack} attack`);
  if (bonus.defense) lines.push(`+${bonus.defense} defence`);
  if (bonus.maxHp) lines.push(`+${bonus.maxHp} max HP`);
  if (bonus.maxResource) lines.push(`+${bonus.maxResource} max mana/focus`);
  if (bonus.critChance) lines.push(`+${pct(bonus.critChance)} crit`);
  if (bonus.moveSpeed) lines.push(`+${pct(bonus.moveSpeed)} speed`);
  return lines;
}
