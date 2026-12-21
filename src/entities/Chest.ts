import { BODY } from '../data/visuals';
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
  ) {
    super(scene, x, y, TextureKey.Chest, Frame.Closed);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    const box = BODY.chest;
    this.body.setSize(box.width, box.height).setOffset(box.x, box.y);
    this.setDepth(this.body.bottom);
  }

  get isOpen(): boolean {
    return this.opened;
  }

  /** Opens the chest and returns what was inside, or null if it was already open. */
  open(): ChestContents | null {
    if (this.opened) return null;
    this.opened = true;
    this.disableBody(false, false);
    this.setFrame(Frame.Open);
    this.scene.tweens.add({ targets: this, scaleY: { from: 1.25, to: 1 }, duration: 200 });
    // Keep the lid visible for a beat, then dissolve the chest from the top down.
    this.scene.tweens.add({
      targets: this,
      delay: 450,
      duration: 1450,
      alpha: 0,
      onUpdate: () => {
        const gone = Math.floor(this.height * (1 - this.alpha));
        this.setCrop(0, gone, this.width, this.height - gone);
      },
      onComplete: () => this.destroy(),
    });
    return this.contents;
  }
}
