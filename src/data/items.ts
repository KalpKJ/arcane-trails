import type { ClassId, WeaponType } from './classes';

// Ordered top to bottom in the two columns around the character.
export const EQUIP_SLOTS = [
  'weapon',
  'necklace',
  'gloves',
  'ring',
  'head',
  'armour',
  'pants',
  'boots',
] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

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
 * and will be spent later; a remedy is used up from the bag; a key item is story, and is
 * never sold or thrown away.
 */
export type ItemKind = 'equipment' | 'material' | 'remedy' | 'key';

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
  /** Worn: silt no longer drags at the feet. */
  sureFooted?: boolean;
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

/** What using a remedy does: something at once, something for a while, or both. */
export interface RemedyEffect {
  /** Share of max mana or focus given back at once. */
  restores?: number;
  /** Bonuses that last for `seconds`. */
  tonic?: { bonus: StatBonus; seconds: number };
}

/** Elin's work. Used from the bag, one at a time. */
export interface RemedyDef extends ItemBase {
  kind: 'remedy';
  effect: RemedyEffect;
}

export type ItemDef = EquipmentDef | StashDef | RemedyDef;

export function isEquipment(item: ItemDef): item is EquipmentDef {
  return item.kind === 'equipment';
}

export function isRemedy(item: ItemDef): item is RemedyDef {
  return item.kind === 'remedy';
}

/**
 * An item as written below, before its id is filled in. Distributed over the union by hand:
 * a plain Omit<ItemDef, 'id'> collapses to the keys the two shapes share, which would throw
 * away `slot` and `bonus` and accept a material with a weapon's stats on it.
 */
type Defined<T> = T extends ItemDef ? Omit<T, 'id'> : never;

