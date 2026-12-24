/**
 * Renders the two opening stems (music and effects). No samples, no packages.
 * Times follow src/scenes/prologue/timeline.ts. Needs ffmpeg: on PATH, or set FFMPEG.
 *
 *   node tools/score-prologue.mjs
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RATE = 32000;
const LENGTH = 88.6;
const SILENCE = [57.8, 59];
const OUTPUT = fileURLToPath(new URL('../public/assets/audio/', import.meta.url));
const TAU = Math.PI * 2;
const SIZE = Math.round(LENGTH * RATE);
const stereo = () => [new Float32Array(SIZE), new Float32Array(SIZE)];
const music = stereo();
const fx = stereo();

let seed = 316;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const uniform = (a, b) => a + random() * (b - a);
const clamp = (x) => Math.max(0, Math.min(1, x));
const pitch = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** `seconds` of sound from a function of time and sample index. */
const make = (seconds, at) => {
  const out = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < out.length; i++) out[i] = at(i / RATE, i);
  return out;
};
const envelope = (t, seconds, attack, release) =>
  clamp(t / attack) * clamp((seconds - 1 / RATE - t) / release);

// Second-order Butterworth sections (RBJ cookbook).
function biquad(input, hz, high) {
  const w = (TAU * Math.min(hz, RATE * 0.49)) / RATE;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / Math.SQRT2;
  const a0 = 1 + alpha;
  const b = high
    ? [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2]
    : [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
  const out = new Float32Array(input.length);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    const y = (b[0] * x + b[1] * x1 + b[2] * x2 + 2 * cos * y1 - (1 - alpha) * y2) / a0;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    out[i] = y;
  }
  return out;
}
const bandpass = (input, low, high) => biquad(biquad(input, low, true), high, false);

/** Band-limited noise at unit loudness. */
function wind(seconds, low, high) {
  const out = bandpass(
    make(seconds, () => random() * 2 - 1),
    low,
    high,
  );
  let sum = 0;
  for (const v of out) sum += v * v;
  const gain = 1 / Math.sqrt(sum / out.length);
  return out.map((v) => v * gain);
}

function mix(stem, start, audio, pan = 0) {
  const offset = Math.round(start * RATE);
  const gains = [Math.sqrt(1 - pan), Math.sqrt(1 + pan)];
  for (let c = 0; c < 2; c++)
    for (let i = 0; i < audio.length && offset + i < SIZE; i++)
      stem[c][offset + i] += audio[i] * gains[c];
}

function bow(start, duration, note, gain, attack = 0.53) {
  for (const pan of [-0.78, -0.3, 0.32, 0.79]) {
    const speed = uniform(4, 5);
    const offset = random() * 6;
    let phase = random() * 6;
    mix(
      music,
      start,
      make(duration, (t) => {
        const vibrato = 0.003 * Math.sin(TAU * speed * t + offset);
        phase += (TAU * pitch(note) * (1 + 0.008 * pan + vibrato)) / RATE;
        let voice = 0;
        for (let h = 1; h < 9; h++) voice += Math.sin(h * phase) / h ** 1.65;
        const env = envelope(t, duration, attack, Math.min(0.7, duration * 0.35)) ** 1.4;
        return 0.42 * gain * voice * env;
      }),
      pan,
    );
  }
}

function chord(start, duration, notes, gain = 1, attack = 0.6) {
  notes.forEach((note, i) =>
    bow(start, duration, note, [0.2, 0.13, 0.09, 0.065][i] * gain, attack),
  );
}

function bell(stem, start, note, gain, pan = 0, duration = 2.6) {
  mix(
    stem,
    start,
    make(duration, (t) => {
      let voice = 0;
      for (const h of [1, 2.005, 3.96, 5.42])
        voice += (Math.sin(TAU * pitch(note) * h * t) * Math.exp(-t * h * 1.8)) / h;
      return voice * gain * envelope(t, duration, 0.009, 0.33);
    }),
    pan,
  );
}

function drum(stem, start, gain, drop = 1) {
  const hit = wind(1.8, 75, 950);
  let phase = 0;
  mix(
    stem,
    start,
    make(1.8, (t, i) => {
      phase += (TAU * (47 + 96 * Math.exp(-t * 32)) * drop) / RATE;
      const skin = Math.sin(phase) * Math.exp(-t * 3.7) + hit[i] * 0.42 * Math.exp(-t * 19);
      return gain * skin * envelope(t, 1.8, 0.003, 0.42);
    }),
  );
}

function noise(start, duration, low, high, gain, attack = 0.3, release = 0.3, pan = 0, stem = fx) {
  const a = wind(duration, low, high);
  mix(
    stem,
    start,
    make(duration, (t, i) => gain * a[i] * envelope(t, duration, attack, release)),
    pan,
  );
}

