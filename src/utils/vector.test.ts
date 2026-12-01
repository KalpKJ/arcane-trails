import { describe, expect, it } from 'vitest';
import { directionFromVector, normalize, vectorFromDirection } from './vector';

describe('normalize', () => {
  it('returns a unit vector', () => {
    const v = normalize({ x: 3, y: 4 });
    expect(v.x).toBeCloseTo(0.6);
    expect(v.y).toBeCloseTo(0.8);
  });

  it('keeps diagonal movement the same speed as straight movement', () => {
    const v = normalize({ x: 1, y: 1 });
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(1);
  });

  it('returns zero for a zero vector', () => {
    expect(normalize({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
  });
});

describe('directionFromVector', () => {
  it('picks the dominant axis', () => {
    expect(directionFromVector({ x: 0.2, y: 1 })).toBe('down');
    expect(directionFromVector({ x: -1, y: 0.3 })).toBe('left');
    expect(directionFromVector({ x: 0, y: -1 })).toBe('up');
  });

  it('faces sideways on exact diagonals', () => {
    expect(directionFromVector({ x: 1, y: 1 })).toBe('right');
  });

  it('uses the fallback for a zero vector', () => {
    expect(directionFromVector({ x: 0, y: 0 }, 'up')).toBe('up');
  });

  it('round-trips with vectorFromDirection', () => {
    for (const d of ['down', 'left', 'right', 'up'] as const) {
      expect(directionFromVector(vectorFromDirection(d))).toBe(d);
    }
  });
});
