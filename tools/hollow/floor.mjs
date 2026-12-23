// Paint Whisperroot Hollow from the authored map. No tile or collider is rewritten: the .tmj
// still owns where the rock is, and this only decides what that rock looks like.
//
// The cave used to be flat fill with a scatter of blobs on top. What was missing was depth,
// so most of the work here is in two places: the front face of every wall, which is the only
// part of the rock the player sees, and the shadow the rock casts onto the floor beside it.
import { readFileSync } from 'node:fs';
import { Brush, palette, seededRandom } from '../willowbrook/paint.mjs';

// Tiled global ids (index + 1).
const MOSS = 18,
  WALL = 19,
  FACE = 20,
  MOUTH = 22,
  CRACKED = 23;

export const hollowMap = () =>
  JSON.parse(readFileSync('public/assets/maps/whisperroot-hollow.tmj', 'utf8'));

/** Where the Mire Heart sits. Its roots are painted outward from here. */
const HEART = { x: 18 * 16 + 8, y: 11 * 16 + 8 };

const stone = palette('1a1727 211d31 28243b 2f2b46 373152 403a5e');
const faceRock = palette('0e0c18 151222 1c1830 241f3c 2d2748 37304f');
const wet = palette('15243a 1b3049 213d58 2a4d66');
const moss = palette('1b3330 24423c 2e5248 3c6457');
const root = palette('241a24 33232e 44303a 573f48');
const VOID = '#07060f';
/** Keep a palette index inside the ramp. */
const clamp = (v, max) => Math.max(0, Math.min(max, v));

/**
 * A pixel-level distance transform: for every pixel, how far to the nearest solid rock.
 * Two chamfer passes, which is plenty for a shadow that fades out over ten pixels.
 */
function distanceToRock(solid, W, H) {
  const far = 1e5;
  const d = new Float32Array(W * H);
  for (let i = 0; i < d.length; i++) d[i] = solid[i] ? 0 : far;
  const step = (i, j, cost) => {
    const v = d[j] + cost;
    if (v < d[i]) d[i] = v;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x > 0) step(i, i - 1, 1);
      if (y > 0) step(i, i - W, 1);
      if (x > 0 && y > 0) step(i, i - W - 1, 1.414);
      if (x < W - 1 && y > 0) step(i, i - W + 1, 1.414);
    }
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (x < W - 1) step(i, i + 1, 1);
      if (y < H - 1) step(i, i + W, 1);
      if (x < W - 1 && y < H - 1) step(i, i + W + 1, 1.414);
      if (x > 0 && y < H - 1) step(i, i + W - 1, 1.414);
    }
  return d;
}

