import type Phaser from 'phaser';
import { PROLOGUE_AUDIO } from '../../assets';

/** Paintings that fill the view, in public/assets/cutscene. */
export const STILLS = [
  'city-burning',
  /** The same city seen through smoke, to stand behind the castle wall. */
  'city-far',
  'face',
  'dragon-crown',
  'hood',
  'bedroom',
  'train-spar',
  'train-meditate',
  'train-magic',
  /** Dark shapes close to the camera. */
  'battlement',
  'gateway',
  'rubble',
  'doorpost',
] as const;

/**
 * Animation sheets and their frame sizes. The ones ending in -move and city-* hold only the parts
 * of a painting that change, and are laid over it.
 */
export const SHEETS = {
  'city-west': [256, 208],
  'city-east': [256, 108],
  /** Four people, a row of eight frames each: mother and child, old man, man with a sack, girl. */
  townsfolk: [72, 72],
  'townsfolk-far': [36, 36],
  /** Nine frames flying in, then jaws open. The snout is in the same place in every frame. */
  'dragon-fly': [256, 233],
  /** From the front, the jaws opening. */
  'dragon-face': [456, 256],
  /** The whole head from further off, the jaws opening and filling with fire. */
  'dragon-far': [328, 213],
  dragonfire: [192, 160],
  'street-fire': [60, 45],
  'face-move': [256, 256],
  /** Reaching out, a clenched fist, then bracing behind the spell. */
  'hero-cast': [256, 224],
  /** Lowering the hand and straightening up, then standing in the wind. */
  'hero-stand': [256, 224],
  'palm-spell': [64, 64],
  /** Twelve frames in the air, 26 standing, 15 with the staff going up. */
  hooded: [192, 199],
  /** The same man from further off: 16 frames standing, 11 with the staff up. */
  'hooded-far': [43, 60],
  'hood-move': [256, 256],
  'staff-aura': [128, 128],
  firestorm: [256, 144],
  /** Asleep (two breaths), sitting up, yawning. Cut to the bed in the bedroom painting. */
  waking: [256, 144],
  'spar-move': [256, 176],
  'meditate-move': [256, 160],
  'magic-move': [256, 160],
} as const;

export type Still = (typeof STILLS)[number];
export type Sheet = keyof typeof SHEETS;
export const cutKey = (name: Still | Sheet) => 'cut-' + name;

/**
 * Queues whatever of the opening is not here yet. Only New Game needs it, so the title screen
 * fetches it in the background instead of making every player wait for it.
 */
export function loadOpening({ load, textures, cache }: Phaser.Scene) {
  for (const name of STILLS)
    if (!textures.exists(cutKey(name)))
      load.image(cutKey(name), 'assets/cutscene/' + name + '.png');
  for (const [name, [frameWidth, frameHeight]] of Object.entries(SHEETS)) {
    const key = cutKey(name as Sheet);
    if (!textures.exists(key))
      load.spritesheet(key, 'assets/cutscene/' + name + '.png', { frameWidth, frameHeight });
  }
  for (const key of Object.values(PROLOGUE_AUDIO))
    if (!cache.audio.exists(key)) load.audio(key, 'assets/audio/' + key + '.mp3');
}
