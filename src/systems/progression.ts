export const MAX_LEVEL = 10;

/** XP needed to go from `level` to `level + 1`. Grows gently so early levels come quickly. */
export function xpForNextLevel(level: number): number {
  if (level >= MAX_LEVEL) return Infinity;
  return Math.round(10 * Math.pow(level, 1.5));
}

/** Character level and XP. Pure logic, no Phaser dependency. */
export class Progression {
  private currentLevel = 1;
  /** XP earned towards the next level. */
  private xpIntoLevel = 0;

  /** Restores a saved level and XP, clamped to valid values. */
  static restore(level: number, xp: number): Progression {
    const progression = new Progression();
    progression.currentLevel = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
    const cap = progression.isMaxLevel ? 0 : progression.xpToNext - 1;
    progression.xpIntoLevel = Math.max(0, Math.min(cap, Math.floor(xp)));
    return progression;
  }

  get level(): number {
    return this.currentLevel;
  }

  get xp(): number {
    return this.xpIntoLevel;
  }

  get xpToNext(): number {
    return xpForNextLevel(this.currentLevel);
  }

  get isMaxLevel(): boolean {
    return this.currentLevel >= MAX_LEVEL;
  }

  /** Progress towards the next level, 0..1 (1 at max level). */
  get ratio(): number {
    return this.isMaxLevel ? 1 : this.xpIntoLevel / this.xpToNext;
  }

  /** Adds XP and returns how many levels were gained (can be more than one). */
  addXp(amount: number): number {
    if (this.isMaxLevel || amount <= 0) return 0;
    this.xpIntoLevel += Math.round(amount);
    let gained = 0;
    while (!this.isMaxLevel && this.xpIntoLevel >= this.xpToNext) {
      this.xpIntoLevel -= this.xpToNext;
      this.currentLevel++;
      gained++;
    }
    if (this.isMaxLevel) this.xpIntoLevel = 0;
    return gained;
  }
}
