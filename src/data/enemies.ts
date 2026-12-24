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
  /** Visible torso above the ground collider that can be struck by shots, in pixels. */
  torsoHeight: number;
  /** Visible body beyond each side of the ground collider, for creatures wider than their feet. */
  torsoOverhang?: number;
  /** Damage dealt to the player on contact. */
  contactDamage: number;
  /** Walking speed while wandering, in pixels per second. */
  wanderSpeed: number;
  /** Distance in pixels at which the enemy notices the player. */
  aggroRange: number;
  /** Distance at which it gives up the chase. Larger than aggroRange to avoid flickering. */
  leashRange: number;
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
  hopSpeed: number;
  hopMs: number;
  recoverMs: number;
}

export const SLIME: SlimeDef = {
  id: 'slime',
  name: 'Forest Slime',
  texture: 'slime',
  torsoHeight: 7,
  maxHp: 12,
  contactDamage: 4,
  wanderSpeed: 14,
  aggroRange: 90,
  leashRange: 150,
  xp: 3,
  loot: {
    gold: [1, 3],
    items: [
      { id: 'slime-core', chance: 0.45 },
      { id: 'copper-ring', chance: 0.04 },
      { id: 'swift-charm', chance: 0.03 },
    ],
    potionChance: 0.06,
  },
  hopSpeed: 140,
  hopMs: 280,
  // Longer than it was: this now carries the time its wind-up used to.
  recoverMs: 1050,
};

export interface WolfDef extends EnemyDef {
  chaseSpeed: number;
  /** Distance at which the run turns into a leap. */
  leapRange: number;
  leapSpeed: number;
  leapMs: number;
  recoverMs: number;
}

export const WOLF: WolfDef = {
  id: 'wolf',
  name: 'Forest Wolf',
  texture: 'wolf',
  torsoHeight: 9,
  maxHp: 24,
  contactDamage: 6,
  wanderSpeed: 18,
  aggroRange: 110,
  leashRange: 180,
  xp: 6,
  loot: {
    gold: [3, 7],
    items: [
      { id: 'wolf-fang', chance: 0.5 },
      { id: 'leather-armour', chance: 0.08 },
      { id: 'oak-staff', chance: 0.06 },
      { id: 'longbow', chance: 0.06 },
    ],
    potionChance: 0.12,
  },
  chaseSpeed: 58,
  leapRange: 54,
  leapSpeed: 240,
  leapMs: 260,
  recoverMs: 1150,
};

export interface ThresherDef extends EnemyDef {
  /** It sleeps in the mud, and only this close does it wake by itself. */
  wakeRange: number;
  chaseSpeed: number;
  goreRange: number;
  goreSpeed: number;
  goreMs: number;
  recoverMs: number;
  /** Walking distance at which it stops bothering, and how long before it lies down again. */
  giveUpAt: number;
  settleMs: number;
}

/**
 * The Thresher, a marsh boar gone savage. Nothing it is hit with slows it down, so backing
 * away and shooting stops working. Better not to wake it.
 */
export const THRESHER: ThresherDef = {
  id: 'thresher',
  name: 'Thresher',
  texture: 'thresher',
  torsoHeight: 24,
  torsoOverhang: 12,
  maxHp: 74,
  contactDamage: 11,
  wanderSpeed: 0,
  aggroRange: 150,
  leashRange: 230,
  xp: 26,
  loot: {
    gold: [10, 18],
    items: [{ id: 'thresher-tusk', chance: 0.6 }],
    potionChance: 0.22,
  },
  staggerMs: 0,
  wakeRange: 46,
  chaseSpeed: 64,
  goreRange: 62,
  goreSpeed: 205,
  goreMs: 420,
  recoverMs: 1300,
  giveUpAt: 420,
  settleMs: 2600,
};

export interface RootlingDef extends EnemyDef {
  /** How long it has to be left alone to finish digging. */
  digMs: number;
  /** How far off a sleeper can be, and how far it would have to walk, to be worth waking. */
  callRange: number;
  callWalk: number;
  /** How close the player can get before it backs away. */
  shyRange: number;
  fleeSpeed: number;
  fleeMs: number;
}

/**
 * The Rootling. It hardly fights. It digs, and if it is allowed to finish, whatever is asleep
 * nearby is not asleep any more, and the rootling is gone into the hole. With nothing to wake it
 * keeps out of the way. The question is whether you can leave the bigger thing alone
 * long enough to deal with the smaller one.
 */
export const ROOTLING: RootlingDef = {
  id: 'rootling',
  name: 'Rootling',
  texture: 'rootling',
  torsoHeight: 12,
  maxHp: 20,
  contactDamage: 3,
  wanderSpeed: 16,
  aggroRange: 110,
  leashRange: 170,
  xp: 9,
  loot: {
    gold: [2, 6],
    items: [{ id: 'root-heart', chance: 0.35 }],
    potionChance: 0.1,
  },
  digMs: 4200,
  callRange: 250,
  callWalk: 360,
  shyRange: 58,
  fleeSpeed: 82,
  fleeMs: 1500,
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
  torsoHeight: 22,
  // Its hitbox grew from 24x16 to 40x24 when the real art landed - two and a half times the
  // area - so the same aim lands far more shots and the fight got much shorter than designed.
  // The telegraphed slam and spores drop on the player's position, not the boss, so they are
  // untouched by that change; health is the only lever the hitbox actually moved.
  maxHp: 540,
  contactDamage: 6,
  wanderSpeed: 22,
  aggroRange: 0,
  leashRange: 0,
  xp: 70,
  loot: {
    gold: [50, 70],
    items: [
      { id: 'lumen-shard', chance: 1 },
      { id: 'ember-ring', chance: 0.5 },
    ],
  },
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
  clawReach: number;
  clawDamage: number;
  howlDamage: number;
  packDamage: number;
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
  torsoHeight: 26,
  maxHp: 760,
  contactDamage: 9,
  wanderSpeed: 40,
  aggroRange: 0,
  leashRange: 0,
  xp: 140,
  loot: {
    gold: [90, 130],
    items: [
      { id: 'ash-claw', chance: 1 },
      { id: 'ashen-mantle', chance: 1 },
    ],
  },
  staggerMs: 0,
  boss: true,
  phaseTwoAt: 0.55,
  phaseTwoSpeed: 0.68,
  idleMs: 700,
  recoverMs: 520,
  circleRange: 76,
  circleSpeed: 54,
  clawReach: 105,
  clawDamage: 12,
  howlDamage: 10,
  packDamage: 9,
};

/** Every enemy type that can be placed in a map, by the `enemyId` property used in Tiled. */
export type EnemyId = 'slime' | 'wolf' | 'thresher' | 'rootling' | 'mire-heart' | 'ashen-howl';

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  slime: SLIME,
  wolf: WOLF,
  thresher: THRESHER,
  rootling: ROOTLING,
  'mire-heart': MIRE_HEART,
  'ashen-howl': ASHEN_HOWL,
};

/** Story flag set when a boss is defeated, so it never comes back. */
export function bossFlag(id: EnemyId): string {
  return 'boss:' + id;
}
