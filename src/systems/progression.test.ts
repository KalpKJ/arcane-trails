import { describe, expect, it } from 'vitest';
import { MAX_LEVEL, Progression, xpForNextLevel } from './progression';

describe('xpForNextLevel', () => {
  it('increases with level', () => {
    expect(xpForNextLevel(1)).toBe(10);
    expect(xpForNextLevel(2)).toBeGreaterThan(xpForNextLevel(1));
  });

  it('is infinite at max level', () => {
    expect(xpForNextLevel(MAX_LEVEL)).toBe(Infinity);
  });
});

describe('Progression', () => {
  it('starts at level 1 with no XP', () => {
    const p = new Progression();
    expect(p.level).toBe(1);
    expect(p.xp).toBe(0);
  });

  it('levels up and carries over extra XP', () => {
    const p = new Progression();
    expect(p.addXp(12)).toBe(1);
    expect(p.level).toBe(2);
    expect(p.xp).toBe(2);
  });

  it('can gain several levels at once', () => {
    const p = new Progression();
    const needed = xpForNextLevel(1) + xpForNextLevel(2) + xpForNextLevel(3);
    expect(p.addXp(needed)).toBe(3);
    expect(p.level).toBe(4);
  });

  it('stops at max level', () => {
    const p = new Progression();
    p.addXp(1_000_000);
    expect(p.level).toBe(MAX_LEVEL);
    expect(p.ratio).toBe(1);
    expect(p.addXp(100)).toBe(0);
  });

  it('ignores zero and negative XP', () => {
    const p = new Progression();
    expect(p.addXp(-5)).toBe(0);
    expect(p.xp).toBe(0);
  });
});
