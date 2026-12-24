import type { ClassDef } from '../data/classes';
import type { StatBonus } from '../data/items';

/** Final character stats after level growth and equipment. */
export interface Stats {
  maxHp: number;
  maxResource: number;
  /** Added to the power of every attack. */
  attack: number;
  defense: number;
  critChance: number;
  moveSpeed: number;
}

/** Levels add one attack each and one defence every other level. */
export function computeStats(
  classDef: ClassDef,
  level: number,
  equipped: { bonus: StatBonus }[],
): Stats {
  const levelsGained = Math.max(0, level - 1);
  const sum = (pick: (item: { bonus: StatBonus }) => number | undefined) =>
    equipped.reduce((total, item) => total + (pick(item) ?? 0), 0);

  return {
    maxHp: classDef.maxHp + levelsGained * classDef.growth.maxHp + sum((i) => i.bonus.maxHp),
    maxResource:
      classDef.resource.max +
      levelsGained * classDef.growth.maxResource +
      sum((i) => i.bonus.maxResource),
    attack: levelsGained + sum((i) => i.bonus.attack),
    defense: Math.floor(levelsGained / 2) + sum((i) => i.bonus.defense),
    critChance: Math.min(1, classDef.critChance + sum((i) => i.bonus.critChance)),
    moveSpeed: classDef.moveSpeed * (1 + sum((i) => i.bonus.moveSpeed)),
  };
}
