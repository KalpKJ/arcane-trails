import { describe, expect, it } from 'vitest';
import { Mana } from './Meter';

describe('Mana', () => {
  it('spends only when there is enough', () => {
    const mana = new Mana(20);
    expect(mana.trySpend(15)).toBe(true);
    expect(mana.current).toBe(5);
    expect(mana.trySpend(6)).toBe(false);
    expect(mana.current).toBe(5);
  });

  it('accumulates fractional regeneration', () => {
    const mana = new Mana(20);
    mana.trySpend(10);
    // 4 per second for 3 frames of 100 ms = 1.2
    for (let i = 0; i < 3; i++) mana.regenerate(4, 100);
    expect(mana.current).toBe(11);
    expect(mana.canAfford(11.2)).toBe(true);
  });

  it('raises the current value when the max goes up and clamps when it goes down', () => {
    const mana = new Mana(20);
    mana.trySpend(10);
    mana.setMax(26);
    expect(mana.current).toBe(16);
    mana.setMax(12);
    expect(mana.current).toBe(12);
  });

  it('never regenerates above max', () => {
    const mana = new Mana(10);
    mana.regenerate(100, 1000);
    expect(mana.current).toBe(10);
  });
});
