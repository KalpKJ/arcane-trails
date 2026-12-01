/** Hit points for anything that can take damage. Pure logic, no Phaser dependency. */
export class Health {
  private value: number;

  constructor(public readonly max: number) {
    if (max <= 0) throw new Error(`Health max must be positive, got ${max}`);
    this.value = max;
  }

  get current(): number {
    return this.value;
  }

  get isDead(): boolean {
    return this.value <= 0;
  }

  /** Fraction of health remaining, 0..1. */
  get ratio(): number {
    return this.value / this.max;
  }

  /** Applies damage and returns how much was actually removed. */
  damage(amount: number): number {
    const dealt = Math.min(this.value, Math.max(0, Math.round(amount)));
    this.value -= dealt;
    return dealt;
  }

  /** Restores health and returns how much was actually restored. */
  heal(amount: number): number {
    const restored = Math.min(this.max - this.value, Math.max(0, Math.round(amount)));
    this.value += restored;
    return restored;
  }

  reset(): void {
    this.value = this.max;
  }
}
