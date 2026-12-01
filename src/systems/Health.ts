import { Meter } from './Meter';

/** Hit points for anything that can take damage. Damage and healing are whole numbers. */
export class Health extends Meter {
  get isDead(): boolean {
    return this.value <= 0;
  }

  /** Applies damage and returns how much was actually removed. */
  damage(amount: number): number {
    return this.remove(Math.round(amount));
  }

  /** Restores health and returns how much was actually restored. */
  heal(amount: number): number {
    return this.add(Math.round(amount));
  }
}
