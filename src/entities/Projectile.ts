import Phaser from 'phaser';
import { TextureKey } from '../assets';
import type { ProjectileDef } from '../data/classes';
import { settleBody } from '../utils/body';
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
    settleBody(this.body);
    this.setVelocity(direction.x * def.speed, direction.y * def.speed);
    this.setRotation(def.rotate ? Math.atan2(direction.y, direction.x) : 0);
    this.setDepth(Number.MAX_SAFE_INTEGER / 2);
  }

  /** Clamp the streak to real distance travelled, including on the first frame of a reused shot. */
  drawTrail(g: Phaser.GameObjects.Graphics) {
    const length = Math.min(
      distance(this.origin, this),
      this.def.pierce ? 40 : this.def.rotate ? 21 : 27,
    );
    const tint = this.def.trailTint ?? 0xffd584;
    const { x: dx, y: dy } = this.direction;
    for (let i = 0; i < length; i += 2) {
      const weight = 1 - i / length;
      const x = Math.round(this.x - dx * i),
        y = Math.round(this.y - dy * i);
      const r = Math.round(weight * (this.def.rotate ? 1 : 2));
      g.fillStyle(tint, 0.62 * weight).fillRect(x - r, y - r, r * 2 + 1, r * 2 + 1);
      if (weight > 0.4) g.fillStyle(0xfffbe3, weight).fillRect(x, y, 2, 1);
      if (this.def.pierce && i % 4 === 0)
        for (const side of [-1, 1]) {
          const spread = side * Math.round(Math.sin(i * 0.24) * 4);
          g.fillStyle(tint, weight).fillRect(
            x - Math.round(dy * spread),
            y + Math.round(dx * spread),
            2,
            2,
          );
        }
    }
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
