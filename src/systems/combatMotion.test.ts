import { describe, it, expect } from 'vitest';
import { PLAYER } from '../data/player';
import {
  attackPose,
  hitsSprite,
  releaseMs,
  dashFactor,
  stride,
  staggerFactor,
  arcHeight,
  rushLength,
} from './combatMotion';

describe('combat motion', () => {
  it('carries the same planted foot between four and eight step frames', () => {
    expect(stride(2, 4, 8)).toBe(4);
    expect(stride(6, 8, 4)).toBe(3);
    expect(stride(7, 8, 4)).toBeLessThan(4);
  });
  for (const ability of [false, true])
    it('syncs the release pose with the shot, then recovers ' + ability, () => {
      const release = releaseMs(ability);
      expect(attackPose(0, ability)).toBe(0);
      expect(attackPose(release - 1, ability)).toBe(1);
      expect(attackPose(release, ability)).toBe(2);
      expect(attackPose(PLAYER.attackRecoveryMs - 1, ability)).toBe(5);
      expect(attackPose(1000, ability)).toBe(5);
    });
  it('eases into a dodge, brakes and preserves its travel budget at different step sizes', () => {
    expect(dashFactor(0.2)).toBeGreaterThan(dashFactor(0.01));
    expect(dashFactor(0.2)).toBeGreaterThan(dashFactor(0.75));
    for (const steps of [5, 10, 20]) {
      let total = 0;
      for (let i = 0; i < steps; i++) total += dashFactor((i + 0.5) / steps) / steps;
      expect(total).toBeCloseTo(1, 1);
    }
    expect(dashFactor(1)).toBe(0);
  });
  it('decays recoil with elapsed time and lands the jump on the warning', () => {
    expect(staggerFactor(0)).toBe(1);
    expect(staggerFactor(0.5)).toBeLessThan(0.5);
    expect(staggerFactor(1)).toBe(0);
    expect([0, 0.5, 1].map(arcHeight)).toEqual([0, 42, 0]);
    expect(rushLength(240, 260)).toBeCloseTo(62.4);
  });
});

it('lets arrows strike a wolf above its feet without hitting empty corners or the air', () => {
  const feet = { left: 241, right: 259, top: 348, bottom: 357 };
  expect(hitsSprite({ x: 248, y: 342 }, 3, feet, 9)).toBe(true);
  expect(hitsSprite({ x: 248, y: 355 }, 3, feet, 9)).toBe(true);
  expect(hitsSprite({ x: 248, y: 335 }, 3, feet, 9)).toBe(false);
  expect(hitsSprite({ x: 238, y: 336 }, 3, feet, 9)).toBe(false);
});
