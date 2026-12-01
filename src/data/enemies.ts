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
  maxHp: 3,
  contactDamage: 4,
  wanderSpeed: 14,
  aggroRange: 90,
  leashRange: 150,
  respawnSeconds: 20,
  xp: 3,
  windupMs: 450,
  hopSpeed: 140,
  hopMs: 280,
  recoverMs: 650,
};
