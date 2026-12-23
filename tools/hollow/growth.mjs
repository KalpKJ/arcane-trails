// The things standing on the Hollow's floor and hanging from its roof. Four subjects only:
// the cave should feel empty and large, so anything that is not rock earns its place.
import { palette, seededRandom, strip as stripTo } from '../willowbrook/paint.mjs';

export const out = 'public/assets/hollow/';
const strip = (key, w, h, frames, draw) => stripTo(key, w, h, frames, draw, out);

const DARK = '#07060f';
const rock = palette('100d1a 191528 221d33 2c2640 383150 474069');
const damp = palette('13202f 1a2d40 243d52');
const bark = palette('1d1620 2b2029 3b2d36 4f3c47 63505a');

/**
 * A spike of wet rock. Lit on its upper-left like everything else in the game, and left dark
 * down the right side so it reads as round rather than as a flat triangle.
 */
function stalagmite(c, kind) {
  const random = seededRandom(41 + kind);
  const w = c.width,
    h = c.height;
  const base = h - 1;
  const tipX = Math.round(w / 2) + (kind ? -2 : 1);
  const halfAt = (y) => {
    // Fat at the foot, drawn in to the tip, with a slight belly.
    const a = (base - y) / (base - 3);
    return Math.max(0.6, (1 - a) * (w / 2 - 1) + Math.sin(a * 3) * 0.9);
  };
  for (let y = 3; y <= base; y++) {
    const half = halfAt(y);
    const cx = tipX + Math.round((1 - (base - y) / (base - 3)) * 0 + Math.sin(y / 7 + kind) * 0.8);
    const left = Math.round(cx - half),
      right = Math.round(cx + half);
    for (let x = left; x <= right; x++) {
      const across = (x - left) / Math.max(1, right - left);
      let band = across < 0.22 ? 4 : across < 0.45 ? 3 : across < 0.72 ? 2 : 1;
      if (random() < 0.16) band = Math.max(0, band - 1);
      c.set(x, y, rock[band]);
    }
    c.set(left, y, DARK);
    c.set(right, y, DARK);
    if (y > base - 4) c.rect(left, y, right - left + 1, 1, rock[0]);
  }
  // Wet highlight down the lit side, and the shadow it sits in.
  for (let y = 5; y < base - 3; y += 1 + Math.floor(random() * 3))
    c.set(tipX - Math.round(halfAt(y) * 0.55), y, rock[5]);
  c.rect(tipX - 1, 3, 2, 3, rock[3]);
  c.set(tipX, 2, rock[4]);
  c.ellipse(tipX, base, w / 2 - 1, 1.6, '#0b0914');
}

/** A boulder: a slab that has come off the roof at some point and stayed where it fell. */
function boulder(c, kind) {
  const random = seededRandom(97 + kind);
  const w = c.width,
    h = c.height;
  const cx = w / 2,
    base = h - 2;
  c.ellipse(cx, base + 1, w / 2 - 1, 2.2, '#0b0914');
  for (let y = 2; y <= base; y++) {
    const a = (y - 2) / (base - 2);
    const half = (w / 2 - 1) * Math.sqrt(Math.max(0, 1 - (a - 0.75) ** 2 / 0.78));
    const left = Math.round(cx - half),
      right = Math.round(cx + half);
    for (let x = left; x <= right; x++) {
      const across = (x - left) / Math.max(1, right - left);
      const top = 1 - a;
      let band = Math.round(1 + top * 2.4 + (1 - across) * 1.6);
      if (random() < 0.2) band = Math.max(0, band - 1);
      c.set(x, y, rock[Math.max(0, Math.min(5, band))]);
    }
    c.set(left, y, DARK);
    c.set(right, y, DARK);
  }
  // A split across the face, because an unbroken lump reads as a potato.
  const seam = Math.round(base * 0.55);
  for (let x = Math.round(cx - w / 4); x < cx + w / 4; x++)
    c.set(x, seam + Math.round(Math.sin(x / 3) * 1.2), rock[0]);
  if (kind) for (let i = 0; i < 5; i++) c.set(Math.round(cx - 3 + random() * 7), 3 + i, rock[5]);
}

/**
 * Whisperroot coming through the roof. Five frames of sway, so the shared breeze clock drives
 * it: nothing else in the cave moves, which is exactly why these do.
 */
function hangroot(c, frame) {
  const random = seededRandom(613);
  const w = c.width,
    h = c.height;
  const lean = (frame - 2) / 2;
  const top = Math.round(w / 2);
  c.rect(top - 3, 0, 7, 3, bark[1]);
  c.rect(top - 2, 0, 5, 2, bark[2]);
  for (const [spread, length, seed] of [
    [0, 1, 0],
    [-3.2, 0.74, 1],
    [3.0, 0.66, 2],
  ]) {
    const drop = Math.round((h - 3) * length);
    let x = top + spread * 0.3;
    for (let i = 0; i < drop; i++) {
      const a = i / drop;
      // The tip travels; the collar at the roof does not.
      x += (lean * a * 1.5 + spread * 0.04 + Math.sin(i / 6 + seed * 2) * 0.16) / 2.4;
      const y = 2 + i;
      const u = Math.round(x);
      const tone = bark[Math.min(4, 1 + Math.floor(a * 3))];
      c.set(u, y, tone);
      if (a < 0.6) c.set(u + 1, y, bark[Math.min(4, 2 + Math.floor(a * 2))]);
      if (random() < 0.09) c.set(u - 1, y, bark[0]);
      // A bead of water on the way down.
      if (a > 0.5 && random() < 0.035) c.set(u, y, damp[2]);
    }
  }
}

