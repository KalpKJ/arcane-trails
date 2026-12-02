/** Player tuning shared by every class. Class-specific numbers live in classes.ts. */
export const PLAYER = {
  /** How long firing slows the player down. */
  attackRecoveryMs: 120,
  /** Movement speed multiplier while recovering from a shot. */
  attackMoveFactor: 0.6,
  /** Projectiles spawn this far in front of the player's centre. */
  muzzleDistance: 8,

  dodgeSpeed: 230,
  dodgeMs: 170,

  hurtMs: 200,
  hurtKnockback: 170,
  /** Invulnerability after being hit, so one enemy can't drain all health at once. */
  invulnerableMs: 900,
  respawnInvulnerableMs: 1500,
} as const;
