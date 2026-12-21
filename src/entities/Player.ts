import { BODY } from '../data/visuals';
import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../assets';
import { ABILITY_FLAG, type AttackDef, type ClassDef } from '../data/classes';
import type { ItemId } from '../data/items';
import { PLAYER } from '../data/player';
import { Health } from '../systems/Health';
import type { GameState } from '../state/GameState';
import type { EquipResult, Inventory } from '../systems/Inventory';
import type { Action, InputMap } from '../systems/InputMap';
import { Mana } from '../systems/Meter';
import type { Progression } from '../systems/progression';
import { computeStats, type Stats } from '../systems/stats';
import {
  directionFromVector,
  normalize,
  vectorFromDirection,
  type Direction,
  type Vec2,
} from '../utils/vector';
import { characterAnim } from './animations';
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
  /** (level: number, levelsGained: number) */
  LevelUp: 'level-up',
  /** (amount: number) */
  Healed: 'healed',
} as const;

/** Snapshot for the HUD. */
export interface PlayerStatus {
  className: string;
  level: number;
  /** Progress to the next level, 0..1. */
  xpRatio: number;
  gold: number;
  potions: number;
  hp: number;
  maxHp: number;
  resource: number;
  maxResource: number;
  resourceName: string;
  resourceColour: number;
  needsOutfit: boolean;
  basic: SlotStatus;
  ability: SlotStatus;
  /** Learned utility spell (Light Orb), filled in by the world. */
  spell?: SlotStatus | null;
}

export interface SlotStatus {
  name: string;
  /** Fraction of the cooldown still remaining, 0 (ready) .. 1 (just used). */
  cooldown: number;
  cost: number;
  affordable: boolean;
  texture: string;
  /** The effect is currently running (e.g. the Light Orb is out). */
  active?: boolean;
  /** Not learned yet: the slot is drawn with a lock and the action does nothing. */
  locked?: boolean;
}

const AFTERIMAGE_INTERVAL_MS = 35;
/** A potion restores this share of max health (at least POTION_MIN_HEAL). */
const POTION_HEAL_RATIO = 0.4;
const POTION_MIN_HEAL = 10;
const POTION_COOLDOWN_MS = 1000;
/** Fired shots leave from roughly chest height, not the feet. */
const MUZZLE_HEIGHT = -2;
/**
 * Once sprinting drains the resource dry it stays locked until this share is back. Without the
 * gate, regeneration pays for a single frame of sprint each tick and the player flickers between
 * gaits at walking pace.
 */
