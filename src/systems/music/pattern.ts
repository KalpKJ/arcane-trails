/**
 * A tiny text format for writing music, one token per step:
 *   "C4"  play a note (letter, optional # or b, octave)
 *   "-"   hold the previous note one more step
 *   "."   rest
 *   "x"   hit (for drum voices)
 * Bars can be separated with "|" for readability; it is ignored.
 */

export interface NoteEvent {
  step: number;
  /** MIDI note number, or null for a drum hit. */
  midi: number | null;
  /** Length in steps. */
  length: number;
}

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "A4" -> 69. Returns null for anything that isn't a note. */
export function noteToMidi(token: string): number | null {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(token);
  if (!match) return null;
  const [, letter, accidental, octave] = match;
  const base = SEMITONES[letter as keyof typeof SEMITONES] ?? 0;
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (Number(octave) + 1) * 12 + base + shift;
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Splits a pattern into tokens, ignoring bar lines and extra spaces. */
export function tokenize(pattern: string): string[] {
  return pattern.split(/\s+/).filter((token) => token !== '' && token !== '|');
}

/** Turns a pattern into note events. Throws on unknown tokens so typos fail loudly. */
export function parsePattern(pattern: string): { events: NoteEvent[]; steps: number } {
  const tokens = tokenize(pattern);
  const events: NoteEvent[] = [];
  let current: NoteEvent | null = null;

  tokens.forEach((token, step) => {
    if (token === '-') {
      if (current) current.length++;
      return;
    }
    current = null;
    if (token === '.') return;
    if (token === 'x') {
      current = { step, midi: null, length: 1 };
      events.push(current);
      return;
    }
    const midi = noteToMidi(token);
    if (midi === null) throw new Error(`Unknown music token "${token}" at step ${step}`);
    current = { step, midi, length: 1 };
    events.push(current);
  });

  return { events, steps: tokens.length };
}
