import { describe, expect, it } from 'vitest';
import { Health } from './Health';

describe('Health', () => {
  it('starts full', () => {
    const h = new Health(30);
    expect(h.current).toBe(30);
    expect(h.ratio).toBe(1);
    expect(h.isDead).toBe(false);
  });

  it('never drops below zero and reports damage actually dealt', () => {
    const h = new Health(10);
    expect(h.damage(4)).toBe(4);
    expect(h.damage(100)).toBe(6);
    expect(h.current).toBe(0);
    expect(h.isDead).toBe(true);
  });

  it('ignores negative damage', () => {
    const h = new Health(10);
    expect(h.damage(-5)).toBe(0);
    expect(h.current).toBe(10);
  });

  it('never heals above max', () => {
    const h = new Health(10);
    h.damage(3);
    expect(h.heal(50)).toBe(3);
    expect(h.current).toBe(10);
  });

  it('resets to full', () => {
    const h = new Health(10);
    h.damage(10);
    h.reset();
    expect(h.current).toBe(10);
  });

  it('rejects a non-positive max', () => {
    expect(() => new Health(0)).toThrow();
  });
});