function fire(start, duration, gain) {
  const bed = wind(duration, 35, 170);
  const air = wind(duration, 540, 5500);
  mix(
    fx,
    start,
    make(
      duration,
      (t, i) =>
        gain *
        (0.03 * bed[i] + 0.006 * air[i]) *
        envelope(t, duration, 0.8, 0.6) *
        (1 + 0.24 * Math.sin(t * 4.6)),
    ),
  );
  for (let n = 0; n < duration * 12; n++) {
    const crack = wind(0.085, 1000, 6600);
    const decay = uniform(60, 340);
    const level = uniform(0.007, 0.055) * gain;
    mix(
      fx,
      uniform(start, start + duration - 0.1),
      make(0.085, (t, i) => crack[i] * Math.exp(-t * decay) * level),
      uniform(-0.9, 0.9),
    );
  }
}

/** A voice without words: a sawtooth through two vowel resonances. */
function scream(start, duration, hz, gain, pan) {
  let phase = 0;
  const source = make(duration, (t) => {
    const x = t / duration;
    const bend = x < 0.3 ? 0.75 + (0.37 * x) / 0.3 : 1.12 - (0.42 * (x - 0.3)) / 0.7;
    phase += (TAU * hz * bend * (1 + 0.025 * Math.sin(TAU * 6.3 * t))) / RATE;
    let voice = 0;
    for (let h = 1; h < 12 && h * hz * 1.2 < RATE / 2; h++) voice += Math.sin(h * phase) / h;
    return voice;
  });
  const vowels = [850, 1700].map((f) => bandpass(source, f * 0.8, f * 1.2));
  mix(
    fx,
    start,
    make(
      duration,
      (t, i) => gain * (vowels[0][i] + vowels[1][i]) * envelope(t, duration, 0.09, duration * 0.4),
    ),
    pan,
  );
}

function roar(start, d, gain) {
  const rasp = wind(d, 8, 80);
  const breath = wind(d, 205, 772);
  const at = [0, d * 0.22, d * 0.4, d * 0.8, d];
  const hz = [49, 92, 80, 46, 30];
  let phase = 0;
  mix(
    fx,
    start,
    make(d, (t, i) => {
      const k = Math.max(
        1,
        at.findIndex((x) => x >= t),
      );
      const freq = hz[k - 1] + ((hz[k] - hz[k - 1]) * (t - at[k - 1])) / (at[k] - at[k - 1]);
      phase += ((freq + 4 * Math.sin(63 * t) + 2.7 * rasp[i]) * TAU) / RATE;
      let vocal = 0;
      for (let h = 1; h < 15; h++)
        vocal += Math.sin(phase * h) * ([2, 5, 11].includes(h) ? 1 : 0.3);
      return gain * (0.14 * Math.tanh(vocal) + 0.04 * breath[i]) * envelope(t, d, d * 0.2, d * 0.3);
    }),
  );
}

const flap = (start, gain, pan) => noise(start, 0.7, 40, 180, 0.1 * gain, 0.34, 0.36, pan);

function rise(start, duration, low, high, gain) {
  const air = wind(duration, 200, 3000);
  let phase = 0;
  mix(
    fx,
    start,
    make(duration, (t, i) => {
      phase += (TAU * low * (high / low) ** (t / duration)) / RATE;
      const tone = Math.sin(phase) + 0.5 * Math.sin(phase * 1.503) + 0.25 * Math.sin(phase * 2.01);
      const swell = (t / duration) ** 2 * envelope(t, duration, 0.2, 0.08);
      return gain * swell * (tone * 0.5 + 0.35 * air[i]);
    }),
  );
}

function impact(start, gain) {
  drum(fx, start, 0.63 * gain, 0.84);
  const low = wind(1.7, 50, 840);
  const high = wind(1.7, 1350, 8900);
  mix(
    fx,
    start,
    make(
      1.7,
      (t, i) =>
        (0.13 * low[i] + 0.07 * high[i]) * gain * Math.exp(-t * 4) * envelope(t, 1.7, 0.006, 0.36),
    ),
  );
}

// --- The incident (0-57.8). D minor, growing heavier -------------------------
chord(0.2, 6.4, [38, 45, 50, 57], 0.8, 2);
for (const [at, note] of [
  [1, 74],
  [2.6, 69],
  [4.3, 65],
])
  bell(music, at, note, 0.12);

