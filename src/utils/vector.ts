/** Small vector helpers that don't depend on Phaser, so they can be unit tested. */

export interface Vec2 {
  x: number;
  y: number;
}

export type Direction = 'down' | 'left' | 'right' | 'up';

/** Returns a unit-length copy of `v`, or (0, 0) for a zero vector. */
export function normalize(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.y);
  return length === 0 ? { x: 0, y: 0 } : { x: v.x / length, y: v.y / length };
}

/** Straight-line distance between two points. */
export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The 4-way facing that best matches a vector. Horizontal wins ties so diagonals look sideways. */
export function directionFromVector(v: Vec2, fallback: Direction = 'down'): Direction {
  if (v.x === 0 && v.y === 0) return fallback;
  if (Math.abs(v.x) >= Math.abs(v.y)) return v.x < 0 ? 'left' : 'right';
  return v.y < 0 ? 'up' : 'down';
}

export function vectorFromDirection(direction: Direction): Vec2 {
  switch (direction) {
    case 'down':
      return { x: 0, y: 1 };
    case 'up':
      return { x: 0, y: -1 };
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
  }
}
