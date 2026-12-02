import Phaser from 'phaser';
import { TextureKey } from '../assets';
import type { ItemId } from '../data/items';

export interface ChestContents {
  itemId: ItemId | null;
  gold: number;
}

const enum Frame {
  Closed = 0,
  Open = 1,
}

/** A treasure chest placed in Tiled. Blocks movement and opens once with the interact key. */
export class Chest extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private opened = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly contents: ChestContents,
    /** Unique within the map; used to remember that the chest was opened. */
    readonly chestId: string,
    alreadyOpened: boolean,
  ) {
    super(scene, x, y, TextureKey.Chest, alreadyOpened ? Frame.Open : Frame.Closed);
    this.opened = alreadyOpened;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(12, 8).setOffset(2, 7);
    this.setDepth(y);
  }

  get isOpen(): boolean {
    return this.opened;
  }

  /** Opens the chest and returns what was inside, or null if it was already open. */
  open(): ChestContents | null {
    if (this.opened) return null;
    this.opened = true;
    this.setFrame(Frame.Open);
    this.scene.tweens.add({ targets: this, scaleY: { from: 1.25, to: 1 }, duration: 200 });
    return this.contents;
  }
}
