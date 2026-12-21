// Tiny helper for drawing placeholder pixel art into PNG files.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

/** Deterministic PRNG so regenerated art is identical between runs. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A painted map sets millions of pixels from a few dozen colours, so each is parsed once. */
const parsed = new Map();

function parseHex(hex) {
  const known = parsed.get(hex);
  if (known) return known;
  const value = hex.replace('#', '');
  const rgba = [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
    value.length === 8 ? parseInt(value.slice(6, 8), 16) : 255,
  ];
  parsed.set(hex, rgba);
  return rgba;
}

export class PixelCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.png = new PNG({ width, height });
    this.png.data.fill(0);
  }

  set(x, y, color) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || !color) return;
    const [r, g, b, a] = parseHex(color);
    const i = (this.width * y + x) * 4;
    this.png.data[i] = r;
    this.png.data[i + 1] = g;
    this.png.data[i + 2] = b;
    this.png.data[i + 3] = a;
  }

  rect(x, y, w, h, color) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, color);
  }

  /** Filled ellipse centred at (cx, cy) with radii rx, ry. */
  ellipse(cx, cy, rx, ry, color) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, color);
      }
    }
  }

  /**
   * Draw a sprite from rows of characters. Each character maps to a colour in `palette`;
   * '.' or a missing key is transparent. `flip` mirrors horizontally.
   */
  pattern(x, y, rows, palette, flip = false) {
    rows.forEach((row, dy) => {
      [...row].forEach((ch, dx) => {
        const px = flip ? x + row.length - 1 - dx : x + dx;
        this.set(px, y + dy, palette[ch]);
      });
    });
  }

  save(file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, PNG.sync.write(this.png));
    console.log(`wrote ${path.relative(process.cwd(), file)}`);
  }
}