/** A drop of water, falling and landing. Six frames: five of fall, one of the ring it leaves. */
function drip(c, frame) {
  const w = c.width,
    h = c.height;
  const x = Math.round(w / 2);
  if (frame === 5) {
    c.rect(x - 2, h - 2, 5, 1, damp[1]);
    c.set(x - 3, h - 2, damp[0]);
    c.set(x + 3, h - 2, damp[0]);
    c.set(x, h - 3, damp[2]);
    return;
  }
  // Accelerating, and stretching as it goes.
  const a = frame / 4;
  const y = Math.round(a * a * (h - 5)) + 1;
  const tail = 1 + Math.round(a * 3);
  c.rect(x, y, 1, tail, damp[1]);
  c.set(x, y + tail, damp[2]);
  c.set(x, y, damp[0]);
}

const ward = palette('3d1d78 5429a4 7040cc 8f62ea b48cff dcc8ff');

/**
 * One 16px slice of the ward across the throat, floor to roof. The old one was a flat
 * translucent square the height of a doorstep, which read as a stain on the floor rather
 * than as the thing stopping you. This one has a lit frame top and bottom, a weave that
 * drifts across the frames, and enough body to look like it would hurt.
 */
function barrier(c, frame) {
  const w = c.width,
    h = c.height;
  const drift = frame * 3.2;
  for (let y = 0; y < h; y++) {
    // Thinnest in the middle, braced at the floor and the roof.
    const grip = Math.min(1, Math.min(y, h - 1 - y) / 7);
    for (let x = 0; x < w; x++) {
      const weave =
        Math.sin((x + drift) / 2.3 + y / 5.1) + Math.sin((y - drift) / 3.7 - x / 4.3) * 0.7;
      let band = 1 + Math.round((weave + 1.4) * 1.1 - grip * 1.4);
      if (band < 0) continue;
      c.set(x, y, ward[Math.min(5, band)] + (grip > 0.8 ? 'b4' : 'd8'));
    }
  }
  // The anchors it is strung between.
  for (const y of [0, h - 3]) {
    c.rect(0, y, w, 3, ward[1] + 'f0');
    c.rect(0, y === 0 ? 0 : h - 1, w, 1, '#d9c6ff');
    for (let x = (frame + 1) % 4; x < w; x += 4) c.set(x, y + 1, '#e8dcff');
  }
}

/**
 * A lock on the ward, one per lumen crystal. Dark while its crystal sleeps, so the player can
 * count what is left to do from the thing in their way rather than from a menu.
 */
function rune(c, frame) {
  const lit = frame === 1;
  const body = lit ? '#9fe8ff' : '#3a3a5c';
  const core = lit ? '#eafcff' : '#23233c';
  const rim = lit ? '#4a86c4' : '#0d0c1c';
  const w = c.width,
    h = c.height;
  const cx = (w - 1) / 2,
    cy = (h - 1) / 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      // A diamond, which reads at this size where a circle does not.
      const d = Math.abs(x - cx) / cx + Math.abs(y - cy) / cy;
      if (d > 1.02) continue;
      c.set(x, y, d > 0.74 ? rim : d > 0.4 ? body : core);
    }
  c.set(Math.round(cx), 1, lit ? '#ffffff' : rim);
  c.set(Math.round(cx), h - 2, rim);
}

/** An iron bowl on a stone foot. Frame 0 is cold; the other three are the flame. */
function brazier(c, frame) {
  c.ellipse(8, 20, 6, 1.8, '#0b0914');
  c.rect(6, 15, 4, 5, rock[2]);
  c.rect(6, 15, 1, 5, rock[4]);
  c.rect(4, 19, 8, 2, rock[1]);
  c.rect(2, 11, 12, 2, rock[5]);
  c.rect(3, 13, 10, 2, rock[3]);
  c.rect(2, 11, 12, 1, '#6a618c');
  if (!frame) {
    c.rect(5, 10, 6, 1, bark[1]);
    c.set(7, 9, bark[2]);
    return;
  }
  const lean = frame - 2;
  c.ellipse(8, 9, 4.5, 2.5, '#2f8f86');
  for (let y = 0; y < 8; y++) {
    const half = Math.max(0, Math.round(3 - y * 0.45));
    const x = 8 + Math.round((lean * y) / 5);
    c.rect(x - half, 9 - y, half * 2 + 1, 1, y < 3 ? '#4fd6c4' : '#2f8f86');
  }
  c.rect(7, 7, 2, 3, '#c8fff0');
}

export function growth() {
  strip('brazier', 16, 22, 4, brazier);
  for (const kind of [0, 1]) strip('stalagmite' + kind, 20, 30, 1, (c) => stalagmite(c, kind));
  for (const kind of [0, 1]) strip('boulder' + kind, 24, 19, 1, (c) => boulder(c, kind));
  strip('hangroot', 20, 34, 5, hangroot);
  strip('drip', 7, 28, 6, drip);
  strip('barrier', 16, 40, 5, barrier);
  strip('rune', 13, 15, 2, rune);
}
