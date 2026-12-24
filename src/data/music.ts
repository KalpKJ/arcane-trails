import type { MapVariant } from './maps';

/**
 * Original chiptune loops, written in the pattern format from systems/music/pattern.ts.
 * Each token is one eighth note; bars are 8 tokens and separated by "|".
 * Every voice in a track must have the same number of steps (a test checks this).
 */

export type Wave = 'sine' | 'square' | 'sawtooth' | 'triangle';
export type Drum = 'kick' | 'snare' | 'hat';

export interface Voice {
  /** An oscillator wave for melodic voices, or a drum sound. */
  sound: Wave | Drum;
  volume: number;
  pattern: string;
}

export interface Track {
  bpm: number;
  voices: Voice[];
}

export type TrackId = 'title' | 'village' | 'woods' | 'hollow' | 'glade' | 'boss';

export const TRACKS: Record<TrackId, Track> = {
  // At the Wood's Edge — a slow D minor call answered above the trees.
  title: {
    bpm: 72,
    voices: [
      {
        sound: 'triangle',
        volume: 0.32,
        pattern: `
          . . A4 - D5 - E5 - | F5 - - - E5 D5 A4 - | C5 - - G4 A4 - - . | . . G4 - E4 - - . |
          . . A4 - D5 - E5 - | G5 - - F5 E5 - D5 - | C5 - A4 - G4 - E4 - | D4 - - - . . . . |`,
      },
      {
        sound: 'sine',
        volume: 0.22,
        pattern: `
          D3 A3 D4 F4 A4 - F4 . | Bb2 F3 D4 F4 A4 - F4 . | F3 C4 F4 A4 C5 - A4 . | C3 G3 C4 E4 G4 - E4 . |
          D3 A3 D4 F4 A4 - F4 . | Bb2 F3 D4 F4 Bb4 - F4 . | C3 G3 C4 E4 G4 - E4 . | D3 A3 D4 E4 F4 - A3 . |`,
      },
      {
        sound: 'sine',
        volume: 0.34,
        pattern: `
          D2 - - - - - A2 - | Bb2 - - - - - - . | F2 - - - - - A2 - | C3 - - - G2 - - . |
          D2 - - - - - A2 - | Bb2 - - - - - - . | C3 - - - G2 - - . | D2 - - - - - - . |`,
      },
      {
        sound: 'sine',
        volume: 0.09,
        pattern: `
          . . . . . . . . | . . . . . . . . | . . . . . . C6 - | G5 - - . E5 - . . |
          . . . . . . . . | . . . . . . . . | . . . . . . G5 - | A5 - . F5 - D5 - . |`,
      },
    ],
  },

  // Willowbrook: warm and unhurried, in F major (F - Dm - Bb - C).
  village: {
    bpm: 96,
    voices: [
      {
        sound: 'triangle',
        volume: 0.5,
        pattern: `
          A4 - C5 - A4 G4 F4 - | D5 - C5 A4 - - G4 - | F4 - G4 A4 Bb4 - A4 G4 | E4 - G4 - C5 - - - |
          C5 - A4 - F4 - G4 - | A4 - F4 D4 - - E4 - | F4 - D4 F4 G4 - Bb4 A4 | G4 - E4 - F4 - - - |`,
      },
      {
        sound: 'sine',
        volume: 0.18,
        pattern: `
          F4 A4 C5 A4 F4 A4 C5 A4 | D4 F4 A4 F4 D4 F4 A4 F4 | Bb3 D4 F4 D4 Bb3 D4 F4 D4 | C4 E4 G4 E4 C4 E4 G4 E4 |
          F4 A4 C5 A4 F4 A4 C5 A4 | D4 F4 A4 F4 D4 F4 A4 F4 | Bb3 D4 F4 D4 Bb3 D4 F4 D4 | F4 A4 C5 A4 F4 - - - |`,
      },
      {
        sound: 'square',
        volume: 0.1,
        pattern: `
          F2 . C3 . F2 . C3 . | D2 . A2 . D2 . A2 . | Bb1 . F2 . Bb1 . F2 . | C2 . G2 . C2 . G2 . |
          F2 . C3 . F2 . C3 . | D2 . A2 . D2 . A2 . | Bb1 . F2 . Bb1 . F2 . | F2 . C3 . F2 - - - |`,
      },
    ],
  },

  // Whispering Woods: a light adventure march in D dorian (Dm - C - G - Dm).
  woods: {
    bpm: 116,
    voices: [
      {
        sound: 'square',
        volume: 0.12,
        pattern: `
          D5 - - A4 C5 - D5 - | E5 - D5 C5 - - G4 - | B4 - C5 D5 - B4 G4 - | A4 - - - D5 - - - |
          F5 - E5 D5 - C5 D5 - | E5 - G5 - E5 D5 C5 - | D5 - B4 - G4 - B4 C5 | D5 - - - - - . . |`,
      },
      {
        sound: 'triangle',
        volume: 0.45,
        pattern: `
          D2 D2 . D3 D2 . D3 . | C2 C2 . C3 C2 . C3 . | G1 G1 . G2 G1 . G2 . | D2 D2 . D3 D2 . D3 . |
          D2 D2 . D3 D2 . D3 . | C2 C2 . C3 C2 . C3 . | G1 G1 . G2 G1 . G2 . | D2 D2 . D3 D2 . . . |`,
      },
      {
        sound: 'kick',
        volume: 0.5,
        pattern: `
          x . . . x . . . | x . . . x . . . | x . . . x . . . | x . . . x . x . |
          x . . . x . . . | x . . . x . . . | x . . . x . . . | x . . . x . . . |`,
      },
      {
        sound: 'hat',
        volume: 0.12,
        pattern: `
          . x . x . x . x | . x . x . x . x | . x . x . x . x | . x . x . x x x |
          . x . x . x . x | . x . x . x . x | . x . x . x . x | . x . x . . . . |`,
      },
    ],
  },

  // Whisperroot Hollow: slow, sparse and echoing, in A minor (Am - F - G - E).
  hollow: {
    bpm: 70,
    voices: [
      {
        sound: 'sine',
        volume: 0.22,
        pattern: `A3 - - - - - - - | F3 - - - - - - - | G3 - - - - - - - | E3 - - - - - - - |`,
      },
      {
        sound: 'sine',
        volume: 0.16,
        pattern: `C4 - - - - - - - | A3 - - - - - - - | B3 - - - - - - - | G#3 - - - - - - - |`,
      },
      {
        sound: 'triangle',
        volume: 0.3,
        pattern: `. . E5 . . . D5 . | . . C5 . . . . . | . . B4 . . D5 . . | E5 - - - . . . . |`,
      },
      {
        sound: 'sine',
        volume: 0.08,
        pattern: `A6 . . . . . . . | . . . . . E6 . . | . . . . . . . . | . . B6 . . . . . |`,
      },
    ],
  },

  // The Last Rook. The Hollow's descending E-D-C call slips down to B flat.
  glade: {
    bpm: 54,
    voices: [
      {
        sound: 'sine',
        volume: 0.29,
        pattern: `
        A2 - - - - - - - | A2 - - - - - - - | F2 - - - - - - - | E2 - - - - - - - |
        A2 - - - - - - - | Bb2 - - - - - - - | E2 - - - - - - - | A2 - - - - - . . |`,
      },
      {
        sound: 'triangle',
        volume: 0.1,
        pattern: `
        E3 - - - - - - - | . . F3 - - - E3 - | C3 - - - - - - - | Bb3 - - - - . . . |
        E3 - - - - - - - | F3 - - - - - - - | B3 - - - F3 - - - | E3 - - - - - - - |`,
      },
      {
        sound: 'sine',
        volume: 0.16,
        pattern: `
        . . . E5 - - D5 - | C5 - - - - . . . | . . . . . . Bb4 - | A4 - - - - - . . |
        . . . . E5 - F5 - | E5 - - - . . D5 - | C5 - - B4 - - - . | . . . . . . . . |`,
      },
      {
        sound: 'sine',
        volume: 0.052,
        pattern: `
        . . . . . . . . | . E6 . . . . . . | . . . . C6 . . . | . . . . . . . . |
        . . A5 - . . . . | . . . . . . . E6 | . . . . . . . . | . . Bb5 - . . . . |`,
      },
    ],
  },
  // The Mire Heart: driving and tense, in E minor.
  boss: {
    bpm: 150,
    voices: [
      {
        sound: 'square',
        volume: 0.14,
        pattern: `
          E2 E2 E3 E2 E2 E3 E2 G2 | C2 C2 C3 C2 C2 C3 C2 D2 | A1 A1 A2 A1 A1 A2 A1 B1 | B1 B1 B2 B1 D#2 D#2 F#2 B1 |`,
      },
      {
        sound: 'sawtooth',
        volume: 0.07,
        pattern: `
          E4 - G4 - B4 - A4 G4 | E4 - - - C5 - B4 - | A4 - - C5 B4 - A4 - | F#4 - - - D#4 - - - |`,
      },
      {
        sound: 'kick',
        volume: 0.6,
        pattern: `x . . x x . . . | x . . x x . . . | x . . x x . . . | x . x . x . x x |`,
      },
      {
        sound: 'snare',
        volume: 0.25,
        pattern: `. . x . . . x . | . . x . . . x . | . . x . . . x . | . . x . . x x x |`,
      },
      {
        sound: 'hat',
        volume: 0.08,
        pattern: `x x x x x x x x | x x x x x x x x | x x x x x x x x | x x x x x x x x |`,
      },
    ],
  },
};

/** Background music for each map. Bosses switch to the boss track while active. */
export const MAP_MUSIC: Record<MapVariant, TrackId> = {
  willowbrook: 'village',
  home: 'village',
  'guild-hall': 'village',
  'weavers-house': 'village',
  'garden-house': 'village',
  supplies: 'village',
  'whispering-woods': 'woods',
  'whisperroot-hollow': 'hollow',
  'old-well': 'hollow',
  'ashen-glade': 'village',
  'glade-aftermath': 'glade',
  redwash: 'glade',
};

export const TITLE_MUSIC: TrackId = 'title';
