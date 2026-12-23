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

/** How tall the ward is drawn, against the one-tile strip it actually blocks. */
const BARRIER_HEIGHT = 40;
/** Frames in the ward's weave, cycled by hand so every piece drifts together. */
const BARRIER_FRAMES = 5;
const BARRIER_FPS = 7;
const BARRIER_LIGHT = 52;

/**
 * A magic wall that seals a corridor until every lumen crystal is lit. It is drawn floor to
 * roof rather than as a strip on the ground, and carries one rune per crystal: the player
 * should be able to read how much is left to do off the thing that is stopping them.
 */
export class Barrier extends Phaser.GameObjects.Zone {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private readonly pieces: Phaser.GameObjects.Image[] = [];
  private readonly runes: Phaser.GameObjects.Image[] = [];
  private readonly top: number;
  private readonly weave: Phaser.Tweens.Tween;

  constructor(
    scene: Phaser.Scene,
    rect: Phaser.Geom.Rectangle,
    readonly barrierId: string,
    runes: number,
  ) {
    super(scene, rect.centerX, rect.centerY, rect.width, rect.height);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    // Hangs from above the blocked tile, so it reads as filling the passage.
    this.top = rect.bottom - BARRIER_HEIGHT + 4;
    for (let x = rect.x; x < rect.right; x += TILE_SIZE) {
      this.pieces.push(
        scene.add
          .image(x + TILE_SIZE / 2, this.top, TextureKey.Barrier, 0)
          .setOrigin(0.5, 0)
          .setDepth(rect.bottom)
          .setAlpha(0.92),
      );
    }
    for (let i = 0; i < runes; i++) {
      const at = rect.x + (rect.width * (i + 0.5)) / runes;
      this.runes.push(
        scene.add
          .image(at, this.top + BARRIER_HEIGHT / 2, TextureKey.BarrierRune, 0)
          .setDepth(rect.bottom + 1),
      );
    }
    // The weave drifts across the frames; a plain alpha pulse read as a flicker, not a current.
    this.weave = scene.tweens.addCounter({
      from: 0,
      to: BARRIER_FRAMES,
      duration: (BARRIER_FRAMES / BARRIER_FPS) * 1000,
      repeat: -1,
      onUpdate: (tween) => {
        const frame = Math.floor(tween.getValue() ?? 0) % BARRIER_FRAMES;
        for (const piece of this.pieces) piece.setFrame(frame);
      },
    });
  }

  get isShut(): boolean {
    return this.active && this.body.enable;
  }

  get light() {
    return { x: this.x, y: this.top + BARRIER_HEIGHT / 2, radius: BARRIER_LIGHT };
  }

  /** Lights one rune per woken crystal, so the wall itself counts them off. */
  setProgress(lit: number): void {
    this.runes.forEach((rune, i) => {
      const on = i < lit;
      if (String(rune.frame.name) === String(on ? 1 : 0)) return;
      rune.setFrame(on ? 1 : 0);
      if (on) this.scene.tweens.add({ targets: rune, scale: { from: 1.8, to: 1 }, duration: 320 });
    });
  }

  /** Fades the barrier away and removes its collision. */
  open(): void {
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this.pieces);
    this.scene.tweens.add({
      targets: [...this.pieces, ...this.runes],
      alpha: 0,
      y: this.top - 10,
      duration: 700,
      onComplete: () => this.destroy(),
    });
  }

  override destroy(fromScene?: boolean): void {
    this.weave.remove();
    for (const piece of [...this.pieces, ...this.runes]) piece.destroy();
    super.destroy(fromScene);
  }
}
