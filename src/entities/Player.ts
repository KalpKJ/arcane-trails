import Phaser from 'phaser';
import { TextureKey } from '../assets';
import { PLAYER } from '../data/player';
import { Health } from '../systems/Health';
import type { InputMap } from '../systems/InputMap';
import {
  directionFromVector,
  normalize,
  vectorFromDirection,
  type Direction,
  type Vec2,
} from '../utils/vector';
import { playerAnim } from './animations';

type PlayerMode = 'normal' | 'attacking' | 'dodging' | 'hurt' | 'dead';

/** Describes one melee swing. The world scene decides what it hits. */
export interface AttackInfo {
  x: number;
  y: number;
  radius: number;
  direction: Vec2;
  power: number;
}

export const PlayerEvent = {
  /** (attack: AttackInfo) */
  Attack: 'attack',
  /** (damage: number) */
  Hurt: 'hurt',
  Died: 'died',
  /** (health: Health) */
  HealthChanged: 'health-changed',
} as const;

const AFTERIMAGE_INTERVAL_MS = 35;
const RESPAWN_INVULNERABLE_MS = 1500;

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly health = new Health(PLAYER.maxHp);

  private mode: PlayerMode = 'normal';
  private facing: Direction = 'down';
  /** Direction of the next attack or dodge when there is no other input. */
  private aim: Vec2 = vectorFromDirection('down');
  private dodgeDirection: Vec2 = vectorFromDirection('down');

  private modeEndsAt = 0;
  private attackReadyAt = 0;
  private dodgeReadyAt = 0;
  private invulnerableUntil = 0;
  private nextAfterimageAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, TextureKey.Player, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Collide with the feet only, so the head can overlap things "behind" the player.
    this.body.setSize(10, 6).setOffset(3, 10);
    this.setCollideWorldBounds(true);
    this.play(playerAnim.idle(this.facing));
  }

  get isAlive(): boolean {
    return this.mode !== 'dead';
  }

  override update(time: number, input: InputMap): void {
    if (this.mode === 'dead') return;

    if (this.mode !== 'normal' && time >= this.modeEndsAt) this.mode = 'normal';

    switch (this.mode) {
      case 'normal':
        this.updateNormal(time, input);
        break;
      case 'attacking': {
        const move = input.moveVector();
        const speed = PLAYER.moveSpeed * PLAYER.attackMoveFactor;
        this.setVelocity(move.x * speed, move.y * speed);
        break;
      }
      case 'dodging':
        this.setVelocity(
          this.dodgeDirection.x * PLAYER.dodgeSpeed,
          this.dodgeDirection.y * PLAYER.dodgeSpeed,
        );
        if (time >= this.nextAfterimageAt) {
          this.spawnAfterimage();
          this.nextAfterimageAt = time + AFTERIMAGE_INTERVAL_MS;
        }
        break;
      case 'hurt':
        // Knockback velocity was set when the hit landed; let it carry.
        break;
    }

    this.updateAnimation();
    this.updateInvulnerabilityFlicker(time);
    this.setDepth(this.y);
  }

  /** Returns true if the hit landed (false while invulnerable or dead). */
  takeHit(time: number, damage: number, source: Vec2): boolean {
    if (this.mode === 'dead' || time < this.invulnerableUntil) return false;

    const dealt = this.health.damage(damage);
    this.emit(PlayerEvent.HealthChanged, this.health);
    this.emit(PlayerEvent.Hurt, dealt);

    if (this.health.isDead) {
      this.mode = 'dead';
      this.setVelocity(0, 0);
      this.anims.stop();
      this.setAngle(90).setAlpha(1);
      this.emit(PlayerEvent.Died);
      return true;
    }

    const away = normalize({ x: this.x - source.x, y: this.y - source.y });
    const knock = away.x === 0 && away.y === 0 ? { x: -this.aim.x, y: -this.aim.y } : away;
    this.setVelocity(knock.x * PLAYER.hurtKnockback, knock.y * PLAYER.hurtKnockback);
    this.mode = 'hurt';
    this.modeEndsAt = time + PLAYER.hurtMs;
    this.invulnerableUntil = time + PLAYER.invulnerableMs;
    return true;
  }

  respawn(time: number, x: number, y: number): void {
    this.health.reset();
    this.setPosition(x, y).setAngle(0).setAlpha(1).setVelocity(0, 0);
    this.mode = 'normal';
    this.facing = 'down';
    this.aim = vectorFromDirection('down');
    this.invulnerableUntil = time + RESPAWN_INVULNERABLE_MS;
    this.emit(PlayerEvent.HealthChanged, this.health);
  }

  private updateNormal(time: number, input: InputMap): void {
    const move = input.moveVector();
    if (move.x !== 0 || move.y !== 0) {
      this.aim = move;
      this.facing = directionFromVector(move, this.facing);
    }

    if (input.justPressed('dodge') && time >= this.dodgeReadyAt) {
      this.startDodge(time);
      return;
    }
    if (input.justPressed('attack') && time >= this.attackReadyAt) {
      this.startAttack(time, input.mouseAimPoint());
      return;
    }

    this.setVelocity(move.x * PLAYER.moveSpeed, move.y * PLAYER.moveSpeed);
  }

  private startAttack(time: number, aimPoint: Vec2 | null): void {
    if (aimPoint) {
      const toPointer = normalize({ x: aimPoint.x - this.x, y: aimPoint.y - this.y });
      if (toPointer.x !== 0 || toPointer.y !== 0) this.aim = toPointer;
    }
    this.facing = directionFromVector(this.aim, this.facing);
    this.mode = 'attacking';
    this.modeEndsAt = time + PLAYER.attackDurationMs;
    this.attackReadyAt = time + PLAYER.attackCooldownMs;

    const attack: AttackInfo = {
      x: this.x + this.aim.x * PLAYER.attackReach,
      y: this.y + 2 + this.aim.y * PLAYER.attackReach,
      radius: PLAYER.attackRadius,
      direction: { ...this.aim },
      power: PLAYER.attackPower,
    };
    this.emit(PlayerEvent.Attack, attack);
  }

  private startDodge(time: number): void {
    this.dodgeDirection = { ...this.aim };
    this.mode = 'dodging';
    this.modeEndsAt = time + PLAYER.dodgeMs;
    this.dodgeReadyAt = time + PLAYER.dodgeMs + PLAYER.dodgeCooldownMs;
    this.invulnerableUntil = Math.max(this.invulnerableUntil, time + PLAYER.dodgeMs);
    this.nextAfterimageAt = time;
  }

  private updateAnimation(): void {
    const moving = this.body.velocity.lengthSq() > 1 && this.mode !== 'attacking';
    const key = moving ? playerAnim.walk(this.facing) : playerAnim.idle(this.facing);
    this.anims.timeScale = this.mode === 'dodging' ? 2 : 1;
    this.play(key, true);
  }

  private updateInvulnerabilityFlicker(time: number): void {
    const flicker = this.mode !== 'dodging' && time < this.invulnerableUntil;
    this.setAlpha(flicker && Math.floor(time / 60) % 2 === 0 ? 0.35 : 1);
  }

  private spawnAfterimage(): void {
    const ghost = this.scene.add
      .image(this.x, this.y, this.texture.key, this.frame.name)
      .setTint(0x9fd4ff)
      .setAlpha(0.6)
      .setDepth(this.depth - 1);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 180,
      onComplete: () => ghost.destroy(),
    });
  }
}
