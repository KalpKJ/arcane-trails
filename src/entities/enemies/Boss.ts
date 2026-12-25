import type { Vec2 } from '../../utils/vector';
import type { SoundKey } from '../../assets';
import type { BossDef, EnemyId } from '../../data/enemies';
import { Enemy } from './Enemy';
import type { Telegraph } from './telegraph';

/** What a boss needs from the world. Keeps bosses free of WorldScene details. */
export interface BossHooks {
  /** Damage the player if they are within `radius` of (x, y). */
  damageArea(x: number, y: number, radius: number, damage: number, source?: Vec2): void;
  summon(enemyId: EnemyId, x: number, y: number): void;
  /** The nearest spot to `point` where a body this size is clear of the arena's edges. */
  keepInside(point: Vec2, width: number, height: number): Vec2;
  burst(x: number, y: number, tints: number[], count: number): void;
  sound(key: SoundKey, volume?: number): void;
  shake(durationMs: number, intensity: number): void;
}

/**
 * What every boss in the game has in common: it sleeps until the player walks into its arena,
 * it fights in two phases with the second one quicker, and it draws warning shapes on the
 * ground that have to be cleaned up if the fight ends mid-attack.
 *
 * The moveset is the subclass's business. This class exists so WorldScene can hold "the boss
 * of this map" without knowing which one it is.
 */
export abstract class Boss<D extends BossDef = BossDef> extends Enemy<D> {
  protected hooks: BossHooks | null = null;
  protected phase: 1 | 2 = 1;
  protected telegraphs: Telegraph[] = [];
  private dormant = true;

  setHooks(hooks: BossHooks): void {
    this.hooks = hooks;
  }

  get isActive(): boolean {
    return !this.dormant && !this.isDead;
  }

  /** No contact damage while it is still asleep. */
  override get canDealContactDamage(): boolean {
    return super.canDealContactDamage && !this.dormant;
  }

  /** Wake up when the player walks into the arena. */
  activate(time: number): void {
    if (!this.dormant || this.isDead) return;
    this.dormant = false;
    this.onActivate(time);
  }

  /** Start fighting: roar, shake the screen and choose the first move. */
  protected abstract onActivate(time: number): void;

  /** Removes any warning shapes still on the ground (e.g. when the boss dies mid-attack). */
  clearTelegraphs(): void {
    for (const telegraph of this.telegraphs) telegraph.destroy();
    this.telegraphs = [];
  }

  /** Telegraph and rest times get shorter in phase two. */
  protected scaled(ms: number): number {
    return this.phase === 2 ? ms * this.def.phaseTwoSpeed : ms;
  }

  /** True the first time a hit takes the boss past its phase-two threshold. */
  protected crossedIntoPhaseTwo(): boolean {
    if (this.phase === 2 || this.health.ratio > this.def.phaseTwoAt) return false;
    this.phase = 2;
    return true;
  }

  protected override onRespawn(time: number): void {
    this.clearTelegraphs();
    this.dormant = true;
    this.phase = 1;
    this.onReset(time);
  }

  /** Put the subclass's own state back to how it starts. */
  protected abstract onReset(time: number): void;

  override destroy(fromScene?: boolean): void {
    this.clearTelegraphs();
    super.destroy(fromScene);
  }
}

export function isBoss(enemy: Enemy): enemy is Boss {
  return enemy instanceof Boss;
}
