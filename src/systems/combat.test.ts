import { describe, expect, it } from 'vitest';
import { calculateDamage } from './combat';

describe('calculateDamage', () => {
  it('returns power when there is no defence', () => {
    expect(calculateDamage({ power: 5 })).toBe(5);
  });

  it('subtracts half of defence', () => {
    expect(calculateDamage({ power: 10, defense: 4 })).toBe(8);
  });

  it('applies the multiplier before defence', () => {
    expect(calculateDamage({ power: 4, multiplier: 1.5, defense: 2 })).toBe(5);
  });

  it('always deals at least 1 damage', () => {
    expect(calculateDamage({ power: 1, defense: 50 })).toBe(1);
  });
});
