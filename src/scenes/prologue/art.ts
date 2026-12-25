/** Paintings that fill the view, in public/assets/cutscene. */
export const STILLS = [
  'city-burning',
  'face',
  'bedroom',
  'train-spar',
  'train-meditate',
  'train-magic',
] as const;

/**
 * Animation sheets and their frame sizes. The ones ending in -move, city-* and spar-* hold only
 * the parts of a painting that change, and are laid over it.
 */
export const SHEETS = {
  'city-west': [256, 208],
  'city-east': [256, 108],
  /** Four people, a row of eight frames each: mother and child, old man, man with a sack, girl. */
  townsfolk: [72, 72],
  'dragon-fly': [256, 192],
  'dragon-head': [240, 144],
  dragonfire: [192, 160],
  'street-fire': [60, 45],
  'face-move': [256, 256],
  hero: [224, 240],
  'palm-spell': [64, 64],
  /** Twelve frames of standing, then twelve of raising the staff. */
  hooded: [192, 224],
  'staff-aura': [128, 128],
  charge: [96, 96],
  firestorm: [256, 144],
  /** Asleep (two breaths), sitting up, yawning. Cut to the bed in the bedroom painting. */
  waking: [256, 144],
  'spar-boy': [192, 144],
  'spar-rowan': [96, 140],
  'meditate-move': [256, 160],
  'magic-move': [224, 160],
} as const;

export type Still = (typeof STILLS)[number];
export type Sheet = keyof typeof SHEETS;
export const cutKey = (name: Still | Sheet) => 'cut-' + name;
