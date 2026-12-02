import Phaser from 'phaser';
import { TextureKey } from '../assets';
import { TILE_SIZE } from '../config';

const enum CrystalFrame {
  Dormant = 0,
  Lit = 1,
}

/** A lumen crystal. Wakes up when a Light Orb comes close; all of them open the barrier. */
export class Crystal extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    /** Unique name within the map; used for its saved "lit" flag. */
    readonly crystalId: string,
    private lit: boolean,
  ) {
    super(scene, x, y, TextureKey.Crystal, lit ? CrystalFrame.Lit : CrystalFrame.Dormant);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(8, 6).setOffset(4, 9);
    this.setDepth(y);
  }

  get isLit(): boolean {
    return this.lit;
  }

  light(): void {
    if (this.lit) return;
    this.lit = true;
    this.setFrame(CrystalFrame.Lit);
    this.scene.tweens.add({ targets: this, scale: { from: 1.4, to: 1 }, duration: 300 });
  }
}

const enum ShrineFrame {
  Glowing = 0,
  Spent = 1,
}

/** An ancient shrine that teaches a utility spell once. */
export class Shrine extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly spellId: string,
    private used: boolean,
  ) {
    super(scene, x, y, TextureKey.Shrine, used ? ShrineFrame.Spent : ShrineFrame.Glowing);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(10, 6).setOffset(3, 9);
    this.setDepth(y);
  }

  get isUsed(): boolean {
    return this.used;
  }

  use(): void {
    this.used = true;
    this.setFrame(ShrineFrame.Spent);
  }
}

/** A shimmering magic wall that blocks a corridor until opened. */
export class Barrier extends Phaser.GameObjects.Zone {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private readonly pieces: Phaser.GameObjects.Image[] = [];

  constructor(
    scene: Phaser.Scene,
    rect: Phaser.Geom.Rectangle,
    readonly barrierId: string,
  ) {
    super(scene, rect.centerX, rect.centerY, rect.width, rect.height);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    for (let x = rect.x; x < rect.right; x += TILE_SIZE) {
      const piece = scene.add
        .image(x + TILE_SIZE / 2, rect.centerY, TextureKey.Barrier)
        .setDepth(rect.bottom)
        .setAlpha(0.85);
      this.pieces.push(piece);
    }
    // A slow shimmer.
    scene.tweens.add({
      targets: this.pieces,
      alpha: 0.55,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  /** Fades the barrier away and removes its collision. */
  open(): void {
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this.pieces);
    this.scene.tweens.add({
      targets: this.pieces,
      alpha: 0,
      scaleY: 0.2,
      duration: 700,
      onComplete: () => this.destroy(),
    });
  }

  override destroy(fromScene?: boolean): void {
    for (const piece of this.pieces) piece.destroy();
    super.destroy(fromScene);
  }
}
