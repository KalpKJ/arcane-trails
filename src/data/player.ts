/** Base player tuning. Class-specific stats will layer on top of this in phase 3. */
export const PLAYER = {
  maxHp: 30,
  moveSpeed: 85,

  attackPower: 1,
  /** Time between attacks. */
  attackCooldownMs: 300,
  /** How long the player is committed to an attack (slowed, can't dodge). */
  attackDurationMs: 180,
  /** Movement speed multiplier while attacking. */
  attackMoveFactor: 0.3,
  /** Distance from the player's centre to the centre of the hit area. */
  attackReach: 11,
  attackRadius: 12,

  dodgeSpeed: 230,
  dodgeMs: 170,
  dodgeCooldownMs: 450,

  hurtMs: 200,
  hurtKnockback: 170,
  /** Invulnerability after being hit, so one enemy can't drain all health at once. */
  invulnerableMs: 900,
} as const;