const SPRINT_RECOVER_RATIO = 0.25;

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly health: Health;
  readonly mana: Mana;
  readonly classDef: ClassDef;
  readonly progression: Progression;
  readonly inventory: Inventory;
  private currentStats: Stats;
  /** The playthrough's story flags, so the player knows which powers it has been given. */
  private readonly flags: Set<string>;

  private mode: PlayerMode = 'normal';
  private facing: Direction = 'down';
  /** Direction of the next keyboard attack or dodge. */
  private aim: Vec2 = vectorFromDirection('down');
  private dodgeDirection: Vec2 = vectorFromDirection('down');

  private modeEndsAt = 0;
  private basicReadyAt = 0;
  private abilityReadyAt = 0;
  private dodgeReadyAt = 0;
  private potionReadyAt = 0;
  private invulnerableUntil = 0;
  private nextAfterimageAt = 0;
  private sprinting = false;
  private sprintExhausted = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly playthrough: GameState,
  ) {
    super(
      scene,
      x,
      y,
      playthrough.needsOutfit ? TextureKey.Morning : playthrough.classDef.texture,
      0,
    );
    const state = playthrough;
    // Progression and inventory belong to the playthrough, not this sprite, so they
    // survive changing maps.
    this.classDef = state.classDef;
    this.progression = state.progression;
    this.inventory = state.inventory;
    this.flags = state.flags;
    this.currentStats = this.computeStats();
    this.health = new Health(this.currentStats.maxHp);
    this.mana = new Mana(this.currentStats.maxResource);
    if (state.hp !== null) this.health.damage(this.health.max - Math.max(1, state.hp));
    if (state.mana !== null) this.mana.remove(this.mana.max - state.mana);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Collide with the feet only, so the head can overlap things "behind" the player.
    // Offsets are for the 48x48 character frame; the figure's feet sit around y=34-42.
    const box = BODY.player;
    this.body.setSize(box.width, box.height).setOffset(box.x, box.y);
    this.setCollideWorldBounds(true);
    this.play(characterAnim.idle(this.texture.key, this.facing));
  }

  get isAlive(): boolean {
    return this.mode !== 'dead';
  }

  get stats(): Readonly<Stats> {
    return this.currentStats;
  }

  /** Adds XP. Levelling up raises stats and fully restores health and mana. */
  gainXp(amount: number): void {
    const gained = this.progression.addXp(amount);
    if (gained === 0) return;
    this.refreshStats();
    this.health.reset();
    this.mana.reset();
    this.emit(PlayerEvent.LevelUp, this.progression.level, gained);
  }

  equip(id: ItemId): EquipResult {
    const result = this.inventory.equip(id);
    if (result.ok) this.refreshStats();
    return result;
  }

  private computeStats(): Stats {
    return computeStats(this.classDef, this.progression.level, this.inventory.equippedItems());
  }

  /** Recalculates stats after level or equipment changes made outside the player. */
  refreshStats(): void {
    this.currentStats = this.computeStats();
    this.health.setMax(this.currentStats.maxHp);
    this.mana.setMax(this.currentStats.maxResource);
  }

  override update(time: number, delta: number, input: InputMap): void {
    if (this.mode === 'dead') return;

    this.mana.regenerate(this.classDef.resource.regenPerSecond, delta);
    if (this.mode !== 'normal' && time >= this.modeEndsAt) this.mode = 'normal';

    switch (this.mode) {
      case 'normal':
      case 'attacking':
        this.updateControl(time, delta, input);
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
    // Compare the soles with the bases of scenery, never the centre of the torso.
    this.setDepth(this.body.bottom);
  }

  /** Returns true if the hit landed (false while invulnerable or dead). */
  takeHit(time: number, damage: number, source: Vec2): boolean {
    if (
      (import.meta.env.DEV && this.playthrough.godMode) ||
      this.mode === 'dead' ||
      time < this.invulnerableUntil
    )
      return false;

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
    this.sprinting = false;
    this.sprintExhausted = false;
    this.aim = vectorFromDirection('down');
    this.basicReadyAt = 0;
    this.abilityReadyAt = 0;
    this.invulnerableUntil = time + PLAYER.respawnInvulnerableMs;
  }

  /** Rowan teaches the class ability when the trial contract is turned in. */
  get abilityLearned(): boolean {
    return this.flags.has(ABILITY_FLAG);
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
      needsOutfit: this.playthrough.needsOutfit,
      className: classDef.name,
      level: this.progression.level,
      xpRatio: this.progression.ratio,
      gold: this.inventory.gold,
      potions: this.inventory.potions,
      hp: this.health.current,
      maxHp: this.health.max,
      resource: this.mana.current,
      maxResource: this.mana.max,
      resourceName: classDef.resource.name,
      resourceColour: classDef.resource.colour,
      basic: slot(classDef.basic, this.basicReadyAt),
      ability: { ...slot(classDef.ability, this.abilityReadyAt), locked: !this.abilityLearned },
    };
  }

  private updateControl(time: number, delta: number, input: InputMap): void {
    const move = input.moveVector();
    const moving = move.x !== 0 || move.y !== 0;
    if (moving) this.aim = move;
    // While attacking, keep facing the shot instead of the walking direction.
    if (moving && this.mode !== 'attacking') this.facing = directionFromVector(move, this.facing);

    if (this.playthrough.needsOutfit) {
      this.sprinting = false;
      this.setVelocity(move.x * 72, move.y * 72);
      return;
    }
    if (input.justPressed('potion')) this.drinkPotion(time);

    if (input.justPressed('dodge') && time >= this.dodgeReadyAt) {
      if (this.mana.trySpend(PLAYER.dodgeCost)) {
        this.startDodge(time);
        return;
      }
      this.emit(PlayerEvent.Sound, SoundKey.NoMana);
    }

    if (input.justPressed('ability1')) this.tryAttack(time, input, 'ability1');
    // justPressed catches quick clicks that go down and up between two frames;
    // isHeld gives auto-fire while the button stays down.
    else if (input.justPressed('attack') || input.isHeld('attack')) {
      this.tryAttack(time, input, 'attack');
    }

    const gait = this.updateSprint(delta, moving, input);
    const speed =
      this.currentStats.moveSpeed *
      gait *
      (this.mode === 'attacking' ? PLAYER.attackMoveFactor : 1);
    this.setVelocity(move.x * speed, move.y * speed);
  }

  /** Spends the resource for a held sprint and returns the speed multiplier for this frame. */
  private updateSprint(delta: number, moving: boolean, input: InputMap): number {
    if (this.sprintExhausted && this.mana.ratio >= SPRINT_RECOVER_RATIO) {
      this.sprintExhausted = false;
    }
    this.sprinting = false;
    if (!moving || this.sprintExhausted || !input.isHeld('sprint')) return 1;

    if (!this.mana.trySpend((PLAYER.sprintCostPerSecond * delta) / 1000)) {
      this.sprintExhausted = true;
      return 1;
    }
    this.sprinting = true;
    return PLAYER.sprintFactor;
  }

  private tryAttack(time: number, input: InputMap, action: Action): void {
    const isAbility = action === 'ability1';
    if (isAbility && !this.abilityLearned) {
      this.emit(PlayerEvent.Sound, SoundKey.NoMana);
      return;
    }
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

    const crit = Math.random() < this.currentStats.critChance;
    const launch: ProjectileLaunch = {
      def: attack.projectile,
      x: this.x + direction.x * PLAYER.muzzleDistance,
      y: this.y + MUZZLE_HEIGHT + direction.y * PLAYER.muzzleDistance,
      direction,
      bonusPower: this.currentStats.attack,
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

  /** Drinks a health potion, unless health is already full or none are left. */
  private drinkPotion(time: number): void {
    if (time < this.potionReadyAt) return;
    if (this.health.current >= this.health.max || !this.inventory.usePotion()) {
      this.emit(PlayerEvent.Sound, SoundKey.NoMana);
      return;
    }
    this.potionReadyAt = time + POTION_COOLDOWN_MS;
    const healed = this.health.heal(
      Math.max(POTION_MIN_HEAL, Math.round(this.health.max * POTION_HEAL_RATIO)),
    );
    this.emit(PlayerEvent.Sound, SoundKey.Potion);
    this.emit(PlayerEvent.Healed, healed);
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
    // Use the class's base sheet key: playing a run cycle swaps the live texture,
    // so this.texture.key is unreliable for building animation keys.
    const sheet = this.playthrough.needsOutfit ? TextureKey.Morning : this.classDef.texture;
    let key: string;
    const attackKey = characterAnim.attack(sheet, this.facing);
    if (this.mode === 'attacking' && this.scene.anims.exists(attackKey)) {
      key = attackKey;
    } else if (moving && this.sprinting) {
      const runKey = characterAnim.run(sheet, this.facing);
      key = this.scene.anims.exists(runKey) ? runKey : characterAnim.walk(sheet, this.facing);
    } else if (moving) {
      key = characterAnim.walk(sheet, this.facing);
    } else {
      key = characterAnim.idle(sheet, this.facing);
    }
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
