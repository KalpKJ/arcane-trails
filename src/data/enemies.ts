import type { LootTable } from '../systems/loot';

/**
 * Enemy definitions. Add new enemy types here; behaviour code reads these values
 * instead of hard-coding numbers, so balancing only touches this file.
 */
export interface EnemyDef {
  id: string;
  name: string;
  texture: string;
  maxHp: number;
  /** Damage dealt to the player on contact. */
  contactDamage: number;
  /** Walking speed while wandering, in pixels per second. */
  wanderSpeed: number;
  /** Distance in pixels at which the enemy notices the player. */
  aggroRange: number;
  /** Distance at which it gives up the chase. Larger than aggroRange to avoid flickering. */
  leashRange: number;
  /** Seconds before a defeated enemy reappears at its spawn point. */
  respawnSeconds: number;
  xp: number;
  loot: LootTable;
  /**
   * How long a hit stuns the enemy and knocks it back. 0 means hits never interrupt it
   * (bosses). Defaults to a short stagger.
   */
  staggerMs?: number;
  /** Bosses never respawn once defeated and show a health bar. */
  boss?: boolean;
}

export interface SlimeDef extends EnemyDef {
  /** How long the slime squashes before hopping. This is the player's warning. */
  windupMs: number;
  hopSpeed: number;
  hopMs: number;
  recoverMs: number;
}

export const SLIME: SlimeDef = {
  id: 'slime',
  name: 'Forest Slime',
  texture: 'slime',
  maxHp: 12,
  contactDamage: 4,
  wanderSpeed: 14,
  aggroRange: 90,
  leashRange: 150,
  respawnSeconds: 20,
  xp: 3,
  loot: {
    gold: [1, 3],
    items: [
      { id: 'copper-ring', chance: 0.04 },
      { id: 'swift-charm', chance: 0.03 },
    ],
    potionChance: 0.06,
  },
  windupMs: 450,
  hopSpeed: 140,
  hopMs: 280,
  recoverMs: 650,
};

export interface WolfDef extends EnemyDef {
  chaseSpeed: number;
  /** Distance at which the wolf stops running and crouches to leap. */
  leapRange: number;
  /** Crouch time before the leap. This is the player's warning. */
  windupMs: number;
  leapSpeed: number;
  leapMs: number;
  recoverMs: number;
}

export const WOLF: WolfDef = {
  id: 'wolf',
  name: 'Forest Wolf',
  texture: 'wolf',
  maxHp: 24,
  contactDamage: 6,
  wanderSpeed: 18,
  aggroRange: 110,
  leashRange: 180,
  respawnSeconds: 30,
  xp: 6,
  loot: {
    gold: [3, 7],
    items: [
      { id: 'leather-armour', chance: 0.08 },
      { id: 'oak-staff', chance: 0.06 },
      { id: 'longbow', chance: 0.06 },
    ],
    potionChance: 0.12,
  },
  chaseSpeed: 58,
  leapRange: 60,
  windupMs: 420,
  leapSpeed: 240,
  leapMs: 260,
  recoverMs: 800,
};

/** What every boss needs: two phases, a rest beat between attacks and a recovery window. */
export interface BossDef extends EnemyDef {
  /** Health fraction at which the second, faster phase begins. */
  phaseTwoAt: number;
  /** Multiplier on telegraph and rest times in phase two (smaller is faster). */
  phaseTwoSpeed: number;
  idleMs: number;
  recoverMs: number;
}

export interface MireHeartDef extends BossDef {
  chargeWindupMs: number;
  chargeSpeed: number;
  chargeMs: number;
  slamWindupMs: number;
  slamRadius: number;
  slamDamage: number;
  sporeWindupMs: number;
  sporeCount: number;
  sporeRadius: number;
  sporeDamage: number;
}

/**
 * The Mire Heart, a giant slime swollen on the Hollow's magic. Every attack is telegraphed
 * on the ground first, so a careful player can avoid all of it.
 */
