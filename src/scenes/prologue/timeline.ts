// All tracks use seconds from the start of capital-fall.mp3.
export const BLAST = 46.6;
export const BLACK = 49;
export const MORNING = BLACK + 1;
export const MEMORY = 59;
export const RETURN = 71.5;
export const DURATION = 73;

export const captions: [number, number, string][] = [
  [0.15, 4.9, 'The incident that went unnoticed,\nbut changed how the world flows.'],
  [25, 28.5, "A disappointment, that's what you are."],
  [28.5, 30.3, 'A failure.'],
  [30.3, 33.4, 'Alas, I shall remove you from existence'],
  [33.4, 36.5, 'and seek for another vessel.'],
  [37, 38.22, "I've failed..."],
  [38.22, 40.35, 'But I hope...'],
  [40.35, 42.7, 'if not me, then someday,'],
  [42.7, BLAST, 'someone will put an end to this misery.'],
  [54, 58.5, 'Today is the day, I begin my adventure.'],
  [59, 62.6, 'Old man Rowan has taught me a lot.'],
  [62.6, 66.4, "Now it's time I become an adventure"],
  [66.4, 71.45, 'when he needs someone to help out\nthe guild and the village.'],
];
export function captionAt(t: number) {
  return captions.find(([start, end]) => t >= start && t < end);
}
