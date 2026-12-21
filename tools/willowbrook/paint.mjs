import { PixelCanvas, seededRandom } from '../lib/pixel-canvas.mjs';

export { seededRandom };
export const out = 'public/assets/willowbrook/';
export const palette = (s) => s.split(' ').map((t) => '#' + t);
export const ink = '#302332';
export class Brush extends PixelCanvas {
  box(x, y, w, h, col, edge = ink) {
    this.rect(x, y, w, h, edge);
    this.rect(x + 1, y + 1, w - 2, h - 2, col);
  }
  line(x, y, u, v, col, size = 1) {
    const n = Math.max(1, Math.abs(u - x), Math.abs(v - y));
    for (let i = 0; i <= n; i++)
      this.rect(
        Math.round(x + ((u - x) * i) / n),
        Math.round(y + ((v - y) * i) / n),
        size,
        size,
        col,
      );
  }
  flower(x, y, col) {
    this.rect(x - 1, y, 3, 1, col);
    this.rect(x, y - 1, 1, 3, col);
    this.set(x, y, '#ffcf54');
  }
}
export function strip(key, w, h, frames, draw, dir = out) {
  const image = new Brush(w * frames, h);
  for (let i = 0; i < frames; i++) {
    const c = new Brush(w, h);
    draw(c, i);
    for (let row = 0; row < h; row++) {
      const offset = row * w * 4;
      image.png.data.set(c.png.data.subarray(offset, offset + w * 4), (row * frames + i) * w * 4);
    }
  }
  image.save(dir + key + '.png');
}
