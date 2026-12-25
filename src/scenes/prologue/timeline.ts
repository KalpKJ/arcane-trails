// Seconds from the first black frame. tools/score-prologue.mjs follows the same clock,
// so move a cue there when you move one here.
export const AT = {
  city: 6,
  dragon: 12.6,
  face: 18,
  summon: 23.6,
  master: 30,
  landing: 33.4,
  hood: 36.3,
  stare: 41.7,
  staff: 44.2,
  behind: 47,
  stand: 50.65,
  blast: 55.4,
  silence: 57.8,
  bed: 59,
  sit: 64.6,
  spar: 70.6,
  meditate: 76.4,
  magic: 82.2,
  end: 88.6,
} as const;

export type Voice = 'card' | 'master' | 'hero' | 'thought' | 'memory';

export const CAPTIONS: readonly { at: number; until: number; voice: Voice; text: string }[] = [
  {
    at: 0.6,
    until: 5.6,
    voice: 'card',
    text: 'The incident that went unnoticed,\nbut changed how the world flows.',
  },
  {
    at: 34,
    until: 38.8,
    voice: 'master',
    text: 'A disappointment, that’s what you are.\nA failure.',
  },
  {
    at: 39.1,
    until: 44.2,
    voice: 'master',
    text: 'Alas, I shall remove you from existence\nand seek for another vessel.',
  },
  { at: 47.5, until: 50.5, voice: 'hero', text: 'I’ve failed... But I hope...' },
  {
    at: 50.8,
    until: 55.2,
    voice: 'hero',
    text: 'if not me, then someday,\nsomeone will put an end to this misery.',
  },
  { at: 65.6, until: 70.2, voice: 'thought', text: 'Today is the day, I begin my adventure.' },
  { at: 71.3, until: 76.1, voice: 'memory', text: 'Old man Rowan has taught me a lot.' },
  { at: 77, until: 82, voice: 'memory', text: 'Now it’s time I become an adventurer,' },
  {
    at: 82.8,
    until: 88,
    voice: 'memory',
    text: 'when he needs someone to help out\nthe guild and the village.',
  },
];