const defineItems = <T extends Record<string, Defined<ItemDef>>>(items: T) =>
  Object.fromEntries(Object.entries(items).map(([id, item]) => [id, { ...item, id }])) as {
    [K in keyof T]: T[K] extends { kind: 'equipment' }
      ? EquipmentDef
      : T[K] extends { kind: 'remedy' }
        ? RemedyDef
        : StashDef;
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
  'trail-hood': {
    kind: 'equipment',
    name: 'Trail Hood',
    slot: 'head',
    description: 'A light hood in your guild colours.',
    icon: 'item-trail-hood',
    bonus: {},
    tint: 0x719887,
  },
  'iron-helm': {
    kind: 'equipment',
    name: 'Iron Helm',
    slot: 'head',
    description: 'A padded cap beneath hammered iron.',
    icon: 'item-iron-helm',
    bonus: { defense: 1 },
    tint: 0xaab3c7,
  },
  'linen-pants': {
    kind: 'equipment',
    name: 'Linen Pants',
    slot: 'pants',
    description: 'Plain linen with a drawstring waist.',
    icon: 'item-linen-pants',
    bonus: {},
    tint: 0x988072,
  },
  'ranger-pants': {
    kind: 'equipment',
    name: 'Ranger Pants',
    slot: 'pants',
    description: 'Leather patches protect the knees.',
    icon: 'item-ranger-pants',
    bonus: { maxHp: 3 },
    tint: 0x779466,
  },
  'walking-boots': {
    kind: 'equipment',
    name: 'Walking Boots',
    slot: 'boots',
    description: 'Worn soft after miles on the road.',
    icon: 'item-walking-boots',
    bonus: {},
    tint: 0x8e5132,
  },
  'windstep-boots': {
    kind: 'equipment',
    name: 'Windstep Boots',
    slot: 'boots',
    description: 'Light soles for quick footwork.',
    icon: 'item-windstep-boots',
    bonus: { moveSpeed: 0.04 },
    tint: 0x65a388,
  },
  'fen-waders': {
    kind: 'equipment',
    slot: 'boots',
    name: 'Lamplighter’s Waders',
    description: 'Waxed for the red road. Silt lets go of them.',
    icon: 'item-fen-waders',
    bonus: { defense: 1, moveSpeed: 0.08 },
    sureFooted: true,
    tint: 0x5a4632,
  },
  'hand-wraps': {
    kind: 'equipment',
    name: 'Hand Wraps',
    slot: 'gloves',
    description: 'Simple cloth wraps for a steady grip.',
    icon: 'item-hand-wraps',
    bonus: {},
    tint: 0xcdad7c,
  },
  'iron-gauntlets': {
    kind: 'equipment',
    name: 'Iron Gauntlets',
    slot: 'gloves',
    description: 'Fitted steel plates guard the knuckles.',
    icon: 'item-iron-gauntlets',
    bonus: { attack: 1 },
    tint: 0xa1aec3,
  },
  'copper-ring': {
    kind: 'equipment',
    name: 'Copper Ring',
    slot: 'ring',
    description: 'A little sturdier.',
    icon: 'item-copper-ring',
    bonus: { maxHp: 6 },
    tint: 0xd08a4a,
  },
  'ember-ring': {
    kind: 'equipment',
    name: 'Ring of Embers',
    slot: 'ring',
    description: 'Warm to the touch.',
    icon: 'item-ember-ring',
    bonus: { attack: 1, critChance: 0.03 },
    tint: 0xff7a2a,
  },
  'swift-charm': {
    kind: 'equipment',
    name: 'Swift Charm',
    slot: 'necklace',
    description: 'Your feet feel lighter.',
    icon: 'item-swift-charm',
    bonus: { moveSpeed: 0.1 },
    tint: 0xf0d264,
  },

  // --- Chest kit: one pair per tier, identical value, locked to the class it suits ------------
  'barbed-arrowheads': {
    kind: 'equipment',
    slot: 'necklace',
    forClass: 'hunter',
    name: 'Barbed Arrowheads',
    description: 'They do not come out the way they went in.',
    icon: 'item-barbed-arrowheads',
    bonus: { attack: 2 },
    tint: 0x9a9088,
  },
  'ember-sigil': {
    kind: 'equipment',
    slot: 'necklace',
    forClass: 'arcanist',
    name: 'Ember Sigil',
    description: 'Warm through the glove, and getting warmer.',
    icon: 'item-ember-sigil',
    bonus: { attack: 2 },
    tint: 0xff7a2a,
  },
  'sinew-string': {
    kind: 'equipment',
    slot: 'necklace',
    forClass: 'hunter',
    name: 'Taut Sinew String',
    description: 'Strung so tight it hums in the cold.',
    icon: 'item-sinew-string',
    bonus: { critChance: 0.05 },
    tint: 0xf4edcf,
  },
  'channelling-rune': {
    kind: 'equipment',
    slot: 'necklace',
    forClass: 'arcanist',
    name: 'Channelling Rune',
    description: 'The groove fills with light a moment before the spell does.',
    icon: 'item-channelling-rune',
    bonus: { critChance: 0.05 },
    tint: 0x9fe8ff,
  },
  'root-fletching': {
    kind: 'equipment',
    slot: 'necklace',
    forClass: 'hunter',
    name: 'Whisperroot Fletching',
    description: 'Cut from a root that was still lit. It steers itself a little.',
    icon: 'item-root-fletching',
    bonus: { attack: 1, maxResource: 6 },
    tint: 0x55903e,
  },
  'whisper-lens': {
    kind: 'equipment',
    slot: 'necklace',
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
    description: 'Still faintly warm. Rowan takes them as proof, and Elin takes them for the pot.',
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
  'thresher-tusk': {
    kind: 'material',
    name: 'Thresher Tusk',
    description: 'As long as a forearm. The blood on it is not the thresher’s.',
    icon: 'item-thresher-tusk',
    tint: 0xe8dcc0,
  },
  'root-heart': {
    kind: 'material',
    name: 'Root Heart',
    description: 'What a rootling has instead of one. It is still ticking.',
    icon: 'item-root-heart',
    tint: 0x60ffdb,
  },
  'lumen-shard': {
    kind: 'material',
    name: 'Lumen Shard',
    description: 'A piece of a crystal that went out. It still catches the light.',
    icon: 'item-lumen-shard',
    tint: 0xe8c46a,
  },

  // --- Elin's shelf. Gathered or brewed, and gone once used -----------------------------------
  moonleaf: {
    kind: 'remedy',
    name: 'Moonleaf',
    description: 'Chew it slowly. Tastes like cold water and clears the head.',
    icon: 'item-moonleaf',
    effect: { restores: 0.5 },
    tint: 0xb9d4e0,
  },
  bitterroot: {
    kind: 'remedy',
    name: 'Bitterroot',
    description: 'Horrible. Blows land softer for a while, and you will be too busy to notice.',
    icon: 'item-bitterroot',
    effect: { tonic: { bonus: { defense: 4 }, seconds: 90 } },
    tint: 0x9a6a3c,
  },
  'slime-elixir': {
    kind: 'remedy',
    name: 'Slime Elixir',
    description: 'Brewed from five kinds of patience and a great deal of slime.',
    icon: 'item-slime-elixir',
    effect: { tonic: { bonus: { attack: 3 }, seconds: 90 } },
    tint: 0x7fb04a,
  },

  // --- Story. Kept, not spent -----------------------------------------------------------------
  'root-shard': {
    kind: 'key',
    name: 'Severed Root',
    description: 'Split from the inside out. Nothing ever touched the bark.',
    icon: 'item-root-shard',
    tint: 0xc15cff,
  },
  'old-contract': {
    kind: 'key',
    name: 'Fifty-Year-Old Contract',
    description: 'Five slimes, east road. Somebody else’s name, and somebody else’s signature.',
    icon: 'item-old-contract',
    tint: 0xe0cfa0,
  },
  'cup-rubbing': {
    kind: 'key',
    name: 'Rubbing of the Stone',
    description: 'A person with their hands held out, and light running over the edges of them.',
    icon: 'item-cup-rubbing',
    tint: 0xc9bfa4,
  },
  'grey-thread': {
    kind: 'key',
    name: 'Grey Thread',
    description:
      'Caught on a stake in the Redwash. Good wool, and nobody in Willowbrook wears grey.',
    icon: 'item-grey-thread',
    tint: 0x9a9088,
  },
});

export type ItemId = keyof typeof ITEMS;

// These pieces correspond to the clothes already visible on older characters.
export const BASIC_CLOTHES = {
  head: 'trail-hood',
  pants: 'linen-pants',
  boots: 'walking-boots',
  gloves: 'hand-wraps',
} as const satisfies Partial<Record<EquipSlot, ItemId>>;

export function isItemId(value: unknown): value is ItemId {
  return typeof value === 'string' && Object.hasOwn(ITEMS, value);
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

/** What a remedy does, e.g. ["Restores 50% mana/focus"]. */
export function describeRemedy({ restores, tonic }: RemedyEffect): string[] {
  const lines: string[] = [];
  if (restores) lines.push(`Restores ${Math.round(restores * 100)}% mana/focus`);
  if (tonic)
    lines.push(...describeBonus(tonic.bonus).map((line) => `${line} for ${tonic.seconds}s`));
  return lines;
}