export function floor(map) {
  const { width, height } = map;
  const layer = (name) => map.layers.find((l) => l.name === name);
  const ground = layer('Ground').data,
    walls = layer('Obstacles').data;
  const random = seededRandom(7703);
  const n = (k) => Math.floor(random() * k);
  const c = new Brush(width * 16, height * 16);
  const W = c.width,
    H = c.height;

  const tile = (tx, ty) => walls[ty * width + tx] ?? WALL;
  const rock = (tx, ty) => {
    const t = tile(tx, ty);
    return t === WALL || t === FACE;
  };

  // Rock at pixel resolution, for the contact shadow below.
  const solid = new Uint8Array(W * H);
  for (let ty = 0; ty < height; ty++)
    for (let tx = 0; tx < width; tx++) {
      if (!rock(tx, ty)) continue;
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) solid[(ty * 16 + y) * W + tx * 16 + x] = 1;
    }
  const toRock = distanceToRock(solid, W, H);
  // ...and the same the other way, so the rock knows where its own exposed edges are.
  const inverse = new Uint8Array(W * H);
  for (let i = 0; i < solid.length; i++) inverse[i] = solid[i] ? 0 : 1;
  const toOpen = distanceToRock(inverse, W, H);

  const grain = (x, y) =>
    Math.sin(x / 13 + y / 17) * 0.6 +
    Math.sin(y / 7 - x / 23) * 0.3 +
    Math.cos(x / 4 + y / 5) * 0.2;
  // Where water gathers: a slow field, so pools sit in the dips rather than everywhere.
  const damp = (x, y) => Math.sin(x / 37 - y / 29) + Math.cos(y / 23 + x / 41) * 0.7;

  /**
   * A tile property, read as a smooth field rather than a 16px block. Painting straight from
   * the tile grid tiled the floor in flat squares with visible seams; reading it between the
   * tile centres lets a patch of moss feather out across its neighbours.
   */
  const weights = (want) => {
    const w = new Float32Array(width * height);
    for (let i = 0; i < w.length; i++) w[i] = ground[i] === want ? 1 : 0;
    return (px, py) => {
      const fx = Math.max(0, Math.min(width - 1.001, (px - 8) / 16));
      const fy = Math.max(0, Math.min(height - 1.001, (py - 8) / 16));
      const x0 = Math.floor(fx),
        y0 = Math.floor(fy);
      const ax = fx - x0,
        ay = fy - y0;
      const at = (x, y) => w[y * width + x] ?? 0;
      return (
        at(x0, y0) * (1 - ax) * (1 - ay) +
        at(x0 + 1, y0) * ax * (1 - ay) +
        at(x0, y0 + 1) * (1 - ax) * ay +
        at(x0 + 1, y0 + 1) * ax * ay
      );
    };
  };
  const mossAt = weights(MOSS),
    crackAt = weights(CRACKED);

  // --- The floor and the rock -------------------------------------------------------------
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const tx = px >> 4,
        ty = py >> 4;
      const here = tile(tx, ty);
      if (here === WALL) {
        // Rock the player never sees into, except at its edges. A side wall drawn as flat
        // black cut the room out like paper; a couple of lit pixels make it stone again.
        const edge = toOpen[py * W + px];
        if (edge <= 1.5) c.set(px, py, grain(px, py) > 0 ? faceRock[4] : faceRock[3]);
        else if (edge <= 3.2) c.set(px, py, faceRock[grain(px, py) > 0.4 ? 2 : 1]);
        else c.set(px, py, grain(px, py) > 0.75 ? '#0a0814' : VOID);
        continue;
      }
      if (here === FACE) {
        paintFace(c, px, py, tx, ty, grain, n);
        continue;
      }
      const lift = grain(px, py);
      // Broken ground is darker and rougher; the grain is what makes it look chipped.
      const broken = crackAt(px, py);
      let shade = stone[clamp(2 + Math.round(lift * 2 - broken * 1.2), 5)];
      // Feather the moss in with the grain, so its edge breaks up instead of ruling a square.
      const green = mossAt(px, py) + lift * 0.28 + (random() - 0.5) * 0.22;
      if (green > 0.46) shade = moss[clamp(1 + Math.round((green - 0.46) * 3 + lift), 3)];
      const pool = damp(px, py) + mossAt(px, py) * 0.35;
      if (pool > 1.12 && ground[ty * width + tx] !== MOUTH) {
        const deep = pool - 1.12;
        shade = wet[clamp(Math.round(deep * 3 + lift), 3)];
        // A pale rim where the water laps the stone, which is what makes it read as water.
        if (deep < 0.1) shade = '#39566b';
      }
      c.set(px, py, shade);
      // Scree: loose chips of the roof, thickest on the broken ground.
      if (random() < 0.006 + broken * 0.02) {
        c.set(px, py, stone[clamp(4 + Math.round(lift), 5)]);
        c.set(px + 1, py, stone[0]);
      }
    }
  }

  // --- The shadow the rock casts on the floor beside it -------------------------------------
  // Flat cave floors read as paper. This is what puts the walls in front of the ground.
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const i = py * W + px;
      if (solid[i]) continue;
      const d = toRock[i];
      if (d > 11) continue;
      const strength = (1 - d / 11) ** 2;
      if (strength < 0.06) continue;
      const step = Math.min(5, Math.round(strength * 7));
      if (step <= 0) continue;
      // Darken by stepping down the stone ramp rather than blending, to stay in palette.
      const dark = ['#141120', '#100e1a', '#0d0b16', '#0a0814', '#08070f'][step - 1];
      if (random() < 0.82 || strength > 0.55) c.set(px, py, dark);
    }
  }

  // --- The Mire Heart's roots, reaching out across its arena --------------------------------
  // They say whose room this is before anything moves, and they thin out down the throat.
  const veins = 13;
  for (let i = 0; i < veins; i++) {
    const angle = (i / veins) * Math.PI * 2 + random() * 0.4;
    vein(c, HEART.x, HEART.y, angle, 70 + n(130), random, (x, y) => !rock(x >> 4, y >> 4));
  }
  for (const [x, y, a] of [
    [288, 250, Math.PI / 2],
    [296, 262, Math.PI / 2 + 0.3],
    [284, 270, Math.PI / 2 - 0.25],
  ]) {
    vein(c, x, y, a, 90 + n(50), random, (u, v) => !rock(u >> 4, v >> 4));
  }

  // --- Daylight at the cave mouth -----------------------------------------------------------
  const mouth = [];
  for (let tx = 0; tx < width; tx++)
    if (ground[(height - 1) * width + tx] === MOUTH) mouth.push(tx * 16 + 8);
  if (mouth.length) {
    const mx = (mouth[0] + mouth[mouth.length - 1]) / 2;
    for (let py = H - 80; py < H; py++)
      for (let px = Math.round(mx) - 60; px < mx + 60; px++) {
        if (rock(px >> 4, py >> 4)) continue;
        const fade = (1 - (H - py) / 80) * (1 - Math.abs(px - mx) / 60);
        if (fade <= 0) continue;
        if (random() < fade * 0.55) c.set(px, py, fade > 0.6 ? '#4a4a5e' : '#34323f');
      }
  }
  return c;
}

