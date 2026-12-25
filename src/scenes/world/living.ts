import Phaser from 'phaser';
import { breeze } from '../../data/willowbrook';
import type { Npc } from '../../entities/Npc';
import type { Player } from '../../entities/Player';

export type Layer = Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer;
/** How far outside the view a plant keeps moving, so none is caught mid-lean at the edge. */
const MARGIN = 24;

/** Phaser draws every picture on the map, seen or not. These sit out while they are off screen. */
class Scenery extends Phaser.GameObjects.Image {
  override willRender(camera: Phaser.Cameras.Scene2D.Camera): boolean {
    const { left, right, top, bottom } = camera.worldView;
    // A full size each way covers any origin.
    const { x, y, displayWidth: w, displayHeight: h } = this;
    return (
      x + w > left && x - w < right && y + h > top && y - h < bottom && super.willRender(camera)
    );
  }
}

/**
 * A map with painted ground and moving scenery in place of its tiles. The scene clock owns
 * the single update loop, including pause, slow frames and teardown on map changes.
 */
export abstract class LivingMap {
  protected readonly motions: ((seconds: number) => void)[] = [];

  /** `art` is the texture prefix this map's strips are loaded under. */
  protected constructor(
    protected readonly scene: Phaser.Scene,
    private readonly art: string,
  ) {
    let tick = 0;
    scene.time.addEvent({
      delay: 1000 / 12,
      loop: true,
      callback: () => {
        const t = ++tick / 12;
        for (const fn of this.motions) fn(t);
      },
    });
  }

  get groundKey() {
    return this.art + 'ground';
  }

  protected image(name: string, x: number, y: number, depth: number) {
    const image = new Scenery(this.scene, x, y, this.art + name, 0).setDepth(depth);
    return this.scene.add.existing(image);
  }

  protected plant(name: string, x: number, y: number, depth: number) {
    const plant = this.image(name, x, y, depth).setOrigin(0.5, 1);
    const reach = plant.width / 2 + MARGIN,
      tall = plant.height + MARGIN;
    this.motions.push((t) => {
      const view = this.scene.cameras.main.worldView;
      if (x + reach < view.x || x - reach > view.right) return;
      if (y + MARGIN < view.y || y - tall > view.bottom) return;
      const frame = breeze(t, x, y);
      if (plant.frame.name !== String(frame)) plant.setFrame(frame);
    });
    return plant;
  }

  /** Draws a Tiled landmark. False leaves it to the shared art. */
  landmark(_name: string, _x: number, _y: number): boolean {
    return false;
  }

  /** Draws the tree or house whose base is centred on (x, y). */
  scenery(_tree: boolean, _x: number, _y: number, _width: number): void {}

  /** What the residents do with their day, once they exist. */
  abstract daily(npcs: Npc[], player: Player): void;
}
