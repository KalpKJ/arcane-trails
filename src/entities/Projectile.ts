import Phaser from 'phaser';
import { TextureKey } from '../assets';
import type { ProjectileDef } from '../data/classes';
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
 * back to life and `stop()` returns it to the pool.
 */
export class Projectile extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  def!: ProjectileDef;
  bonusPower = 0;
  multiplier = 1;
  crit = false;
  direction: Vec2 = { x: 1, y: 0 };

  private origin: Vec2 = { x: 0, y: 0 };
  private readonly alreadyHit = new Set<object>();

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, TextureKey.ArcaneBolt);
  }

  launch({ def, x, y, direction, bonusPower, multiplier, crit }: ProjectileLaunch): void {
    this.def = def;
    this.bonusPower = bonusPower;
    this.multiplier = multiplier;
    this.crit = crit;
    this.direction = direction;
    this.origin = { x, y };
    this.alreadyHit.clear();

    this.setTexture(def.texture);
    this.enableBody(true, x, y, true, true);
    this.body.setCircle(def.radius, this.width / 2 - def.radius, this.height / 2 - def.radius);
    this.setVelocity(direction.x * def.speed, direction.y * def.speed);
    this.setRotation(def.rotate ? Math.atan2(direction.y, direction.x) : 0);
    this.setDepth(Number.MAX_SAFE_INTEGER / 2);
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

  stop(): void {
    this.disableBody(true, true);
  }
}