export const MIRE_HEART: MireHeartDef = {
  id: 'mire-heart',
  name: 'The Mire Heart',
  texture: 'mire-heart',
  // Its hitbox grew from 24x16 to 40x24 when the real art landed - two and a half times the
  // area - so the same aim lands far more shots and the fight got much shorter than designed.
  // The telegraphed slam and spores drop on the player's position, not the boss, so they are
  // untouched by that change; health is the only lever the hitbox actually moved.
  maxHp: 540,
  contactDamage: 6,
  wanderSpeed: 22,
  aggroRange: 0,
  leashRange: 0,
  respawnSeconds: Infinity,
  xp: 70,
  loot: { gold: [50, 70], items: [{ id: 'ember-ring', chance: 0.5 }] },
  staggerMs: 0,
  boss: true,
  phaseTwoAt: 0.5,
  phaseTwoSpeed: 0.72,
  idleMs: 900,
  chargeWindupMs: 750,
  chargeSpeed: 250,
  chargeMs: 650,
  slamWindupMs: 850,
  slamRadius: 38,
  slamDamage: 10,
  sporeWindupMs: 950,
  sporeCount: 4,
  sporeRadius: 20,
  sporeDamage: 7,
  recoverMs: 700,
};

export interface AshenHowlDef extends BossDef {
  /** Padding around the player it tries to keep while circling, in pixels. */
  circleRange: number;
  circleSpeed: number;
  lungeWindupMs: number;
  lungeSpeed: number;
  lungeMs: number;
  lungeLength: number;
  lungeWidth: number;
  /** Lunges per attack. Phase two adds one, so the player must read a second dash. */
  lungeCount: number;
  pounceWindupMs: number;
  pounceRadius: number;
  pounceDamage: number;
  /** Rifts of cold light that open in a closing ring around the player. */
  riftWindupMs: number;
  riftCount: number;
  riftRadius: number;
  riftSpread: number;
  riftDamage: number;
  /** Wolves called up out of the ash when phase two starts. */
  packSize: number;
}

/**
 * The Ashen Howl: a forest wolf's body hollowed out by the light cut from the Whisperroot.
 * Harder than the Mire Heart on purpose - it closes the distance the Mire Heart let you keep,
 * so standing still and shooting is never the answer. Every attack is still telegraphed.
 */
export const ASHEN_HOWL: AshenHowlDef = {
  id: 'ashen-howl',
  name: 'The Ashen Howl',
  texture: 'ashen-howl',
  maxHp: 760,
  contactDamage: 9,
  wanderSpeed: 40,
  aggroRange: 0,
  leashRange: 0,
  respawnSeconds: Infinity,
  xp: 140,
  loot: { gold: [90, 130], items: [{ id: 'ashen-mantle', chance: 1 }] },
  staggerMs: 0,
  boss: true,
  phaseTwoAt: 0.55,
  phaseTwoSpeed: 0.68,
  idleMs: 700,
  recoverMs: 520,
  circleRange: 76,
  circleSpeed: 54,
  lungeWindupMs: 520,
  lungeSpeed: 320,
  lungeMs: 300,
  lungeLength: 150,
  lungeWidth: 28,
  lungeCount: 2,
  pounceWindupMs: 640,
  pounceRadius: 34,
  pounceDamage: 13,
  riftWindupMs: 760,
  riftCount: 6,
  riftRadius: 18,
  riftSpread: 52,
  riftDamage: 9,
  packSize: 2,
};

/** Every enemy type that can be placed in a map, by the `enemyId` property used in Tiled. */
export type EnemyId = 'slime' | 'wolf' | 'mire-heart' | 'ashen-howl';

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  slime: SLIME,
  wolf: WOLF,
  'mire-heart': MIRE_HEART,
  'ashen-howl': ASHEN_HOWL,
};

/** Story flag set when a boss is defeated, so it never comes back. */
export function bossFlag(id: EnemyId): string {
  return 'boss:' + id;
}
