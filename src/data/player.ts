/** Player tuning shared by every class. Class-specific numbers live in classes.ts. */
export const PLAYER = {
  /**
   * How long firing holds the player in the attack. It covers the attack clip, so the swing or
   * the draw always finishes instead of being cut back to a walk halfway through.
   */
  attackRecoveryMs: 380,
  /** Movement speed multiplier while recovering from a shot. */
  attackMoveFactor: 0.75,
  /** Projectiles spawn this far in front of the player's centre. */
  muzzleDistance: 8,

  /**
   * Held sprint multiplier on the class's walking speed. Classes store the walk speed, so
   * equipment that raises movement raises both gaits together.
   */
  sprintFactor: 1.28,
  /** Resource burned per second of sprinting. Outruns regeneration, so a sprint has an end. */
  sprintCostPerSecond: 6,
  /** Resource spent per dodge. Dodging is still the escape, but no longer free. */
  dodgeCost: 6,

  dodgeSpeed: 230,
  dodgeMs: 170,

  hurtMs: 200,
  hurtKnockback: 170,
  /** Invulnerability after being hit, so one enemy can't drain all health at once. */
  invulnerableMs: 900,
  respawnInvulnerableMs: 1500,
} as const;
