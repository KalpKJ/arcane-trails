import type { ItemId } from './items';

/** Something to be looked at. The hero reads it out, in the few words they ever use. */
export interface ClueDef {
  lines: string[];
  /** Picked up the first time. */
  item?: ItemId;
  /** What it looks like, for ones that are gone once read. The rest are part of the scenery. */
  art?: { texture: string; scale: number };
}

const defineClues = <T extends Record<string, ClueDef>>(clues: T): { [K in keyof T]: ClueDef } =>
  clues;

/** Ids are stored in save files as flags, so do not rename one once it has shipped. */
export const CLUES = defineClues({
  // Whisperroot Hollow. Why any of this happened.
  'dead-root': {
    lines: [
      'A root as thick as a house, turned to stone.',
      'It didn’t rot. Somebody cut it, long before I was born.',
    ],
  },
  // The Redwash. Nobody up here was the first.
  'redwash-contract': {
    lines: [
      'A guild satchel, rotted through. There’s a contract inside.',
      '"Put down five, and bring back their cores as proof."',
      'That’s word for word what Rowan told me. This one is dated fifty years ago.',
      'It’s signed, but that isn’t Rowan’s handwriting.',
    ],
    item: 'old-contract',
    art: { texture: 'redwash-satchel', scale: 0.5 },
  },
  'redwash-stone': {
    lines: [
      'A standing stone, much older than the guild.',
      'Someone is holding out a cup, with light coming over the rim.',
      'No, there isn’t a cup. The light is coming out of their hands.',
    ],
    item: 'cup-rubbing',
    art: { texture: 'redwash-stone', scale: 1 },
  },
  'redwash-cloth': {
    lines: [
      'Grey wool, caught on a stake. A cold fire, and one set of footprints.',
      'The lamp isn’t broken. Somebody took out what was inside and shut it again.',
    ],
    item: 'grey-thread',
    art: { texture: 'redwash-cloth', scale: 0.75 },
  },
  'steps-door': {
    lines: [
      'The cave mouth. The stairs disappear under the water.',
      'They were built around the roots.',
      'I can’t get down there. There’s a light on at the bottom.',
    ],
  },
});

export type ClueId = keyof typeof CLUES;

export function isClueId(value: unknown): value is ClueId {
  return typeof value === 'string' && Object.hasOwn(CLUES, value);
}

/** Story flag set once a clue has been read. */
export const clueFlag = (id: ClueId) => `clue:${id}`;