chord(6, 3.6, [38, 50, 53, 57]);
chord(9.3, 3.6, [34, 50, 53, 58]);
chord(12.6, 2.9, [31, 50, 55, 58], 1.1);
chord(15.3, 2.9, [33, 49, 52, 57], 1.2);
for (let at = 6; at < 18; at += 0.9) drum(music, at, 0.17);
chord(18, 5.9, [50, 57, 65, 69], 0.55, 1.5);
for (let at = 18.4; at < 23.2; at += 1.15) {
  drum(music, at, 0.13, 0.7);
  drum(music, at + 0.24, 0.09, 0.7);
}
chord(23.6, 6.6, [34, 53, 57, 62], 1, 1.4);
[62, 65, 69, 74, 77, 81].forEach((note, i) =>
  bell(music, 25.2 + i * 0.62, note, 0.07 + i * 0.012, (-1) ** i * 0.4, 1.2),
);
chord(30, 8, [26, 44, 50, 56], 1.1, 2);
chord(37.6, 7, [27, 45, 51, 57], 1.2, 1.5);
chord(44.2, 3.2, [28, 46, 52, 58], 1.4);
for (const at of [30, 34, 38.8, 44.2, 45, 45.7, 46.3, 46.8]) drum(music, at, 0.25, 0.8);
chord(47, 4.4, [38, 53, 57, 65], 0.85, 1.6);
chord(51, 4.6, [34, 50, 58, 65], 1, 1.2);
for (const [at, note] of [
  [47.4, 74],
  [48.6, 72],
  [50, 69],
  [51.4, 65],
  [52.8, 69],
  [54, 62],
])
  bell(music, at, note, 0.13, Math.sin(at) * 0.3);
chord(55.2, 2.5, [26, 39, 45, 51], 1.7, 0.2);

fire(6, 11.8, 1);
fire(18, 29, 0.55);
fire(47, 10.8, 0.9);
for (let at = 6.1; at < 17.4; at += 0.42)
  scream(
    at + uniform(0, 0.3),
    uniform(0.5, 1.1),
    uniform(330, 720),
    uniform(0.02, 0.055),
    uniform(-0.9, 0.9),
  );
noise(6, 12, 180, 900, 0.012, 1.5, 1.5); // a crowd, too far off to make out
for (const [at, pan] of [
  [12.7, 0.7],
  [13.9, 0.35],
  [15.1, -0.05],
  [16.3, -0.45],
  [17.4, -0.8],
])
  flap(at, 1.2, pan);
roar(12.9, 2.1, 1.1);
noise(13.6, 3.6, 60, 2200, 0.075, 0.5, 0.9, -0.2); // its breath
impact(14.6, 0.45);
for (const at of [18.6, 20.3, 22]) noise(at, 0.75, 300, 2400, 0.011, 0.35, 0.35); // his breathing
for (let at = 23.9; at < 33; at += 1.45) flap(at, 0.7, 0.35);
for (const at of [24.9, 26.1, 26.9]) noise(at, 0.28, 2000, 7000, 0.03, 0.02, 0.2, -0.25); // the spell
rise(25.2, 4.8, 210, 660, 0.045);
noise(30, 3.6, 120, 700, 0.045, 1.8, 1.2); // the robe on the wind
impact(33.4, 0.5);
for (const at of [34, 39.1]) drum(fx, at - 0.1, 0.2, 0.5);
roar(44.3, 2.5, 0.8);
rise(44.3, 11.1, 46, 240, 0.11);
rise(47, 8.4, 320, 1500, 0.04);
for (let at = 47.6; at < 55; at += 1.6) flap(at, 0.5, 0.3);
impact(55.4, 1.25);
impact(55.75, 1);
roar(55.3, 2.4, 1.2);
noise(55.4, 2.4, 40, 5200, 0.2, 0.04, 0.12);
fire(55.6, 2.2, 2.4);

// --- Morning (59-70.6). Birds, air through the window -------------------------
noise(59, 11.6, 300, 1600, 0.0085, 1.6, 1);
noise(59.6, 4.5, 900, 3000, 0.004, 2, 2, 0.6);
for (const [at, hz, pan] of [
  [59.7, 2550, 0.5],
  [59.95, 3090, 0.55],
  [61.2, 2140, 0.7],
  [61.36, 2630, 0.72],
  [62.9, 2720, 0.4],
  [63.8, 3300, 0.65],
  [64, 2900, 0.6],
  [66.3, 2550, 0.5],
  [66.55, 3090, 0.55],
  [68.4, 2140, 0.7],
  [69.6, 2720, 0.45],
  [69.8, 3150, 0.5],
]) {
  let phase = 0;
  mix(
    fx,
    at,
    make(0.139, (t) => {
      phase += (TAU * (hz + 480 * Math.sin(35 * t) + 96 * Math.sin(243 * t))) / RATE;
      return Math.sin(phase) * envelope(t, 0.139, 0.035, 0.1) * 0.045;
    }),
    pan,
  );
}
noise(64.7, 1.1, 260, 1500, 0.022, 0.5, 0.5); // the yawn and the blanket
noise(64.9, 0.5, 1500, 5000, 0.012, 0.1, 0.3);

