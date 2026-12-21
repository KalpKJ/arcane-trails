import { BODY } from '../data/visuals';
import Phaser from 'phaser';
import type { NpcDef } from '../data/npcs';
import { OUTLINE, TEXT } from '../ui/text';
import { directionFromVector, type Direction, type Vec2 } from '../utils/vector';
import { characterAnim } from './animations';

/** '!' = has a quest to give, '?' = waiting for you to report back. */
export type QuestMarker = '!' | '?' | null;

/** Pixels above the sprite's centre to float the quest marker (clears the 48px head). */
const MARKER_HEIGHT = 24;

/** How fast a wandering character moves. Children at play, so quick and short-lived. */
const WANDER_SPEED = 42;
/** Close enough to call it arrived, in px. Smaller and they jitter on the spot. */
const ARRIVE_WITHIN = 3;

/** A villager standing in the world. Blocks movement and can be talked to. */
export class Npc extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly marker: Phaser.GameObjects.Text;
  private readonly homeFacing: Direction;
  /** Where it was placed. A wanderer stays within `def.wanderRadius` of this. */
  private readonly home: Vec2;
  private target: Vec2 | null = null;
  private restUntil = 0;
  private held = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly def: NpcDef,
    facing: Direction,
  ) {
    super(scene, x, y, def.texture, 0);
    this.homeFacing = facing;
    this.home = { x, y };
    scene.add.existing(this);
    // A wanderer needs a dynamic body to move at all; immovable and unpushable keeps it as
    // solid to the player as the ones that stand still.
    scene.physics.add.existing(this, def.wanderRadius === undefined);
    const box = BODY.npc;
    this.body.setSize(box.width, box.height).setOffset(box.x, box.y);
    if (def.wanderRadius !== undefined) {
      this.body.setImmovable(true);
      this.body.pushable = false;
    }
    this.setDepth(this.body.bottom);
    this.face(facing);

    this.marker = scene.add
      .text(x, y - MARKER_HEIGHT, '', { ...TEXT.small, ...OUTLINE, color: '#ffd75e' })
      .setOrigin(0.5, 1)
      .setDepth(Number.MAX_SAFE_INTEGER / 2);
  }

  setMarker(marker: QuestMarker): void {
    this.marker.setText(marker ?? '');
  }

  /** Bob the marker so it catches the eye, and move anyone who wanders. */
  override update(time: number): void {
    this.marker.setX(this.x).setY(this.y - MARKER_HEIGHT + Math.round(Math.sin(time / 200)));
    if (this.def.wanderRadius !== undefined) this.wander(time, this.def.wanderRadius);
  }

  /** Stand still and face the player: called while a conversation is open. */
  hold(): void {
    this.held = true;
    this.target = null;
    if (this.def.wanderRadius !== undefined) this.body.setVelocity(0, 0);
  }

  /**
   * Short darts inside `radius` of home, with a pause between them. Two of these near each
   * other read as children playing; one on its own reads as someone waiting for a bus.
   */
  private wander(time: number, radius: number): void {
    if (this.held) return;
    const body = this.body;
    if (this.target) {
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const distance = Math.hypot(dx, dy);
      // Blocked by a wall or another body: give up on this one and pick again.
      if (distance <= ARRIVE_WITHIN || !body.blocked.none || !body.touching.none) {
        this.target = null;
        body.setVelocity(0, 0);
        this.restUntil = time + Phaser.Math.Between(400, 1600);
        this.face(this.homeFacing);
        return;
      }
      body.setVelocity((dx / distance) * WANDER_SPEED, (dy / distance) * WANDER_SPEED);
      this.step({ x: dx, y: dy });
      this.setDepth(body.bottom);
      return;
    }
    if (time < this.restUntil) return;
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const reach = Phaser.Math.FloatBetween(radius * 0.4, radius);
    this.target = {
      x: this.home.x + Math.cos(angle) * reach,
      y: this.home.y + Math.sin(angle) * reach,
    };
  }

  /** Play the run cycle if the sheet has one, else the walk. */
  private step(towards: Vec2): void {
    const direction = directionFromVector(towards, this.homeFacing);
    const runKey = characterAnim.run(this.def.texture, direction);
    const key = this.scene.anims.exists(runKey)
      ? runKey
      : characterAnim.walk(this.def.texture, direction);
    if (this.anims.getName() !== key) this.play(key, true);
  }

  /** Turn towards someone (the player) while talking. */
  lookAt(target: Vec2): void {
    this.face(directionFromVector({ x: target.x - this.x, y: target.y - this.y }, this.homeFacing));
  }

  /** Only idle villagers can turn away from their usual pose. Dialogue takes priority. */
  goAboutDay(direction: Direction) {
    if (this.held || this.def.wanderRadius !== undefined) return;
    const idle = characterAnim.idle(this.def.texture, direction);
    if (this.anims.getName() !== idle) this.play(idle);
  }

  resetFacing(): void {
    this.held = false;
    this.face(this.homeFacing);
  }

  override destroy(fromScene?: boolean): void {
    this.marker.destroy();
    super.destroy(fromScene);
  }

  private face(direction: Direction): void {
    this.play(characterAnim.idle(this.def.texture, direction));
  }
}
