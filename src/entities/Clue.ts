import Phaser from 'phaser';
import type { ClueId } from '../data/clues';

/** A spot worth looking at. The thing itself is scenery; this is where the player can read it. */
export class Clue extends Phaser.GameObjects.Zone {
  declare body: Phaser.Physics.Arcade.StaticBody;
  private readonly glint: Phaser.GameObjects.Graphics | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly clueId: ClueId,
    read: boolean,
  ) {
    super(scene, x, y, 16, 16);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    if (read) return;
    // Over the murk, or it would only be found by someone who already knew where it was.
    this.glint = scene.add.graphics({ x, y: y - 12 }).setDepth(600_000);
    this.glint
      .fillStyle(0xfff1c4)
      .fillRect(-1, -4, 2, 8)
      .fillRect(-4, -1, 8, 2)
      .fillStyle(0xe8c46a)
      .fillRect(-1, -1, 2, 2);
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

  /** It can still be read again. It just stops asking to be. */
  read(): void {
    if (!this.glint) return;
    this.scene.tweens.killTweensOf(this.glint);
    this.glint.setVisible(false);
  }
}
