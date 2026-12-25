import { GAME_HEIGHT as H, GAME_WIDTH as W } from '../../config';

export type Brush = CanvasRenderingContext2D;
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function ease(start: number, end: number, time: number) {
  const x = clamp((time - start) / (end - start));
  return x * x * (3 - 2 * x);
}

// Fixed particles, so a slow frame can jump to the right place in the shot.
export function random(seed: number) {
  const n = Math.sin(seed * 12.9898 + 19.41) * 43758.5453;
  return n - Math.floor(n);
}

export function surface(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingEnabled = false;
  return c;
}

/** A copy of `image` washed with one colour, for figures standing against the light. */
export function shaded(image: CanvasImageSource, width: number, height: number, wash: string) {
  const c = surface(width, height);
  c.drawImage(image, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = wash;
  c.fillRect(0, 0, width, height);
  return c.canvas;
}

/**
 * Doubles a picture for a close-up (the Scale2x rule). Corners are filled in from their
 * neighbours, so the outlines stay one pixel wide instead of turning into blocks.
 */
export function doubled(image: CanvasImageSource, x: number, y: number, w: number, h: number) {
  const small = surface(w, h);
  small.drawImage(image, x, y, w, h, 0, 0, w, h);
  const from = new Uint32Array(small.getImageData(0, 0, w, h).data.buffer);
  const large = surface(w * 2, h * 2);
  const pixels = large.createImageData(w * 2, h * 2);
  const to = new Uint32Array(pixels.data.buffer);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      const here = from[k];
      const up = j ? from[k - w] : here;
      const down = j < h - 1 ? from[k + w] : here;
      const left = i ? from[k - 1] : here;
      const right = i < w - 1 ? from[k + 1] : here;
      const corner = left !== right && up !== down;
      const o = j * 4 * w + i * 2;
      to[o] = corner && left === up ? left : here;
      to[o + 1] = corner && up === right ? right : here;
      to[o + 2 * w] = corner && left === down ? left : here;
      to[o + 2 * w + 1] = corner && down === right ? right : here;
    }
  large.putImageData(pixels, 0, 0);
  return large.canvas;
}

export function fill(c: Brush, colour: string, amount = 1) {
  if (amount <= 0) return;
  c.save();
  c.globalAlpha *= clamp(amount);
  c.fillStyle = colour;
  c.fillRect(-8, -40, W + 16, H + 80);
  c.restore();
}

export function glow(c: Brush, x: number, y: number, r: number, colour: string, strength: number) {
  if (strength <= 0) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= clamp(strength);
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(0.45, colour + '55');
  g.addColorStop(1, colour + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

/** Lets the light fall away from (x, y): untouched inside `near`, fully tinted past `far`. */
export function falloff(
  c: Brush,
  x: number,
  y: number,
  near: number,
  far: number,
  tint: string,
  mode: 'multiply' | 'saturation' = 'multiply',
) {
  c.save();
  c.globalCompositeOperation = mode;
  const g = c.createRadialGradient(x, y, near, x, y, far);
  // Multiplying by white changes nothing; desaturating is switched off with alpha instead.
  g.addColorStop(0, mode === 'multiply' ? '#ffffff' : tint + '00');
  g.addColorStop(1, tint);
  c.fillStyle = g;
  c.fillRect(-8, -40, W + 16, H + 80);
  c.restore();
}

/** Smoke lying between two layers, thickest at `floor`. */
export function haze(c: Brush, top: number, floor: number, colour: string, strength: number) {
  c.save();
  c.globalAlpha *= clamp(strength);
  const g = c.createLinearGradient(0, top, 0, floor);
  g.addColorStop(0, colour + '00');
  g.addColorStop(1, colour);
  c.fillStyle = g;
  c.fillRect(-8, top, W + 16, H + 40 - top);
  c.restore();
}

/** Frame number at `time`, from [seconds, frame] pairs, so a move can land on its sound. */
export function played(time: number, keys: readonly (readonly [number, number])[]) {
  if (time <= keys[0][0]) return Math.floor(keys[0][1]);
  for (let i = 1; i < keys.length; i++) {
    const [t0, f0] = keys[i - 1];
    const [t1, f1] = keys[i];
    if (time < t1) return Math.floor(f0 + ((f1 - f0) * (time - t0)) / (t1 - t0));
  }
  return Math.floor(keys[keys.length - 1][1]);
}

export function sparks(c: Brush, t: number, count: number, wind: number) {
  for (let i = 0; i < count; i++) {
    const depth = random(i);
    const rise = t * (30 + depth * 75) + random(i + 64) * 360;
    const y = 300 - (rise % 360);
    const x = ((random(i + 71) * 640 + wind * rise + 11 * Math.sin(t * 3 + i) + 6400) % 640) - 80;
    const size = depth > 0.87 ? 2 : 1;
    if (x < 0 || x > W || y < 0 || y > H) continue;
    if (size === 2) glow(c, x, y, 7, '#ff6416', 0.43);
    c.fillStyle = Math.sin(t * 7 + i) > 0.25 ? '#fff0ad' : '#ff8534';
    c.fillRect(Math.round(x), Math.round(y), size, size + 1);
  }
}
