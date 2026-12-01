/** A value between 0 and `max`: the shared base for health, mana and similar bars. */
export class Meter {
  protected value: number;
  private maxValue: number;

  constructor(max: number) {
    if (max <= 0) throw new Error(`Meter max must be positive, got ${max}`);
    this.maxValue = max;
    this.value = max;
  }

  get max(): number {
    return this.maxValue;
  }

  /**
   * Changes the maximum (level-ups, equipment). A higher max also raises the current value
   * by the same amount, so equipping +6 HP gives 6 HP now; a lower max only clamps.
   */
  setMax(max: number): void {
    if (max <= 0) throw new Error(`Meter max must be positive, got ${max}`);
    const increase = Math.max(0, max - this.maxValue);
    this.maxValue = max;
    this.value = Math.min(max, this.value + increase);
  }

  /** Whole-number value for display and rules. Fractions accumulate internally (e.g. regen). */
  get current(): number {
    return Math.floor(this.value);
  }

  /** Fraction remaining, 0..1. */
  get ratio(): number {
    return this.value / this.max;
  }

  /** Adds up to `amount` and returns how much was actually added. */
  add(amount: number): number {
    const added = Math.min(this.max - this.value, Math.max(0, amount));
    this.value += added;
    return added;
  }

  /** Removes up to `amount` and returns how much was actually removed. */
  remove(amount: number): number {
    const removed = Math.min(this.value, Math.max(0, amount));
    this.value -= removed;
    return removed;
  }

  reset(): void {
    this.value = this.max;
  }
}

/** Resource spent on abilities. Regenerates over time. */
export class Mana extends Meter {
  /** Spends `cost` if there is enough and returns whether it was spent. */
  trySpend(cost: number): boolean {
    if (this.value < cost) return false;
    this.value -= cost;
    return true;
  }

  canAfford(cost: number): boolean {
    return this.value >= cost;
  }

  regenerate(perSecond: number, deltaMs: number): void {
    this.add((perSecond * deltaMs) / 1000);
  }
}