/**
 * The front of a wall. Striated rock, lit along the top where whatever light there is skims
 * it, and deepening to black at the foot. This face is the cave's whole silhouette.
 */
function paintFace(c, px, py, tx, ty, grain, n) {
  const row = py & 15;
  const lift = grain(px, py);
  // A seeded wobble per column, so the top edge of the rock is not a ruled line.
  const crest = 1 + Math.round(Math.abs(Math.sin(px / 5.3) + Math.sin(px / 2.1) * 0.5) * 2);
  if (row < crest) {
    c.set(px, py, grain(px, py) > 0.6 ? '#0a0814' : '#07060f');
    return;
  }
  if (row < crest + 2) {
    // The rim catch: the brightest thing in the rock, and what makes an edge read as an edge.
    c.set(px, py, lift > 0.1 ? '#4b4468' : '#3a3455');
    return;
  }
  const depth = (row - crest - 2) / (14 - crest);
  let band = Math.max(0, Math.min(5, Math.round(4 - depth * 4 + lift * 1.3)));
  // Vertical seams, a handful per wall, that break the horizontal banding.
  if (Math.abs(Math.sin(px / 3.7 + ty)) > 0.985) band = Math.max(0, band - 2);
  c.set(px, py, faceRock[band]);
  if (row >= 14) c.set(px, py, '#07060f');
  if (row === crest + 2 && n(7) === 0) c.set(px, py, '#554d73');
}

/** A root: a dark wandering line with a thin wet highlight along one side. */
function vein(c, x, y, angle, length, random, free) {
  let cx = x,
    cy = y,
    a = angle;
  for (let i = 0; i < length; i++) {
    a += (random() - 0.5) * 0.34;
    cx += Math.cos(a);
    cy += Math.sin(a);
    const u = Math.round(cx),
      v = Math.round(cy);
    if (!free(u, v)) return;
    const thick = i < length * 0.55 ? 2 : 1;
    const tone = root[Math.min(3, Math.floor((i / length) * 3))];
    c.rect(u, v, thick, thick, tone);
    if (random() < 0.3) c.set(u, v - 1, '#5d4452');
    // The guild's light is still in them somewhere, very faintly.
    if (random() < 0.045) c.set(u + 1, v, '#2f6f68');
  }
}
