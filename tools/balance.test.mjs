import { describe, expect, it } from 'vitest';
import { ARCANIST, HUNTER } from '../src/data/classes';
import { ENEMIES } from '../src/data/enemies';
import {
  build,
  danger,
  options,
  route,
  simulate,
  starting,
  thresholds,
} from '../src/dev/balanceModel.mjs';
import { Progression } from '../src/systems/progression';

const full = { accuracy: 100, special: true };
const basics = { ...full, special: false };
const mage = build(ARCANIST, 1, starting(ARCANIST));

describe('Balance lab', () => {
  it('uses the explosion once and rounds each crit before weighting', () => {
    expect(mage.ability).toBeCloseTo(16 * 0.95 + 24 * 0.05);
    expect(build(HUNTER, 1, starting(HUNTER)).basic).toBeCloseTo(4.8);
  });
  it('keeps the class filter and measures equipment against starting stats', () => {
    const bows = options(HUNTER, 'weapon').map((item) => item.id);
    expect(bows).toContain('longbow');
    expect(bows).not.toContain('oak-staff');
    const upgraded = build(ARCANIST, 1, {
      ...starting(ARCANIST),
      weapon: 'oak-staff',
      armour: 'leather-armour',
    });
    expect(upgraded.basic).toBeGreaterThan(mage.basic);
    expect(danger(upgraded, ENEMIES.wolf).hit).toBeLessThan(danger(mage, ENEMIES.wolf).hit);
  });
  it('tracks a full 30 seconds of independent cooldowns and affordable releases', () => {
    const mixed = simulate(mage, full);
    expect(mixed.casts).toBe(8);
    expect(mixed.spent).toBe(mixed.casts * ARCANIST.ability.cost);
    expect(mixed.remaining).toBeGreaterThanOrEqual(0);
    const plain = simulate(mage, basics);
    expect(plain.spent).toBe(0);
    expect(plain.remaining).toBe(mage.stats.maxResource);
    expect(plain.dps).toBeCloseTo((58 * mage.basic) / 30);
    expect(simulate(mage, { ...basics, accuracy: 50 }).dps).toBeCloseTo(plain.dps / 2);
  });
  it('ends a timed encounter on the lethal release', () => {
    const hp = ENEMIES['ashen-howl'].maxHp;
    const { points, seconds } = simulate(mage, full, hp);
    expect(points.at(-1)[0]).toBe(seconds);
    expect(points.at(-2)[1]).toBeLessThan(hp);
    expect(points.at(-1)[1]).toBeGreaterThanOrEqual(hp);
  });
  it('accounts for mandatory kills, mean loot and hand-ins exactly once', () => {
    const runs = route(4);
    expect(runs[0]).toMatchObject({ xp: 30, rewards: 30, drops: 10, level: 2 });
    expect(runs.at(-1)).toMatchObject({ xp: 550, rewards: 390, drops: 205 });
    for (const run of runs) {
      const progression = new Progression();
      progression.addXp(run.xp);
      expect(run.level).toBe(progression.level);
      expect(thresholds[run.level - 1] + progression.xp).toBe(run.xp);
    }
  });
});