// A warm G major for home, then the lessons.
chord(59.4, 6, [43, 55, 59, 62], 0.55, 2.2);
chord(65, 6, [38, 54, 57, 62], 0.65, 1.5);
for (const [at, note] of [
  [65.6, 74],
  [66.4, 78],
  [67.2, 81],
  [68.4, 79],
  [69.4, 74],
])
  bell(music, at, note, 0.09, -0.2, 2);
[
  [43, 55, 59, 62],
  [40, 55, 59, 64],
  [36, 55, 60, 64],
  [38, 54, 57, 62],
  [43, 55, 59, 62],
  [43, 59, 62, 67],
].forEach((notes, i) => {
  const at = 70.6 + i * 3;
  chord(at, 3.4, notes, 0.75, 0.7);
  [notes[1], notes[2], notes[3], notes[2], notes[1], notes[2], notes[3], notes[2]].forEach(
    (note, j) => bell(music, at + j * 0.375, note + 12, 0.048, (-1) ** j * 0.4, 1.1),
  );
});

// Lessons: wooden strikes in time with the sword, a bowl, then the light.
for (let at = 71.8; at < 76.4; at += 1.5) {
  const grain = wind(0.3, 900, 4000);
  mix(
    fx,
    at,
    make(
      0.3,
      (t, i) =>
        0.1 *
        (Math.sin(TAU * 420 * t) + 0.6 * Math.sin(TAU * 1130 * t) + grain[i]) *
        Math.exp(-t * 34),
    ),
    0.3,
  );
  noise(at - 0.2, 0.24, 700, 3200, 0.014, 0.16, 0.06, 0.2);
}
for (const at of [76.6, 79.6]) {
  bell(fx, at, 62, 0.09, 0, 3);
  bell(fx, at + 0.02, 69, 0.035, 0.2, 3);
}
noise(76.4, 5.8, 250, 900, 0.006, 1.5, 1.5);
rise(82.4, 2.6, 300, 900, 0.022);
for (let i = 0; i < 22; i++)
  bell(fx, 83 + i * 0.23, [74, 79, 83, 86, 91][i % 5], 0.028, Math.sin(i) * 0.7, 0.9);

/** A small room of feedback combs, enough to seat the stems together. */
function reverb(channel, wet, spread) {
  const tail = new Float32Array(SIZE);
  for (const [delay, feedback] of [
    [0.0297, 0.78],
    [0.0371, 0.76],
    [0.0411, 0.74],
    [0.0437, 0.72],
  ]) {
    const n = Math.round((delay + spread) * RATE);
    const line = new Float32Array(n);
    let low = 0;
    for (let i = 0; i < SIZE; i++) {
      const out = line[i % n];
      low += 0.45 * (out - low);
      line[i % n] = channel[i] + low * feedback;
      tail[i] += out;
    }
  }
  for (let i = 0; i < SIZE; i++) channel[i] += tail[i] * wet * 0.25;
}

function render(name, stem, wet) {
  stem.forEach((channel, c) => reverb(channel, wet, c * 0.0017));
  const data = new Float32Array(SIZE * 2);
  let peak = 0;
  for (let i = 0; i < SIZE; i++) {
    const t = i / RATE;
    // The one second after the flames is truly silent, reverb tails included.
    const hush = Math.max(clamp((SILENCE[0] - t) / 0.12), clamp((t - SILENCE[1]) / 0.1));
    const level = 0.86 * hush * envelope(t, LENGTH, 0.01, 0.6);
    for (let c = 0; c < 2; c++) {
      data[i * 2 + c] = Math.tanh(stem[c][i] * 1.45) * level;
      peak = Math.max(peak, Math.abs(data[i * 2 + c]));
    }
  }
  const result = spawnSync(
    process.env.FFMPEG ?? 'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'f32le',
      '-ar',
      String(RATE),
      '-ac',
      '2',
      '-i',
      '-',
      '-map_metadata',
      '-1',
      '-b:a',
      '96k',
      OUTPUT + name + '.mp3',
    ],
    { input: Buffer.from(data.buffer), stdio: ['pipe', 'inherit', 'inherit'] },
  );
  if (result.status !== 0) throw new Error('ffmpeg failed: ' + (result.error ?? result.status));
  console.log(name, 'peak', peak.toFixed(2));
}

render('prologue-score', music, 0.35);
render('prologue-effects', fx, 0.17);
