import Phaser from 'phaser';
import { TextureKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH, OVERLAY_ORIGIN } from '../config';

export interface LightSource {
  x: number;
  y: number;
  /** Radius in pixels where the light fades to darkness. */
  radius: number;
}

/** Above the world and its characters, below projectiles, damage numbers and prompts. */
const DARKNESS_DEPTH = 500_000;
const DARKNESS_COLOUR = 0x05030a;

/**
 * Darkness for caves: a screen-sized layer filled with near-black, with a soft hole erased
 * around every light source each frame.
 */
export class Lighting {
  private readonly layer: Phaser.GameObjects.RenderTexture;
  /**
   * Soft white circles used as erasers, one per visible light. Phaser 4 buffers render
   * texture commands until render(), so each light needs its own brush: moving a single
   * brush between erase() calls would draw every light at the last position.
   */
  private readonly brushes: Phaser.GameObjects.Image[] = [];
  private readonly brushRadius: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly darkness = 0.93,
  ) {
    this.layer = scene.add
      .renderTexture(OVERLAY_ORIGIN.x, OVERLAY_ORIGIN.y, GAME_WIDTH, GAME_HEIGHT)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DARKNESS_DEPTH);
    this.brushRadius = this.brush(0).width / 2;
  }

  update(camera: Phaser.Cameras.Scene2D.Camera, lights: LightSource[]): void {
    const view = camera.worldView;
    this.layer.clear();
    this.layer.fill(DARKNESS_COLOUR, this.darkness);
    let used = 0;
    for (const light of lights) {
      // Skip lights that can't reach the screen.
      if (
        light.x + light.radius < view.x ||
        light.x - light.radius > view.right ||
        light.y + light.radius < view.y ||
        light.y - light.radius > view.bottom
      ) {
        continue;
      }
      this.brush(used++)
        .setPosition(Math.round(light.x - view.x), Math.round(light.y - view.y))
        .setScale(light.radius / this.brushRadius);
    }
    if (used > 0) this.layer.erase(this.brushes.slice(0, used));
    this.layer.render();
  }

  destroy(): void {
    this.layer.destroy();
    for (const brush of this.brushes) brush.destroy();
  }

  /** The brush at `index`, created on first use. Brushes are never added to the scene. */
  private brush(index: number): Phaser.GameObjects.Image {
    let brush = this.brushes[index];
    if (!brush) {
      brush = new Phaser.GameObjects.Image(this.scene, 0, 0, TextureKey.LightGlow);
      this.brushes[index] = brush;
    }
    return brush;
  }
}
