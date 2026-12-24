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
      'A root as thick as a house. Gone to stone, all the way through.',
      'It did not rot. Somebody cut it, and the cut is old. Older than me. Older than Rowan, maybe.',
      'So this is where it started. The slimes, the wolves, that thing in here. All of it downhill from one cut.',
    ],
  },
  // The Redwash. Nobody up here was the first.
  'redwash-contract': {
    lines: [
      'A guild satchel. The leather has gone to soup.',
      'There is a contract inside, with our seal on it. "Put down five, and bring back their cores as proof."',
      'That is my contract. Word for word. The date on it is fifty years old.',
      'It is signed at the bottom. That is not Rowan’s hand.',
    ],
    item: 'old-contract',
    art: { texture: 'redwash-satchel', scale: 0.5 },
  },
  'redwash-stone': {
    lines: [
      'A standing stone. Much older than the guild.',
      'Somebody holding out a cup, with light coming over the rim.',
      'No. There is no cup. I was reading it wrong. It is coming out of their hands.',
    ],
    item: 'cup-rubbing',
    art: { texture: 'redwash-stone', scale: 1 },
  },
  'redwash-cloth': {
    lines: [
      'Grey wool, snagged on a stake. A cold fire, and one set of prints. He waited here a good while.',
      'The lamp next to it is not broken. Somebody opened it, took out what was inside, and shut it again.',
      'You would only shut it if you meant to look after it.',
    ],
    item: 'grey-thread',
    art: { texture: 'redwash-cloth', scale: 0.75 },
  },
  'steps-door': {
    lines: [
      'Stairs. Down under the water, and a great deal further down than anyone needs.',
      'The roots run straight through the stonework. No. The stonework was built around the roots.',
      'I cannot get down there through that.',
      'There is a light on, at the bottom.',
    ],
  },
});

export type ClueId = keyof typeof CLUES;

export function isClueId(value: unknown): value is ClueId {
  return typeof value === 'string' && Object.hasOwn(CLUES, value);
}

/** Story flag set once a clue has been read. */
export const clueFlag = (id: ClueId) => `clue:${id}`;
