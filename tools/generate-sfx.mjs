// Synthesises retro sound effects into public/assets/audio/sfx/*.wav.
// Run with: npm run assets:sfx
// These are original sounds made from oscillators and noise, so there are no licence concerns.
// Tweak the parameters below and re-run to change a sound.
import fs from 'node:fs';
import path from 'node:path';
import { seededRandom } from './lib/pixel-canvas.mjs';

const SAMPLE_RATE = 22050;
const OUT = path.resolve('public/assets/audio/sfx');

const WAVES = {
  square: (phase) => (phase % 1 < 0.5 ? 1 : -1),
  saw: (phase) => 2 * (phase % 1) - 1,
  triangle: (phase) => 1 - 4 * Math.abs((phase % 1) - 0.5),
  sine: (phase) => Math.sin(phase * 2 * Math.PI),
};

/**
 * One voice: an oscillator mixed with noise, with an exponential pitch slide,
 * a short attack, an exponential-ish decay and an optional low-pass filter.
 */
function voice({
  wave = 'square',
  freq = 440,
  freqEnd = freq,
  duration = 0.2,
  attack = 0.005,
  volume = 0.5,
  noise = 0,
  lowpass = 1, // 0..1, 1 = no filtering
  lowpassEnd = lowpass,
  vibratoHz = 0,
  vibratoDepth = 0,
  seed = 1,
}) {
  const rand = seededRandom(seed);
  const length = Math.floor(duration * SAMPLE_RATE);
  const out = new Float32Array(length);
  let phase = 0;
  let filtered = 0;
  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    const progress = i / length;
    const vibrato = vibratoHz ? 1 + Math.sin(t * vibratoHz * 2 * Math.PI) * vibratoDepth : 1;
    const f = freq * Math.pow(freqEnd / freq, progress) * vibrato;
    phase += f / SAMPLE_RATE;

    const tone = WAVES[wave](phase);
    const sample = tone * (1 - noise) + (rand() * 2 - 1) * noise;

    const cutoff = lowpass + (lowpassEnd - lowpass) * progress;
    filtered += (sample - filtered) * cutoff;

    const env = t < attack ? t / attack : Math.pow(1 - progress, 2);
    out[i] = filtered * env * volume;
  }
  return out;
}

function mix(...voices) {
  const length = Math.max(...voices.map((v) => v.length));
  const out = new Float32Array(length);
  for (const v of voices) for (let i = 0; i < v.length; i++) out[i] += v[i];
  return out;
}

function writeWav(name, samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) =>
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2),
  );
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);

  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `${name}.wav`);
  fs.writeFileSync(file, Buffer.concat([header, data]));
  console.log(`wrote ${path.relative(process.cwd(), file)}`);
}

// File names must match SoundKey in src/assets.ts (without the "sfx-" prefix).
const SOUNDS = {
  bolt: () =>
    mix(
      voice({
        wave: 'square',
        freq: 1200,
        freqEnd: 500,
        duration: 0.14,
        volume: 0.35,
        lowpass: 0.5,
      }),
      voice({ wave: 'sine', freq: 2400, freqEnd: 900, duration: 0.1, volume: 0.2 }),
    ),
  fireball: () =>
    mix(
      voice({ wave: 'saw', freq: 180, freqEnd: 90, duration: 0.3, volume: 0.35, lowpass: 0.3 }),
      voice({ noise: 1, duration: 0.3, volume: 0.4, lowpass: 0.15, lowpassEnd: 0.05, seed: 2 }),
    ),
  explosion: () =>
    mix(
      voice({ noise: 1, duration: 0.55, volume: 0.9, lowpass: 0.35, lowpassEnd: 0.02, seed: 3 }),
      voice({ wave: 'sine', freq: 120, freqEnd: 35, duration: 0.45, volume: 0.6 }),
    ),
  arrow: () =>
    mix(
      voice({ noise: 1, duration: 0.09, volume: 0.35, lowpass: 0.6, lowpassEnd: 0.2, seed: 4 }),
      voice({ wave: 'triangle', freq: 900, freqEnd: 500, duration: 0.07, volume: 0.25 }),
    ),
  'piercing-arrow': () =>
    mix(
      voice({ noise: 1, duration: 0.2, volume: 0.35, lowpass: 0.7, lowpassEnd: 0.1, seed: 5 }),
      voice({ wave: 'saw', freq: 1400, freqEnd: 400, duration: 0.2, volume: 0.25, lowpass: 0.4 }),
    ),
  hit: () =>
    mix(
      voice({
        wave: 'square',
        freq: 320,
        freqEnd: 110,
        duration: 0.09,
        volume: 0.35,
        lowpass: 0.4,
      }),
      voice({ noise: 1, duration: 0.05, volume: 0.3, lowpass: 0.5, seed: 6 }),
    ),
  'enemy-die': () =>
    voice({ wave: 'square', freq: 700, freqEnd: 70, duration: 0.32, volume: 0.35, lowpass: 0.35 }),
  'player-hurt': () =>
    mix(
      voice({ wave: 'saw', freq: 240, freqEnd: 80, duration: 0.28, volume: 0.4, lowpass: 0.3 }),
      voice({ noise: 1, duration: 0.12, volume: 0.3, lowpass: 0.4, seed: 7 }),
    ),
  dodge: () =>
    voice({
      noise: 1,
      duration: 0.16,
      volume: 0.4,
      lowpass: 0.05,
      lowpassEnd: 0.4,
      seed: 8,
      attack: 0.03,
    }),
  'no-mana': () =>
    voice({
      wave: 'square',
      freq: 160,
      duration: 0.14,
      volume: 0.25,
      vibratoHz: 30,
      vibratoDepth: 0.3,
      lowpass: 0.3,
    }),
};

for (const [name, make] of Object.entries(SOUNDS)) writeWav(name, make());
