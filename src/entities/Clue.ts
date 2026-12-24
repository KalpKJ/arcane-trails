import Phaser from 'phaser';
import { CLUES, type ClueId } from '../data/clues';

/**
 * Something worth looking at. Most are part of the scenery and this only marks the spot; one with
 * art of its own is drawn here, and is gone for good once it has been read.
 */
export class Clue extends Phaser.GameObjects.Zone {
  declare body: Phaser.Physics.Arcade.StaticBody;
  private readonly glint: Phaser.GameObjects.Graphics;
  private readonly art: Phaser.GameObjects.Image | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly clueId: ClueId,
    private isRead: boolean,
  ) {
    super(scene, x, y, 16, 16);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    const { art } = CLUES[clueId];
    if (art)
      this.art = scene.add
        .image(x, y + 8, art.texture)
        .setOrigin(0.5, 1)
        .setScale(art.scale)
        .setDepth(y + 7);
    // Over the murk, or it would only be found by someone who already knew where it was.
    this.glint = scene.add
      .graphics({ x, y: y - (this.art ? this.art.displayHeight + 2 : 12) })
      .setDepth(600_000)
      .setVisible(!isRead);
    this.glint
      .fillStyle(0xfff1c4)
      .fillRect(-1, -4, 2, 8)
      .fillRect(-4, -1, 8, 2)
      .fillStyle(0xe8c46a)
      .fillRect(-1, -1, 2, 2);
    if (isRead) return;
    scene.tweens.add({
      targets: this.glint,
      alpha: { from: 0.25, to: 1 },
      scale: { from: 0.6, to: 1 },
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** Scenery can be looked at again. Something that has crumbled away cannot. */
  get isGone(): boolean {
    return this.isRead && this.art !== null;
  }

  get wasRead(): boolean {
    return this.isRead;
  }

  read(): void {
    if (this.isRead) return;
    this.isRead = true;
    this.scene.tweens.killTweensOf(this.glint);
    this.glint.setVisible(false);
    if (!this.art) return;
    this.scene.tweens.add({
      targets: this.art,
      alpha: 0,
      scaleY: this.art.scaleY * 0.6,
      duration: 900,
      ease: 'Quad.easeIn',
      onComplete: () => this.art?.setVisible(false),
    });
  }
}
