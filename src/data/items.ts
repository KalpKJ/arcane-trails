import type { ClassId, WeaponType } from './classes';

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

/**
 * What an item is for. Equipment is worn; a material is loot that proves what you killed
 * and will be spent later; a key item is story, and is never sold or thrown away.
 */
export type ItemKind = 'equipment' | 'material' | 'key';

interface ItemBase {
  id: string;
  name: string;
  description: string;
  /**
   * Texture key of the item's own 32px artwork. The version lying on the ground is the
   * same key with `-small`. Left out, the item falls back to the generated slot icon
   * tinted with `tint`, which is what the items drawn before this art existed still use.
   */
  icon?: string;
  /** Icon colour for items with no artwork of their own. */
  tint: number;
}

export interface EquipmentDef extends ItemBase {
  kind: 'equipment';
  slot: EquipSlot;
  /** Only for weapons: which class can use it. */
  weaponType?: WeaponType;
  /** Locks the item to one class. Chest pairs use this: same value, different kit. */
  forClass?: ClassId;
  bonus: StatBonus;
}

/** Loot and story items. They sit in the bag and are never worn. */
export interface StashDef extends ItemBase {
  kind: 'material' | 'key';
}

export type ItemDef = EquipmentDef | StashDef;

export function isEquipment(item: ItemDef): item is EquipmentDef {
  return item.kind === 'equipment';
}

/**
 * An item as written below, before its id is filled in. Distributed over the union by hand:
 * a plain Omit<ItemDef, 'id'> collapses to the keys the two shapes share, which would throw
 * away `slot` and `bonus` and accept a material with a weapon's stats on it.
 */
type Defined<T> = T extends ItemDef ? Omit<T, 'id'> : never;

const defineItems = <T extends Record<string, Defined<ItemDef>>>(items: T) =>
  Object.fromEntries(Object.entries(items).map(([id, item]) => [id, { ...item, id }])) as {
    [K in keyof T]: T[K] extends { kind: 'equipment' } ? EquipmentDef : StashDef;
  };

/**
 * Every item in the game, keyed by id. Ids are stored in save files later,
 * so don't rename an id once it has shipped.
 */
