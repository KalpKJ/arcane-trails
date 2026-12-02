/**
 * Utility spells are learned by exploring (shrines, books, NPCs) rather than by levelling,
 * and are shared by every class. They are for exploration and puzzles, not damage.
 */
export interface SpellDef {
  id: string;
  name: string;
  /** Mana or focus cost. */
  cost: number;
  durationMs: number;
  description: string;
}

export const LIGHT_ORB: SpellDef = {
  id: 'light-orb',
  name: 'Light Orb',
  cost: 8,
  durationMs: 45_000,
  description: 'A floating light that brightens dark places and wakes lumen crystals.',
};

/** Story flag set when a spell is learned. */
export const spellFlag = (spellId: string) => `spell:${spellId}`;

/** Light radius in dark areas, in pixels. */
export const LIGHT_RADIUS = {
  /** Without help you can barely see your feet. */
  player: 34,
  withOrb: 110,
} as const;
