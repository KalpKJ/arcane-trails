import { describe, expect, it } from 'vitest';
import { TRACKS } from '../../data/music';
import { midiToFrequency, noteToMidi, parsePattern } from './pattern';

describe('noteToMidi', () => {
  it('converts note names', () => {
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('F#3')).toBe(54);
    expect(noteToMidi('Bb1')).toBe(34);
  });

  it('rejects non-notes', () => {
    expect(noteToMidi('H2')).toBeNull();
    expect(noteToMidi('-')).toBeNull();
  });

  it('maps A4 to 440 Hz', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440);
  });
});

describe('parsePattern', () => {
  it('reads notes, holds and rests', () => {
    const { events, steps } = parsePattern('A4 - C5 . | x . . -');
    expect(steps).toBe(8);
    expect(events).toEqual([
      { step: 0, midi: 69, length: 2 },
      { step: 2, midi: 72, length: 1 },
      { step: 4, midi: null, length: 1 },
    ]);
  });

  it('throws on typos', () => {
    expect(() => parsePattern('A4 Q9')).toThrow(/Q9/);
  });
});

describe('music tracks', () => {
  it('parse, and every voice in a track has the same length', () => {
    for (const [id, track] of Object.entries(TRACKS)) {
      const lengths = track.voices.map((voice) => parsePattern(voice.pattern).steps);
      expect(new Set(lengths).size, `${id} voices differ in length: ${lengths.join(', ')}`).toBe(1);
    }
  });
});
