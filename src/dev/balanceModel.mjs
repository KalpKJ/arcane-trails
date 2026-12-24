import { HUNTER, ARCANIST } from '../data/classes';
import { ITEMS, isEquipment } from '../data/items';
import { ENEMIES } from '../data/enemies';
import { QUESTS } from '../data/quests';
import { Inventory } from '../systems/Inventory';
import { computeStats } from '../systems/stats';
import { calculateDamage } from '../systems/combat';
import { releaseMs } from '../systems/combatMotion';
import { MAX_LEVEL, xpForNextLevel } from '../systems/progression';

export const heroes = [HUNTER, ARCANIST];
export const levels = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);
export const thresholds = levels.map((level) =>
  levels.slice(0, level - 1).reduce((total, n) => total + xpForNextLevel(n), 0),
);

export function options(hero, slot) {
  const bag = new Inventory(hero);
  return Object.values(ITEMS).filter(
    (item) => isEquipment(item) && item.slot === slot && bag.canEquip(item).ok,
  );
}

export function starting(hero) {
  return Object.fromEntries(hero.startingGear.map((id) => [ITEMS[id].slot, id]));
}

export function build(hero, level, gear) {
  const items = Object.values(gear)
    .filter(Boolean)
    .map((id) => ITEMS[id]);
  const stats = computeStats(hero, level, items);
  function hit({ projectile }) {
    const power = (projectile.explosion?.power ?? projectile.power) + stats.attack;
    const normal = calculateDamage({ power });
    const critical = calculateDamage({ power, multiplier: hero.critMultiplier });
    return normal + (critical - normal) * stats.critChance;
  }
  return { hero, stats, basic: hit(hero.basic), ability: hit(hero.ability) };
}

// One target, expected hits. Track releases rather than adding two independent DPS rates.
export function simulate(unit, scenario, hp = Infinity) {
  const { hero, stats } = unit;
  let pool = stats.maxResource;
  let spent = 0;
  let damage = 0;
  let nextBasic = 0;
  let nextAbility = 0;
  let previous = 0;
  let casts = 0;
  const points = [[0, 0]];
  const limit = hp === Infinity ? 30000 : 600000;
  const regen = hero.resource.regenPerSecond / 1000;
  while (damage < hp && previous < limit) {
    const deficit = hero.ability.cost - pool;
    const affordable = deficit <= 0 ? previous : previous + deficit / regen;
    const abilityAt =
      scenario.special && stats.maxResource >= hero.ability.cost
        ? Math.max(affordable, nextAbility)
        : Infinity;
    const basicAt = Math.max(previous, nextBasic);
    const special = abilityAt <= basicAt;
    const at = Math.min(abilityAt, basicAt);
    const attack = special ? hero.ability : hero.basic;
    const release = at + releaseMs(special);
    if (release >= limit) break;
    pool = Math.min(stats.maxResource, pool + (release - previous) * regen) - attack.cost;
    spent += attack.cost;
    if (special) {
      casts++;
      nextAbility = at + attack.cooldownMs;
    } else nextBasic = at + attack.cooldownMs;
    previous = release;
    damage += ((special ? unit.ability : unit.basic) * scenario.accuracy) / 100;
    points.push([release / 1000, damage]);
  }
  const seconds = (damage >= hp ? previous : limit) / 1000;
  const remaining = Math.min(stats.maxResource, pool + (seconds * 1000 - previous) * regen);
  return { points, seconds, damage, spent, remaining, casts, dps: damage / seconds };
}

export function danger(unit, enemy) {
  const hit = calculateDamage({ power: enemy.contactDamage, defense: unit.stats.defense });
  return { hit, lethal: Math.ceil(unit.stats.maxHp / hit) };
}

// Count each required kill once. No incidental farming, shop sales or chest loot.
export function route(count) {
  let xp = 0;
  let rewards = 0;
  let drops = 0;
  return Object.values(QUESTS)
    .slice(0, count)
    .map((quest) => {
      xp += quest.rewards.xp;
      rewards += quest.rewards.gold;
      for (const objective of quest.objectives) {
        // A core is guaranteed while it is being collected, so one kill is one core.
        const enemy = ENEMIES[objective.enemyId ?? objective.from];
        if (!enemy) continue;
        const [low, high] = enemy.loot.gold;
        drops += (objective.count * (low + high)) / 2;
        xp += objective.count * enemy.xp;
      }
      const level = thresholds.filter((n) => xp >= n).length;
      return { name: quest.name, xp, rewards, drops, level };
    });
}