export const ITEMS = defineItems({
  'apprentice-staff': {
    kind: 'equipment',
    name: 'Apprentice Staff',
    slot: 'weapon',
    weaponType: 'staff',
    description: 'A plain staff given to every new Arcanist.',
    icon: 'item-apprentice-staff',
    bonus: {},
    tint: 0xa0785a,
  },
  'oak-staff': {
    kind: 'equipment',
    name: 'Oak Staff',
    slot: 'weapon',
    weaponType: 'staff',
    description: 'Sturdy and well balanced.',
    icon: 'item-oak-staff',
    bonus: { attack: 2 },
    tint: 0x7a5230,
  },
  'crystal-staff': {
    kind: 'equipment',
    name: 'Crystal Staff',
    slot: 'weapon',
    weaponType: 'staff',
    description: 'Hums quietly. Spells come easier.',
    icon: 'item-crystal-staff',
    bonus: { attack: 3, maxResource: 8 },
    tint: 0x8fd4ff,
  },
  'elder-staff': {
    kind: 'equipment',
    name: 'Elder Staff',
    slot: 'weapon',
    weaponType: 'staff',
    description: "Elin's own staff, carved from whisperroot.",
    icon: 'item-elder-staff',
    bonus: { attack: 5, maxResource: 10 },
    tint: 0x9fe8a0,
  },
  'short-bow': {
    kind: 'equipment',
    name: 'Short Bow',
    slot: 'weapon',
    weaponType: 'bow',
    description: 'A light bow for a new Hunter.',
    icon: 'item-short-bow',
    bonus: {},
    tint: 0xa0785a,
  },
  longbow: {
    kind: 'equipment',
    name: 'Longbow',
    slot: 'weapon',
    weaponType: 'bow',
    description: 'Hits harder at the cost of nothing at all.',
    icon: 'item-longbow',
    bonus: { attack: 2 },
    tint: 0x6b4a2f,
  },
  'ashwood-bow': {
    kind: 'equipment',
    name: 'Ashwood Bow',
    slot: 'weapon',
    weaponType: 'bow',
    description: 'Pale wood, deadly accurate.',
    icon: 'item-ashwood-bow',
    bonus: { attack: 2, critChance: 0.08 },
    tint: 0xe6dcc0,
  },
  'heartwood-bow': {
    kind: 'equipment',
    name: 'Heartwood Bow',
    slot: 'weapon',
    weaponType: 'bow',
    description: 'Strung with moonleaf fibre. It never seems to miss.',
    icon: 'item-heartwood-bow',
    bonus: { attack: 4, critChance: 0.1 },
    tint: 0xd8a060,
  },
  'travellers-tunic': {
    kind: 'equipment',
    name: "Traveller's Tunic",
    slot: 'armour',
    description: 'Comfortable, if not very protective.',
    icon: 'item-travellers-tunic',
    bonus: {},
    tint: 0x3d6fb6,
  },
  'leather-armour': {
    kind: 'equipment',
    name: 'Leather Armour',
    slot: 'armour',
    description: 'Takes the edge off a wolf bite.',
    icon: 'item-leather-armour',
    bonus: { defense: 2, maxHp: 4 },
    tint: 0x8a5a2b,
  },
  'forest-cloak': {
    kind: 'equipment',
    name: 'Forest Cloak',
    slot: 'armour',
    description: 'Light and quiet.',
    icon: 'item-forest-cloak',
    bonus: { defense: 1, moveSpeed: 0.06 },
    tint: 0x3c7a3e,
  },
  'ashen-mantle': {
    kind: 'equipment',
    name: 'Ashen Mantle',
    slot: 'armour',
    description: 'Grey wool that never quite warms up.',
    icon: 'item-ashen-mantle',
    bonus: { defense: 4, maxHp: 8, moveSpeed: 0.04 },
    tint: 0xc2bcce,
  },
  'copper-ring': {
    kind: 'equipment',
    name: 'Copper Ring',
    slot: 'accessory',
    description: 'A little sturdier.',
    icon: 'item-copper-ring',
    bonus: { maxHp: 6 },
    tint: 0xd08a4a,
  },
  'ember-ring': {
    kind: 'equipment',
    name: 'Ring of Embers',
    slot: 'accessory',
    description: 'Warm to the touch.',
    icon: 'item-ember-ring',
    bonus: { attack: 1, critChance: 0.03 },
    tint: 0xff7a2a,
  },
  'swift-charm': {
    kind: 'equipment',
    name: 'Swift Charm',
    slot: 'accessory',
    description: 'Your feet feel lighter.',
    icon: 'item-swift-charm',
    bonus: { moveSpeed: 0.1 },
    tint: 0xf0d264,
  },

  // --- Chest kit: one pair per tier, identical value, locked to the class it suits ------------
  'barbed-arrowheads': {
    kind: 'equipment',
    slot: 'accessory',
    forClass: 'hunter',
    name: 'Barbed Arrowheads',
    description: 'They do not come out the way they went in.',
    icon: 'item-barbed-arrowheads',
    bonus: { attack: 2 },
    tint: 0x9a9088,
  },
  'ember-sigil': {
    kind: 'equipment',
    slot: 'accessory',
    forClass: 'arcanist',
    name: 'Ember Sigil',
    description: 'Warm through the glove, and getting warmer.',
    icon: 'item-ember-sigil',
    bonus: { attack: 2 },
    tint: 0xff7a2a,
  },
  'sinew-string': {
    kind: 'equipment',
    slot: 'accessory',
    forClass: 'hunter',
    name: 'Taut Sinew String',
    description: 'Strung so tight it hums in the cold.',
    icon: 'item-sinew-string',
    bonus: { critChance: 0.05 },
    tint: 0xf4edcf,
  },
  'channelling-rune': {
    kind: 'equipment',
    slot: 'accessory',
    forClass: 'arcanist',
    name: 'Channelling Rune',
    description: 'The groove fills with light a moment before the spell does.',
    icon: 'item-channelling-rune',
    bonus: { critChance: 0.05 },
    tint: 0x9fe8ff,
  },
  'root-fletching': {
    kind: 'equipment',
    slot: 'accessory',
    forClass: 'hunter',
    name: 'Whisperroot Fletching',
    description: 'Cut from a root that was still lit. It steers itself a little.',
    icon: 'item-root-fletching',
    bonus: { attack: 1, maxResource: 6 },
    tint: 0x55903e,
  },
  'whisper-lens': {
    kind: 'equipment',
    slot: 'accessory',
    forClass: 'arcanist',
    name: 'Whisperroot Lens',
    description: 'Hold it up and the dark looks thinner than it is.',
    icon: 'item-whisper-lens',
    bonus: { attack: 1, maxResource: 6 },
    tint: 0x6ebec9,
  },

  // --- What the mobs drop. The same for both classes: proof, not kit --------------------------
  'wolf-fang': {
    kind: 'material',
    name: 'Wolf Fang',
    description: 'The guild pays by the tooth, when it pays at all.',
    icon: 'item-wolf-fang',
    tint: 0xf4edcf,
  },
  'slime-core': {
    kind: 'material',
    name: 'Slime Core',
    description: 'Still faintly warm. Fern says they are good for the garden.',
    icon: 'item-slime-core',
    tint: 0x55903e,
  },
  'ash-claw': {
    kind: 'material',
    name: 'Ash-Caked Claw',
    description: 'Grey all the way through, not just on the outside.',
    icon: 'item-ash-claw',
    tint: 0xc2bcce,
  },
  'lumen-shard': {
    kind: 'material',
    name: 'Lumen Shard',
    description: 'A piece of a crystal that went out. It still catches the light.',
    icon: 'item-lumen-shard',
    tint: 0xe8c46a,
  },

  // --- Story. Kept, not spent -----------------------------------------------------------------
  'root-shard': {
    kind: 'key',
    name: 'Severed Root',
    description: 'Cut clean, with an axe, by someone who knew where to cut.',
    icon: 'item-root-shard',
    tint: 0xc15cff,
  },
  'grey-thread': {
    kind: 'key',
    name: 'Grey Thread',
    description: 'Caught on the stump. Good wool, and nobody in Willowbrook wears grey.',
    icon: 'item-grey-thread',
    tint: 0x9a9088,
  },
});

export type ItemId = keyof typeof ITEMS;

export function isItemId(value: unknown): value is ItemId {
  return typeof value === 'string' && value in ITEMS;
}

/**
 * Chest kit comes in pairs of equal value: the Hunter's arrow work and the Arcanist's
 * focus work. A chest in a map names one of them and both classes find it; which half
 * is in there depends on who opened it, so neither class carries dead weight.
 */
const CLASS_KIT: Record<ClassId, ItemId>[] = [
  { hunter: 'barbed-arrowheads', arcanist: 'ember-sigil' },
  { hunter: 'sinew-string', arcanist: 'channelling-rune' },
  { hunter: 'root-fletching', arcanist: 'whisper-lens' },
];

/** The half of a kit pair that `classId` can use. Anything else is returned unchanged. */
export function kitFor(id: ItemId, classId: ClassId): ItemId {
  const pair = CLASS_KIT.find((entry) => entry.hunter === id || entry.arcanist === id);
  return pair ? pair[classId] : id;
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
