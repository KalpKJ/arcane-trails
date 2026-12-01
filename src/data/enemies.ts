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
  },
  chaseSpeed: 58,
  leapRange: 60,
  windupMs: 420,
  leapSpeed: 240,
  leapMs: 260,
  recoverMs: 800,
};

/** Every enemy type that can be placed in a map, by the `enemyId` property used in Tiled. */
export type EnemyId = 'slime' | 'wolf';
