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

export function surface(width: number = W, height: number = H) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  return c;
}

export function fill(c: Brush, colour: string, amount = 1) {
  c.save();
  c.globalAlpha *= clamp(amount);
  c.fillStyle = colour;
  c.fillRect(0, 0, W, H);
  c.restore();
}

export function glow(c: Brush, x: number, y: number, r: number, colour: string, strength: number) {
  if (strength <= 0) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= clamp(strength);
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, colour + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

export function pivot(c: Brush, x: number, y: number, angle: number, scale = 1) {
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  c.translate(-x, -y);
}

// A tile of turbulent noise. Two currents at different speeds deform the flame
// fronts. Quantise to a handful of colours to keep the edges on the pixel grid.
function turbulence() {
  const tile = new Float32Array(256 * 256);
  const at = (x: number, y: number) => ((y & 255) << 8) + (x & 255);
  for (let step = 64; step >= 1; step /= 2) {
    const weight = Math.pow(step / 64, 0.72);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const l = x - (x % step),
          top = y - (y % step);
        const u = ease(0, step, x - l),
          v = ease(0, step, y - top);
        const row = (j: number) => (1 - u) * random(at(l, j)) + u * random(at(l + step, j));
        tile[at(x, y)] += weight * ((1 - v) * row(top) + v * row(top + step) - 0.5);
      }
  }
  return tile;
}

export class Fire {
  private noise = turbulence();
  private ctx = surface();
  private pixels = this.ctx.createImageData(W, H);
  private data = new Uint32Array(this.pixels.data.buffer);
  private colours = [
    0x37132b, 0x672135, 0x9c3031, 0xd94624, 0xfa7525, 0xffad43, 0xffde7b, 0xfff5bc, 0xfffee6,
  ].map((rgb) => {
    const colour = new Uint8Array([rgb >> 16, rgb >> 8, rgb, 255]);
    return new Uint32Array(colour.buffer)[0];
  });

  // height is measured from the bottom. Only draw the part above the sill.
  draw(c: Brush, t: number, x: number, y: number, w: number, h: number, height: number, wind = 0) {
    const a = Math.floor(t * 83),
      b = Math.floor(t * 138);
    const noise = this.noise;
    for (let j = 0; j < h; j++) {
      const drift = Math.floor(wind * (h - j) + Math.sin(j / 14 + t * 7) * 4);
      const row = ((j + a) & 255) << 8,
        fine = ((j * 2 + b) & 255) << 8;
      const base = height + (j / h - 1) * 1.35;
      for (let i = 0; i < w; i++) {
        const roll = noise[row + (((i >> 1) + drift) & 255)];
        const v =
          base +
          noise[row + ((i + drift + Math.floor(roll * 29)) & 255)] * 0.57 +
          noise[fine + ((i * 3 + drift) & 255)] * 0.24 +
          roll * 0.23;
        let colour = v < 0 ? 0 : this.colours[Math.min(8, Math.floor(v * 8))];
        if (w < W && colour) {
          // Taper local fires where they meet the bark.
          const edge =
            clamp((Math.min(i, w - 1 - i) / w) * 4) * clamp((Math.min(j, h - 1 - j) / h) * 3.8);
          colour = (colour & 0xffffff) | (Math.round(edge * 255) << 24);
        }
        this.data[j * W + i] = colour;
      }
    }
    this.ctx.putImageData(this.pixels, 0, 0, 0, 0, w, h);
    c.drawImage(this.ctx.canvas, 0, 0, w, h, x, y, w, h);
  }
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
