import Phaser from 'phaser';
import type { NpcDef } from '../data/npcs';
import { OUTLINE, TEXT } from '../ui/text';
import { directionFromVector, type Direction, type Vec2 } from '../utils/vector';
import { characterAnim } from './animations';

/** '!' = has a quest to give, '?' = waiting for you to report back. */
export type QuestMarker = '!' | '?' | null;

/** Pixels above the sprite's centre to float the quest marker (clears the 48px head). */
const MARKER_HEIGHT = 24;

/** A villager standing in the world. Blocks movement and can be talked to. */
export class Npc extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly marker: Phaser.GameObjects.Text;
  private readonly homeFacing: Direction;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly def: NpcDef,
    facing: Direction,
  ) {
    super(scene, x, y, def.texture, 0);
    this.homeFacing = facing;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    // Feet of the 48x48 character frame (matches Player).
    this.body.setSize(14, 8).setOffset(17, 34);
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

  /** Bob the marker so it catches the eye. */
  override update(time: number): void {
    this.marker.setY(this.y - MARKER_HEIGHT + Math.round(Math.sin(time / 200)));
  }

  /** Turn towards someone (the player) while talking. */
  lookAt(target: Vec2): void {
    this.face(directionFromVector({ x: target.x - this.x, y: target.y - this.y }, this.homeFacing));
  }

  resetFacing(): void {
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
