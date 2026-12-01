/** Damage formula shared by the player and enemies. Kept tiny until stats exist. */

export interface DamageInput {
  /** Raw power of the attack. */
  power: number;
  /** Defence of the target. Each point removes half a point of damage. */
  defense?: number;
  /** Multiplier for critical hits, class passives, etc. */
  multiplier?: number;
}

/** Every hit deals at least 1 damage so fights can never stall. */
export function calculateDamage({ power, defense = 0, multiplier = 1 }: DamageInput): number {
  const raw = power * multiplier - defense / 2;
  return Math.max(1, Math.round(raw));
}
