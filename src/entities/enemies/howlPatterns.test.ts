import { describe, expect, it } from 'vitest';
import { CLAW_ARC, HOWL_GAP, crossed, insideArc } from './howlPatterns';

describe('Ashen Howl attack geometry', () => {
  const origin = { x: 200, y: 160 };

  it('sweeps across the angle wrap without striking behind the claws', () => {
    expect(insideArc(origin, { x: 150, y: 161 }, -Math.PI + 0.03, CLAW_ARC)).toBe(true);
    expect(insideArc(origin, { x: 250, y: 161 }, -Math.PI + 0.03, CLAW_ARC)).toBe(false);
  });

  it('leaves a safe wedge in the howl on either side of the gap centre', () => {
    for (const side of [-1, 1]) {
      expect(insideArc(origin, { x: 200 + side * 15, y: 230 }, Math.PI / 2, HOWL_GAP)).toBe(true);
      expect(insideArc(origin, { x: 200 + side * 65, y: 230 }, Math.PI / 2, HOWL_GAP)).toBe(false);
    }
  });

  it('hits between frames from either side and respects the edge of the wave', () => {
    expect(crossed(90, 142, 120, 6)).toBe(true);
    expect(crossed(142, 90, 120, 6)).toBe(true);
    expect(crossed(142, 90, 84, 6)).toBe(true);
    expect(crossed(90, 142, 149, 6)).toBe(false);
  });
});
