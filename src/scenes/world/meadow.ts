import Phaser from 'phaser';
import { TextureKey } from '../../assets';
import { regions } from '../../data/visuals';
import { LivingMap, type Layer } from './living';

const round = Math.round;

/** Sunlit grassland: the village and the glade above it share their turf, oaks and insects. */
export abstract class Meadow extends LivingMap {
  protected constructor(
    scene: Phaser.Scene,
    ground: Layer,
    obstacles: Layer,
    id: 'willowbrook' | 'ashen-glade',
  ) {
    super(scene, 'brook-');
    const random = new Phaser.Math.RandomDataGenerator([id + '-meadow']);
    ground.forEachTile((tile) => {
      if (
        (tile.index !== 1 && tile.index !== 2) ||
        obstacles.getTileAt(tile.x, tile.y) ||
        random.frac() > regions[id].detail
      )
        return;
      const x = tile.pixelX + random.between(5, 11),
        y = tile.pixelY + random.between(9, 15);
      // Keep the winding footpaths between tiles clear of grass.
      const colour = scene.textures.getPixel(x, y, this.groundKey);
      if (colour && colour.red > colour.green) return;
      const type = random.between(0, 1) + (random.frac() < 0.24 ? 2 : 0);
      this.plant('tuft' + type, x, y, 2);
    });
  }

  protected oak(x: number, y: number) {
    const kind = Math.abs(Math.floor(x / 32) + Math.floor(y / 16) * 7) % 3;
    this.plant('oak' + kind, x, y, y - 1);
  }

  protected sunlight(x: number, y: number) {
    // Narrow streaks break over the crown, broadening into dappled pools on the grass.
    const scene = this.scene;
    const pool = scene.add
      .image(x + 31, y + 5, TextureKey.LightGlow)
      .setTint(0xffc747)
      .setScale(0.66, 0.26)
      .setDepth(3)
      .setBlendMode(Phaser.BlendModes.ADD);
    const flecks = scene.add.graphics().setDepth(4);
    const rays = scene.add
      .image(x - 51, y - 137, 'brook-sun')
      .setOrigin(0)
      .setDepth(2900);
    const random = new Phaser.Math.RandomDataGenerator(['sun', String(x), String(y)]);
    for (let i = 0; i < 22; i++) {
      const a = random.between(-16, 47),
        b = random.between(-5, 12);
      flecks.fillStyle(0xffec86, 0.45).fillRect(x + a, y + b, random.between(2, 7), 2);
    }
    this.motions.push((t) => {
      const wind = Math.sin(t * 1.4 + x);
      pool.setAlpha(0.19 + 0.06 * wind);
      rays.setX(x - 51 + round(wind * 3)).setAlpha(0.68 + wind * 0.28);
      flecks.setX(round(2 * wind)).setAlpha(0.58 + wind * 0.28);
    });
  }

  /** Bees and butterflies, each circling its own patch. */
  protected insects(patches: readonly (readonly [x: number, y: number])[]) {
    for (const [i, [x, y]] of patches.entries()) {
      const insect = this.image(i % 3 === 1 ? 'bee' : 'butterfly' + (i % 2), x, y, 1050);
      this.motions.push((t) => {
        const a = t * 0.92 + i * 4;
        insect
          .setPosition(
            x + round(24 * Math.sin(a) + 7 * Math.cos(3 * a)),
            y + round(11 * Math.cos(1.65 * a) + 3 * Math.sin(t * 5)),
          )
          .setFlipX(Math.cos(a) < 0)
          .setFrame(round(t * 12 + i) % (i % 3 === 1 ? 2 : 4));
      });
    }
  }
}
