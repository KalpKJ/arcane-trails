import type { Vec2 } from '../utils/vector';

const TILE = 16;
/** Half the ground a body covers. The hero is 14 by 12; the rest is room to spare at corners. */
const HALF_WIDTH = 7.5;
const HALF_HEIGHT = 6.5;
const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

export interface Route {
  /** Where to head for right now: the target itself if the way is clear. */
  towards: Vec2;
  /** Walking distance to the target, in pixels. */
  distance: number;
  /** Nothing stands between here and the target. */
  clear: boolean;
}

/**
 * Finds the way round water, trees and rock to one target, usually the player. The whole map is
 * measured from the target once, each time it changes tile, and every creature reads the answer
 * off the same field. Pure logic, no Phaser.
 */
export class Pathfinder {
  private readonly field: Int32Array;
  private readonly queue: Int32Array;
  private measuredFrom = -1;

  constructor(
    private readonly width: number,
    private readonly height: number,
    /** Whether something can stand on a tile. */
    private readonly isOpen: (x: number, y: number) => boolean,
  ) {
    this.field = new Int32Array(width * height).fill(-1);
    this.queue = new Int32Array(width * height);
  }

  /** The way from one point to another, or null if there isn't one. */
  route(from: Vec2, to: Vec2): Route | null {
    this.measure(to);
    let at = this.nearest(from);
    if (at < 0) return null;
    const distance = this.field[at] * TILE;
    if (this.sees(from, to)) return { towards: to, distance, clear: true };
    // Walk the field downhill for as long as that tile can still be reached in a straight line,
    // so corners are cut and nothing moves in tile-sized steps.
    let towards = this.centre(at);
    for (let i = 0; i < 6; i++) {
      const next = this.downhill(at);
      if (next < 0) break;
      const centre = this.centre(next);
      // Nothing ahead in a straight line: square up on this tile first, then turn the corner.
      if (!this.sees(from, centre)) break;
      at = next;
      towards = centre;
    }
    return { towards, distance, clear: false };
  }

  /** Whether a body's whole footprint could go straight from one point to the other. */
  sees(from: Vec2, to: Vec2): boolean {
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 5));
    // From the first step on: where it is standing already is not in question.
    for (let i = 1; i <= steps; i++) {
      const x = from.x + (dx * i) / steps,
        y = from.y + (dy * i) / steps;
      for (const side of [-HALF_WIDTH, HALF_WIDTH])
        for (const end of [-HALF_HEIGHT, HALF_HEIGHT])
          if (!this.openAt(x + side, y + end)) return false;
    }
    return true;
  }

  private measure(to: Vec2): void {
    const start = this.standing(to);
    if (start === this.measuredFrom) return;
    this.measuredFrom = start;
    this.field.fill(-1);
    if (start < 0) return;
    let head = 0,
      tail = 0;
    this.field[start] = 0;
    this.queue[tail++] = start;
    while (head < tail) {
      const at = this.queue[head++];
      const x = at % this.width,
        y = Math.floor(at / this.width);
      for (const [dx, dy] of STEPS) {
        const next = this.index(x + dx, y + dy);
        if (next < 0 || this.field[next] >= 0 || !this.isOpen(x + dx, y + dy)) continue;
        this.field[next] = this.field[at] + 1;
        this.queue[tail++] = next;
      }
    }
  }

  private downhill(at: number): number {
    const x = at % this.width,
      y = Math.floor(at / this.width);
    for (const [dx, dy] of STEPS) {
      const next = this.index(x + dx, y + dy);
      if (next >= 0 && this.field[next] >= 0 && this.field[next] < this.field[at]) return next;
    }
    return -1;
  }

  /** The measured tile a point is on, or the best one beside it if it is over an edge. */
  private nearest(point: Vec2): number {
    return this.around(point, (i) => this.field[i] >= 0);
  }

  private standing(point: Vec2): number {
    return this.around(point, (i) => this.isOpen(i % this.width, Math.floor(i / this.width)));
  }

  private around(point: Vec2, wanted: (index: number) => boolean): number {
    const x = Math.floor(point.x / TILE),
      y = Math.floor(point.y / TILE);
    const own = this.index(x, y);
    if (own >= 0 && wanted(own)) return own;
    let best = -1,
      closest = Infinity;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const i = this.index(x + dx, y + dy);
        if (i < 0 || !wanted(i)) continue;
        const { x: cx, y: cy } = this.centre(i);
        const d = Math.hypot(cx - point.x, cy - point.y);
        if (d < closest) {
          closest = d;
          best = i;
        }
      }
    return best;
  }

  private openAt(x: number, y: number): boolean {
    const tx = Math.floor(x / TILE),
      ty = Math.floor(y / TILE);
    return this.index(tx, ty) >= 0 && this.isOpen(tx, ty);
  }

  private index(x: number, y: number): number {
    return x < 0 || y < 0 || x >= this.width || y >= this.height ? -1 : y * this.width + x;
  }

  private centre(index: number): Vec2 {
    return {
      x: (index % this.width) * TILE + TILE / 2,
      y: Math.floor(index / this.width) * TILE + TILE / 2,
    };
  }
}
