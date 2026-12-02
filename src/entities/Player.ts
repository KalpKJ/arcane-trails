import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../assets';
import type { AttackDef, ClassDef } from '../data/classes';
import { PLAYER } from '../data/player';
import { Health } from '../systems/Health';
import type { Action, InputMap } from '../systems/InputMap';
import { Mana } from '../systems/Meter';
import {
  directionFromVector,
  normalize,
  vectorFromDirection,
  type Direction,
  type Vec2,
} from '../utils/vector';
import { playerAnim } from './animations';
import type { ProjectileLaunch } from './Projectile';

type PlayerMode = 'normal' | 'attacking' | 'dodging' | 'hurt' | 'dead';

export const PlayerEvent = {
  /** (launch: ProjectileLaunch) */
  Fire: 'fire',
  /** (damage: number) */
  Hurt: 'hurt',
  Died: 'died',
  /** (sound: SoundKey) - a sound the player itself makes (dodge, failed cast). */
  Sound: 'sound',
} as const;

/** Snapshot for the HUD. */
export interface PlayerStatus {
  className: string;
  hp: number;
  maxHp: number;
  resource: number;
  maxResource: number;
  resourceName: string;
  resourceColour: number;
  basic: SlotStatus;
  ability: SlotStatus;
}

export interface SlotStatus {
  name: string;
  /** Fraction of the cooldown still remaining, 0 (ready) .. 1 (just used). */
  cooldown: number;
  cost: number;
  affordable: boolean;
  texture: string;
}

const AFTERIMAGE_INTERVAL_MS = 35;
/** Fired shots leave from roughly chest height, not the feet. */
const MUZZLE_HEIGHT = -2;

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly health: Health;
  readonly mana: Mana;

  private mode: PlayerMode = 'normal';
  private facing: Direction = 'down';
  /** Direction of the next keyboard attack or dodge. */
  private aim: Vec2 = vectorFromDirection('down');
  private dodgeDirection: Vec2 = vectorFromDirection('down');

  private modeEndsAt = 0;
  private basicReadyAt = 0;
  private abilityReadyAt = 0;
  private dodgeReadyAt = 0;
  private invulnerableUntil = 0;
  private nextAfterimageAt = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly classDef: ClassDef,
  ) {
    super(scene, x, y, TextureKey.Player, 0);
    this.health = new Health(classDef.maxHp);
    this.mana = new Mana(classDef.resource.max);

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

  override update(time: number, delta: number, input: InputMap): void {
    if (this.mode === 'dead') return;

    this.mana.regenerate(this.classDef.resource.regenPerSecond, delta);
    if (this.mode !== 'normal' && time >= this.modeEndsAt) this.mode = 'normal';

    switch (this.mode) {
      case 'normal':
      case 'attacking':
        this.updateControl(time, input);
        break;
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
    this.mana.reset();
    this.setPosition(x, y).setAngle(0).setAlpha(1).setVelocity(0, 0);
    this.mode = 'normal';
    this.facing = 'down';
    this.aim = vectorFromDirection('down');
    this.basicReadyAt = 0;
    this.abilityReadyAt = 0;
    this.invulnerableUntil = time + PLAYER.respawnInvulnerableMs;
  }

  status(time: number): PlayerStatus {
    const { classDef } = this;
    const slot = (attack: AttackDef, readyAt: number): SlotStatus => ({
      name: attack.name,
      cooldown: Phaser.Math.Clamp((readyAt - time) / attack.cooldownMs, 0, 1),
      cost: attack.cost,
      affordable: this.mana.canAfford(attack.cost),
      texture: attack.projectile.texture,
    });
    return {
      className: classDef.name,
      hp: this.health.current,
      maxHp: this.health.max,
      resource: this.mana.current,
      maxResource: this.mana.max,
      resourceName: classDef.resource.name,
      resourceColour: classDef.resource.colour,
      basic: slot(classDef.basic, this.basicReadyAt),
      ability: slot(classDef.ability, this.abilityReadyAt),
    };
  }

  private updateControl(time: number, input: InputMap): void {
    const move = input.moveVector();
    const moving = move.x !== 0 || move.y !== 0;
    if (moving) this.aim = move;
    // While attacking, keep facing the shot instead of the walking direction.
    if (moving && this.mode !== 'attacking') this.facing = directionFromVector(move, this.facing);

    if (input.justPressed('dodge') && time >= this.dodgeReadyAt) {
      this.startDodge(time);
      return;
    }

    if (input.justPressed('ability1')) this.tryAttack(time, input, 'ability1');
    // justPressed catches quick clicks that go down and up between two frames;
    // isHeld gives auto-fire while the button stays down.
    else if (input.justPressed('attack') || input.isHeld('attack')) {
      this.tryAttack(time, input, 'attack');
    }

    const speed =
      this.classDef.moveSpeed * (this.mode === 'attacking' ? PLAYER.attackMoveFactor : 1);
    this.setVelocity(move.x * speed, move.y * speed);
  }

  private tryAttack(time: number, input: InputMap, action: Action): void {
    const isAbility = action === 'ability1';
    const attack = isAbility ? this.classDef.ability : this.classDef.basic;
    const readyAt = isAbility ? this.abilityReadyAt : this.basicReadyAt;
    if (time < readyAt) return;

    if (!this.mana.trySpend(attack.cost)) {
      this.emit(PlayerEvent.Sound, SoundKey.NoMana);
      return;
    }

    if (isAbility) this.abilityReadyAt = time + attack.cooldownMs;
    else this.basicReadyAt = time + attack.cooldownMs;

    const direction = this.aimDirection(input.mouseAimFor(action));
    this.facing = directionFromVector(direction, this.facing);
    this.mode = 'attacking';
    this.modeEndsAt = time + PLAYER.attackRecoveryMs;

    const crit = Math.random() < this.classDef.critChance;
    const launch: ProjectileLaunch = {
      def: attack.projectile,
      x: this.x + direction.x * PLAYER.muzzleDistance,
      y: this.y + MUZZLE_HEIGHT + direction.y * PLAYER.muzzleDistance,
      direction,
      multiplier: crit ? this.classDef.critMultiplier : 1,
      crit,
    };
    this.emit(PlayerEvent.Fire, launch);
  }

  /** Aim at the cursor for mouse attacks, otherwise along the last movement direction. */
  private aimDirection(mousePoint: Vec2 | null): Vec2 {
    if (mousePoint) {
      const toPointer = normalize({ x: mousePoint.x - this.x, y: mousePoint.y - this.y });
      if (toPointer.x !== 0 || toPointer.y !== 0) return toPointer;
    }
    return { ...this.aim };
  }

  private startDodge(time: number): void {
    this.dodgeDirection = { ...this.aim };
    this.mode = 'dodging';
    this.modeEndsAt = time + PLAYER.dodgeMs;
    this.dodgeReadyAt = time + PLAYER.dodgeMs + this.classDef.dodgeCooldownMs;
    this.invulnerableUntil = Math.max(this.invulnerableUntil, time + PLAYER.dodgeMs);
    this.nextAfterimageAt = time;
    this.emit(PlayerEvent.Sound, SoundKey.Dodge);
  }

  private updateAnimation(): void {
    const moving = this.body.velocity.lengthSq() > 1;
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
