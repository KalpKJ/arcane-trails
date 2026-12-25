import Phaser from 'phaser';
import { TextureKey } from '../assets';
import type { ProjectileDef } from '../data/classes';
import { settleBody } from '../utils/body';
import { EFFECTS } from '../data/effects';
import { LIGHT_DEPTH } from './combatFx';
import { aimShot } from './effects';
import { distance, type Vec2 } from '../utils/vector';

/** Everything the world needs to launch a projectile. Emitted by the player. */
export interface ProjectileLaunch {
  def: ProjectileDef;
  x: number;
  y: number;
  /** Unit vector. */
  direction: Vec2;
  /** Flat power added by level and equipment. */
  bonusPower: number;
  /** Damage multiplier, e.g. from a critical hit. */
  multiplier: number;
  crit: boolean;
}

/**
 * A pooled projectile. Instances are reused through a physics group: `launch()` brings one
 * back to life and `retire()` returns it to the pool.
 */
export class Projectile extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  def!: ProjectileDef;
  bonusPower = 0;
  multiplier = 1;
  crit = false;
  direction: Vec2 = { x: 1, y: 0 };

  private origin: Vec2 = { x: 0, y: 0 };
  private flight = '';
  private readonly alreadyHit = new Set<object>();

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, TextureKey.Pixel);
  }

  launch({ def, x, y, direction, bonusPower, multiplier, crit }: ProjectileLaunch): void {
    this.def = def;
    this.bonusPower = bonusPower;
    this.multiplier = multiplier;
    this.crit = crit;
    this.direction = direction;
    this.origin = { x, y };
    this.alreadyHit.clear();

    this.flight = aimShot(this, def.texture, direction);
    this.enableBody(true, x, y, true, true);
    this.body.setCircle(def.radius, this.width / 2 - def.radius, this.height / 2 - def.radius);
    settleBody(this.body);
    this.setVelocity(direction.x * def.speed, direction.y * def.speed);
    this.setDepth(LIGHT_DEPTH);
  }

  /** The wake waits for room, so it never shows through whoever fired. */
  trailWake(): void {
    if (this.anims.isPlaying) return;
    if (distance(this.origin, this) >= EFFECTS[this.def.texture]!.anchor[0] - 8)
      this.play(this.flight);
  }

  get hasReachedRange(): boolean {
    return distance(this.origin, this) >= this.def.range;
  }

  /** Records a hit and returns false if this target was already hit (piercing shots). */
  registerHit(target: object): boolean {
    if (this.alreadyHit.has(target)) return false;
    this.alreadyHit.add(target);
    return true;
  }

  retire(): void {
    this.anims.stop();
    this.disableBody(true, true);
  }
}
