import { attackPose, releaseMs, dashFactor, stride, staggerFactor } from '../systems/combatMotion';
import { drawCast, impact, LIGHT_DEPTH, skid } from './combatFx';
import { BODY } from '../data/visuals';
import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../assets';
import { ABILITY_FLAG, type AttackDef, type ClassDef } from '../data/classes';
import { getItem, isRemedy, type EquipmentDef, type ItemId } from '../data/items';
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
  /** (name: string) - a tonic has run its course. */
  WornOff: 'worn-off',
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
  /** No class yet, so no weapon and no action wheel. */
  recruit: boolean;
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

/** What the player is wearing: nightclothes, then their own clothes, then the class's. */
function outfit(playthrough: GameState): string {
  if (playthrough.needsOutfit) return TextureKey.Morning;
  return playthrough.isRecruit ? TextureKey.PlayerPlain : playthrough.classDef.texture;
}

const AFTERIMAGE_INTERVAL_MS = 35;
/** A potion restores this share of max health (at least POTION_MIN_HEAL). */
const POTION_HEAL_RATIO = 0.4;
const POTION_MIN_HEAL = 10;
const POTION_COOLDOWN_MS = 1000;
/** Fired shots leave from roughly chest height, not the feet. */
const MUZZLE_HEIGHT = -2;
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
  private pace = 0;
  /** Speed multiplier for what is underfoot. The world sets it every frame. */
  footing = 1;
  private cast?: {
    attack: AttackDef;
    direction: Vec2;
    start: number;
    ability: boolean;
    fired: boolean;
  };
  private bufferedAbility?: Vec2;
  private readonly castArt: Phaser.GameObjects.Graphics;
  private recoil: Vec2 = { x: 0, y: 0 };
  private hurtStrength = 1;
  private gaitKey = '';

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly playthrough: GameState,
  ) {
    super(scene, x, y, outfit(playthrough), 0);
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

    this.castArt = scene.add.graphics().setDepth(LIGHT_DEPTH);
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
    return this.statsWith(this.inventory.equippedItems());
  }

  /** Stats for a loadout, including whatever tonic is still working. */
  statsWith(items: EquipmentDef[]): Stats {
    const { tonic } = this.playthrough;
    return computeStats(this.classDef, this.progression.level, tonic ? [...items, tonic] : items);
  }

  /** Uses a remedy from the bag. Returns why not, or null if it was used. */
  useRemedy(id: ItemId): string | null {
    const item = getItem(id);
    if (!isRemedy(item)) return `${item.name} is not something you can use`;
    const { restores, tonic } = item.effect;
    const { resource } = this.classDef;
    if (restores && this.mana.current >= this.mana.max) return `Your ${resource.name} is full`;
    const running = this.playthrough.tonic;
    if (tonic && running) return `${running.name} is still working`;
    if (!this.inventory.remove(id)) return null;
    if (restores) this.mana.add(Math.round(this.mana.max * restores));
    if (tonic) {
      this.playthrough.tonic = {
        name: item.name,
        bonus: tonic.bonus,
        leftMs: tonic.seconds * 1000,
      };
      this.refreshStats();
    }
    this.emit(PlayerEvent.Sound, SoundKey.Potion);
    return null;
  }

  private tickTonic(delta: number): void {
    const { tonic } = this.playthrough;
    if (!tonic) return;
    tonic.leftMs -= delta;
    if (tonic.leftMs > 0) return;
    this.playthrough.tonic = null;
    this.refreshStats();
    this.emit(PlayerEvent.WornOff, tonic.name);
  }

  get isSureFooted(): boolean {
    return this.inventory.equippedItems().some((item) => item.sureFooted);
  }

  face(direction: Direction): void {
    this.facing = direction;
    this.play(characterAnim.idle(outfit(this.playthrough), direction));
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
    this.tickTonic(delta);
    this.castArt.clear();
    if (this.cast && !this.cast.fired && time - this.cast.start >= releaseMs(this.cast.ability))
      this.release(time);
    if (this.mode !== 'normal' && time >= this.modeEndsAt) {
      this.mode = 'normal';
      this.cast = undefined;
      this.setAngle(0);
    }
    switch (this.mode) {
      case 'normal':
      case 'attacking':
        this.updateControl(time, delta, input);
        break;
      case 'hurt': {
        const t = 1 - (this.modeEndsAt - time) / PLAYER.hurtMs;
        const speed = PLAYER.hurtKnockback * this.hurtStrength * staggerFactor(t);
        this.setVelocity(this.recoil.x * speed, this.recoil.y * speed);
        this.setAngle((this.recoil.x || this.recoil.y) * 14 * this.hurtStrength * (1 - t));
        break;
      }
    }
    if (this.mode === 'dodging') {
      const p = 1 - (this.modeEndsAt - time) / PLAYER.dodgeMs;
      const speed = PLAYER.dodgeSpeed * dashFactor(p);
      const d = this.dodgeDirection;
      this.setVelocity(d.x * speed, d.y * speed);
      this.setAngle((d.x || d.y) * 16 * Math.sin(Math.PI * p));
    }
    this.updateAnimation(time);
    if (this.mode === 'dodging' && time >= this.nextAfterimageAt) {
      this.spawnAfterimage();
      this.nextAfterimageAt = time + AFTERIMAGE_INTERVAL_MS;
    }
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

    this.cast = undefined;
    this.bufferedAbility = undefined;
    this.castArt.clear();
    const away = normalize({ x: this.body.center.x - source.x, y: this.body.center.y - source.y });
    this.recoil = away.x === 0 && away.y === 0 ? { x: -this.aim.x, y: -this.aim.y } : away;
    this.hurtStrength = damage >= this.health.max * 0.2 ? 1.25 : 0.85;
    this.facing = directionFromVector({ x: -this.recoil.x, y: -this.recoil.y }, this.facing);
    impact(
      this.scene,
      this.x,
      this.y,
      this.recoil,
      TextureKey.ArrowHit,
      0xff8362,
      this.hurtStrength > 1,
    );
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

    this.setVelocity(
      this.recoil.x * PLAYER.hurtKnockback * this.hurtStrength,
      this.recoil.y * PLAYER.hurtKnockback * this.hurtStrength,
    );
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
    this.cast = undefined;
    this.bufferedAbility = undefined;
    this.castArt.clear();
    this.pace = 0;
    this.gaitKey = '';
    this.facing = 'down';
    this.sprinting = false;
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
      recruit: this.playthrough.isRecruit,
      className: this.playthrough.isRecruit ? 'Recruit' : classDef.name,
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
    if (this.playthrough.isRecruit) {
      this.sprinting = moving && input.isHeld('sprint');
      const speed = this.currentStats.moveSpeed * (this.sprinting ? PLAYER.sprintFactor : 1);
      this.setVelocity(move.x * speed, move.y * speed);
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

    // A quick ability tap during a held basic attack should survive the short draw.
    if (this.bufferedAbility && (!this.cast || this.cast.fired)) {
      const direction = this.bufferedAbility;
      this.bufferedAbility = undefined;
      this.tryAttack(time, input, 'ability1', direction);
    } else if (input.justPressed('ability1')) this.tryAttack(time, input, 'ability1');
    // justPressed catches quick clicks that go down and up between two frames;
    // isHeld gives auto-fire while the button stays down.
    else if (input.justPressed('attack') || input.isHeld('attack')) {
      this.tryAttack(time, input, 'attack');
    }

    // Sprinting is free: the resource it used to burn is the same one that pays for the
    // class ability, so running from a wolf cost you the spell you would have met it with.
    const run = moving && input.isHeld('sprint');
    this.pace = moving ? Phaser.Math.Clamp(this.pace + ((run ? 1 : -1) * delta) / 105, 0, 1) : 0;
    this.sprinting = this.pace >= 0.5;
    const gait = 1 + this.pace * (PLAYER.sprintFactor - 1);
    const speed =
      this.currentStats.moveSpeed *
      gait *
      this.footing *
      (this.mode === 'attacking' ? PLAYER.attackMoveFactor : 1);
    this.setVelocity(move.x * speed, move.y * speed);
  }

  private tryAttack(time: number, input: InputMap, action: Action, buffered?: Vec2): void {
    const isAbility = action === 'ability1';
    if (isAbility && !this.abilityLearned) {
      this.emit(PlayerEvent.Sound, SoundKey.NoMana);
      return;
    }
    const attack = isAbility ? this.classDef.ability : this.classDef.basic;
    const readyAt = isAbility ? this.abilityReadyAt : this.basicReadyAt;
    if (time < readyAt) return;

    if (this.cast && !this.cast.fired) {
      if (isAbility && !this.cast.ability)
        this.bufferedAbility = this.aimDirection(input.mouseAimFor(action));
      return;
    }
    if (!this.mana.canAfford(attack.cost)) {
      this.emit(PlayerEvent.Sound, SoundKey.NoMana);
      return;
    }
    const direction = buffered ?? this.aimDirection(input.mouseAimFor(action));
    this.facing = directionFromVector(direction, this.facing);
    this.mode = 'attacking';
    this.modeEndsAt = time + PLAYER.attackRecoveryMs;
    this.cast = { attack, direction, start: time, ability: isAbility, fired: false };
    this.play(characterAnim.attack(this.classDef.texture, this.facing));
    this.anims.timeScale = 0;
  }

  /** Commit the cost only on release. A dodge or a hit can interrupt the draw. */
  private release(time: number) {
    if (!this.cast) return;
    const { attack, direction, start, ability } = this.cast;
    this.cast.fired = true;
    if (!this.mana.trySpend(attack.cost)) {
      this.emit(PlayerEvent.Sound, SoundKey.NoMana);
      this.modeEndsAt = time;
      return;
    }
    if (ability) this.abilityReadyAt = start + attack.cooldownMs;
    else this.basicReadyAt = start + attack.cooldownMs;
    const crit = Math.random() < this.currentStats.critChance;
    const launch: ProjectileLaunch = {
      def: attack.projectile,
      ...this.muzzle(direction),
      direction,
      bonusPower: this.currentStats.attack,
      multiplier: crit ? this.classDef.critMultiplier : 1,
      crit,
    };
    this.emit(PlayerEvent.Fire, launch);
  }

  private muzzle({ x, y }: Vec2, distance: number = PLAYER.muzzleDistance): Vec2 {
    return { x: this.x + x * distance, y: this.y + MUZZLE_HEIGHT + y * distance };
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
    this.cast = undefined;
    this.bufferedAbility = undefined;
    this.dodgeDirection = { ...this.aim };
    this.facing = directionFromVector(this.aim, this.facing);
    skid(this.scene, this.x, this.body.bottom, this.dodgeDirection);
    this.mode = 'dodging';
    this.modeEndsAt = time + PLAYER.dodgeMs;
    this.dodgeReadyAt = time + PLAYER.dodgeMs + this.classDef.dodgeCooldownMs;
    this.invulnerableUntil = Math.max(this.invulnerableUntil, time + PLAYER.dodgeMs);
    this.nextAfterimageAt = time;
    this.emit(PlayerEvent.Sound, SoundKey.Dodge);
  }

  private updateAnimation(time: number): void {
    const sheet = outfit(this.playthrough);
    if (this.cast) {
      const { start, direction, ability, attack } = this.cast;
      const age = time - start;
      const frame = this.anims.currentAnim?.frames[attackPose(age, ability)];
      if (frame && this.anims.currentFrame !== frame) this.anims.setCurrentFrame(frame);
      // Clear of the sleeves, a little beyond where the shot itself starts.
      const at = this.muzzle(direction, PLAYER.muzzleDistance + 6);
      drawCast(this.castArt, at, attack.projectile, age, releaseMs(ability));
      this.gaitKey = '';
      return;
    }
    const dodging = this.mode === 'dodging';
    this.anims.timeScale = dodging ? 1.65 : 1;
    if (this.mode === 'hurt' || (!dodging && this.body.velocity.lengthSq() <= 1)) {
      this.gaitKey = '';
      this.play(characterAnim.idle(sheet, this.facing), true);
      return;
    }
    const run = characterAnim.run(sheet, this.facing);
    const key =
      (dodging || this.sprinting) && this.scene.anims.exists(run)
        ? run
        : characterAnim.walk(sheet, this.facing);
    if (key === this.gaitKey && this.anims.isPlaying) return;
    const previous = this.anims.currentFrame;
    const from = this.anims.currentAnim?.frames.length;
    const next = this.scene.anims.get(key);
    const startFrame =
      this.gaitKey && previous && from && next
        ? stride(previous.index - 1, from, next.frames.length)
        : 0;
    this.play({ key, startFrame });
    this.gaitKey = key;
  }

  private updateInvulnerabilityFlicker(time: number): void {
    const flicker = this.mode !== 'dodging' && time < this.invulnerableUntil;
    this.setAlpha(flicker && Math.floor(time / 85) % 2 === 0 ? 0.58 : 1);
  }

  private spawnAfterimage(): void {
    const ghost = this.scene.add
      .image(this.x, this.y, this.texture.key, this.frame.name)
      .setAngle(this.angle)
      .setTint(0x9fd4ff)
      .setAlpha(0.42)
      .setDepth(this.depth - 1);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 145,
      onComplete: () => ghost.destroy(),
    });
  }
}
