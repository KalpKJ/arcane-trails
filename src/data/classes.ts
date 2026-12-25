import { SoundKey, TextureKey } from '../assets';
import { BASIC_CLOTHES, type ItemId } from './items';

/** A projectile fired by the player. Every number here is a balancing knob. */
export interface ProjectileDef {
  texture: string;
  /** Pixels per second. */
  speed: number;
  /** Distance in pixels before the projectile fizzles (or explodes). */
  range: number;
  power: number;
  /** Collision radius in pixels. */
  radius: number;
  knockback: number;
  /** Keep flying through enemies, hitting each one once. */
  pierce?: boolean;
  /** Explode on impact or at max range, damaging everything nearby. */
  explosion?: { radius: number; power: number; knockback: number };
  /** Effect played where it lands. */
  hit: string;
  /** Light gathered before release and thrown off on a hit. A plain arrow has none. */
  glow?: number;
  /** Freeze-frame on hit. Keep short for rapid-fire attacks. */
  hitstopMs: number;
  sound: SoundKey;
}

export interface AttackDef {
  name: string;
  cooldownMs: number;
  /** Resource cost. 0 for basic attacks. */
  cost: number;
  projectile: ProjectileDef;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  /** One-line pitch shown on the class selection screen. */
  tagline: string;
  /** Sprite sheet with the same frame layout as player.png. */
  texture: string;
  /** Weapon type this class can equip. */
  weapon: WeaponType;
  maxHp: number;
  /** Walking speed in px/s. Holding sprint multiplies it by PLAYER.sprintFactor. */
  moveSpeed: number;
  dodgeCooldownMs: number;
  /** Chance (0..1) that a projectile deals critical damage. */
  critChance: number;
  critMultiplier: number;
  resource: {
    name: string;
    max: number;
    regenPerSecond: number;
    colour: number;
  };
  /** Equipped when the game starts. */
  startingGear: ItemId[];
  /** Added per level gained. */
  growth: { maxHp: number; maxResource: number };
  basic: AttackDef;
  ability: AttackDef;
}

export type WeaponType = 'staff' | 'bow';

export type ClassId = 'arcanist' | 'hunter';

/**
 * Set from waking up until Rowan signs the player on. Until then there is no class: the save
 * carries a stand-in, and this flag is what says not to believe it.
 */
export const RECRUIT_FLAG = 'class:unchosen';

/**
 * Story flag set when the class ability is taught. You arrive with your basic attack and
 * nothing else; see docs/STORY.md for why every power past it has to be handed over.
 */
export const ABILITY_FLAG = 'ability-learned';

/** Slow, powerful magic with area damage. Has to manage mana. */
export const ARCANIST: ClassDef = {
  id: 'arcanist',
  name: 'Arcanist',
  tagline: 'Slow, heavy spells. Watch your mana.',
  texture: TextureKey.PlayerArcanist,
  weapon: 'staff',
  maxHp: 26,
  growth: { maxHp: 3, maxResource: 4 },
  startingGear: ['apprentice-staff', 'travellers-tunic', ...Object.values(BASIC_CLOTHES)],
  moveSpeed: 72,
  dodgeCooldownMs: 600,
  critChance: 0.05,
  critMultiplier: 1.5,
  resource: { name: 'Mana', max: 40, regenPerSecond: 3, colour: 0x5b8cf0 },
  basic: {
    name: 'Arcane Bolt',
    cooldownMs: 520,
    cost: 0,
    projectile: {
      texture: TextureKey.ArcaneBolt,
      speed: 200,
      range: 150,
      power: 8,
      radius: 4,
      knockback: 130,
      hit: TextureKey.ArcaneHit,
      glow: 0x62b8f0,
      hitstopMs: 35,
      sound: SoundKey.Bolt,
    },
  },
  ability: {
    name: 'Fireball',
    cooldownMs: 2500,
    cost: 15,
    projectile: {
      texture: TextureKey.Fireball,
      speed: 150,
      range: 140,
      power: 6,
      radius: 5,
      knockback: 120,
      explosion: { radius: 30, power: 16, knockback: 220 },
      hit: TextureKey.Explosion,
      glow: 0xff9a3c,
      hitstopMs: 70,
      sound: SoundKey.Fireball,
    },
  },
};

/** Fast and mobile with rapid, precise shots and frequent critical hits. */
export const HUNTER: ClassDef = {
  id: 'hunter',
  name: 'Hunter',
  tagline: 'Quick shots and critical hits.',
  texture: TextureKey.PlayerHunter,
  weapon: 'bow',
  maxHp: 30,
  growth: { maxHp: 4, maxResource: 3 },
  startingGear: ['short-bow', 'travellers-tunic', ...Object.values(BASIC_CLOTHES)],
  moveSpeed: 82,
  dodgeCooldownMs: 350,
  critChance: 0.2,
  critMultiplier: 2,
  resource: { name: 'Focus', max: 30, regenPerSecond: 4, colour: 0x6fcf8a },
  basic: {
    name: 'Arrow',
    cooldownMs: 400,
    cost: 0,
    projectile: {
      texture: TextureKey.Arrow,
      speed: 300,
      range: 180,
      power: 4,
      radius: 3,
      knockback: 90,
      hit: TextureKey.ArrowHit,
      hitstopMs: 20,
      sound: SoundKey.Arrow,
    },
  },
  ability: {
    name: 'Piercing Arrow',
    cooldownMs: 3000,
    cost: 12,
    projectile: {
      texture: TextureKey.PiercingArrow,
      speed: 380,
      range: 260,
      power: 14,
      radius: 4,
      knockback: 200,
      pierce: true,
      hit: TextureKey.PiercingHit,
      glow: 0x9fe8ff,
      hitstopMs: 50,
      sound: SoundKey.PiercingArrow,
    },
  },
};

export const CLASSES: Record<ClassId, ClassDef> = { arcanist: ARCANIST, hunter: HUNTER };

/**
 * Developer shortcut: `?class=hunter` or `?class=arcanist` skips the class selection screen.
 */
export function classIdFromUrl(search: string = window.location.search): ClassId | null {
  const id = new URLSearchParams(search).get('class');
  return id === 'hunter' || id === 'arcanist' ? id : null;
}
