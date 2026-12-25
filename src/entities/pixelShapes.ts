import type Phaser from 'phaser';

/** One colour of a painted shape. Neighbours that share an ink are drawn as one strip. */
export interface Ink {
  colour: number;
  alpha: number;
}

/**
 * Paints a shape a whole world pixel at a time, so shadows and warnings sit on the same grid as
 * the art. `shade` is asked about every pixel within `rx` by `ry` of the centre, by its offset.
 */
export function paint(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  shade: (dx: number, dy: number) => Ink | null,
): void {
  const x0 = Math.round(cx);
  const y0 = Math.round(cy);
  const w = Math.ceil(rx);
  const h = Math.ceil(ry);
  // Skip whatever is off screen. A boss's wave is wider than the view.
  const { left, right, top, bottom } = g.scene.cameras.main.worldView;
  const from = Math.max(-w, Math.floor(left) - x0);
  const to = Math.min(w, Math.ceil(right) - x0);
  for (
    let dy = Math.max(-h, Math.floor(top) - y0);
    dy < Math.min(h, Math.ceil(bottom) - y0);
    dy++
  ) {
    let ink: Ink | null = null;
    let start = from;
    for (let dx = from; dx <= to; dx++) {
      const next = dx < to ? shade(dx + 0.5, dy + 0.5) : null;
      if (next === ink) continue;
      if (ink) g.fillStyle(ink.colour, ink.alpha).fillRect(x0 + start, y0 + dy, dx - start, 1);
      ink = next;
      start = dx;
    }
  }
}

/** A flat pool of shadow with a darker core under the feet. */
export function shadow(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  width: number,
  colour: number,
  alpha: number,
): void {
  const rx = width / 2;
  const ry = Math.max(2, width * 0.16);
  const pool = { colour, alpha };
  const core = { colour, alpha: Math.min(1, alpha * 1.6) };
  paint(g, cx, cy, rx, ry, (dx, dy) => {
    const d = (dx / rx) ** 2 + (dy / ry) ** 2;
    return d > 1 ? null : d > 0.42 ? pool : core;
  });
}
