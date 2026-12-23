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
 * around each visible light. Reuse the mask until its pixels change.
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
  private renderedCount = -1;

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
    // A restored WebGL context loses the pixels even if the lights haven't moved.
    const restore = Phaser.Renderer.Events.RESTORE_WEBGL;
    const invalidate = () => {
      this.renderedCount = -1;
    };
    scene.renderer.on(restore, invalidate);
    this.layer.once('destroy', () => scene.renderer.off(restore, invalidate));
  }

  update(camera: Phaser.Cameras.Scene2D.Camera, lights: LightSource[]): void {
    const view = camera.worldView;
    let changed = false;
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
      const brush = this.brush(used++);
      const x = Math.round(light.x - view.x);
      const y = Math.round(light.y - view.y);
      const scale = light.radius / this.brushRadius;
      if (brush.x !== x || brush.y !== y || brush.scaleX !== scale) {
        brush.setPosition(x, y).setScale(scale);
        changed = true;
      }
    }
    if (!changed && used === this.renderedCount) return;
    this.renderedCount = used;
    this.layer.clear();
    this.layer.fill(DARKNESS_COLOUR, this.darkness);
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
