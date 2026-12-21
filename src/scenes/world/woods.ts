import Phaser from 'phaser';
import { TextureKey } from '../../assets';
import { regions } from '../../data/visuals';
import { WAYSTONE } from '../../data/woods';
import type { Npc } from '../../entities/Npc';
import type { Player } from '../../entities/Player';
import { LivingMap, type Layer } from './living';

const round = Math.round;
const palette = regions['whispering-woods'];
/** Tiled global ids. */
const TALL_GRASS = 8,
  WATER = 4;
const PROPS: Readonly<Record<number, string>> = { 6: 'rock', 7: 'bush', 16: 'crate' };
/** Seconds between the moments every crow looks the same way, and how long they hold it. */
const HEED_EVERY = 13,
  HEED_FOR = 4;
/** A crow this close to the player leaves. */
const STARTLE = 58;
const CROWS = 7;

/**
 * Whispering Woods. The regional wrongness is the crows: each fidgets on its own time until,
 * all at once, every one of them turns to look at the player.
 */
export class WhisperingWoods extends LivingMap {
  /** The world bounds are not set until after the ground is dressed. */
  private readonly size: { width: number; height: number };
  private readonly perches: { x: number; y: number; depth: number }[] = [];
  private readonly random = new Phaser.Math.RandomDataGenerator(['whispering-woods']);

  constructor(scene: Phaser.Scene, ground: Layer, obstacles: Layer) {
    super(scene, 'wood-');
    this.size = { width: ground.width, height: ground.height };
    ground.setVisible(false);
    scene.add.image(0, 0, 'wood-ground').setOrigin(0).setDepth(-1);
    const contact = scene.add.graphics().setDepth(1);
    contact.fillStyle(palette.shade, 0.3);
    obstacles.forEachTile((tile) => {
      const name = PROPS[tile.index];
      if (!name) return;
      tile.visible = false;
      const x = tile.pixelX + 8,
        base = tile.pixelY + 16;
      contact.fillRect(x - 8, base - 2, 20, 3).fillRect(x - 5, base + 1, 15, 1);
      if (tile.x === WAYSTONE.x && tile.y === WAYSTONE.y) this.waystone(x, base);
      else if (name === 'bush') this.plant(name, x, base + 1, base - 1);
      else this.image(name, x, base + 1, base - 1).setOrigin(0.5, 1);
    });
    ground.forEachTile((tile) => {
      if (obstacles.getTileAt(tile.x, tile.y)) return;
      const x = tile.pixelX + this.random.between(4, 12),
        y = tile.pixelY + this.random.between(10, 16);
      if (tile.index === TALL_GRASS) this.plant('fern' + this.random.between(0, 1), x, y, 2);
      if (tile.index === WATER) this.water(ground, tile, x, y);
    });
    this.leaves();
  }

  scenery(tree: boolean, x: number, y: number) {
    if (!tree) return false;
    // Pines close in along the borders; the old oaks stand in the open wood.
    const { width, height } = this.size;
    const pick = Math.abs(Math.floor(x / 32) * 5 + Math.floor(y / 16) * 3);
    const edge = x < 40 || y < 60 || x > width - 40 || y > height - 32;
    const pine = pick % (edge ? 5 : 3) !== 0;
    this.plant((pine ? 'pine' : 'oak') + (pick % 2), x, y, y - 1);
    const open = x > 64 && y > 90 && x < width - 64 && y < height - 60;
    // Pine tips are too fine to stand on.
    if (open && !pine) this.perches.push({ x: x - 6, y: y - 66, depth: y });
    return true;
  }

  private water(ground: Layer, tile: Phaser.Tilemaps.Tile, x: number, y: number) {
    const wet = (dx: number, dy: number) =>
      ground.getTileAt(tile.x + dx, tile.y + dy)?.index === WATER;
    if (!wet(0, 1) || !wet(0, -1)) {
      if (this.random.frac() < 0.62) {
        const bank = wet(0, -1) ? tile.pixelY + 17 : tile.pixelY + 6;
        this.plant('reeds', x, bank, bank - 1);
      }
      return;
    }
    if (!wet(1, 0) || !wet(-1, 0) || this.random.frac() > 0.5) return;
    const glint = this.image('glint', x, y - 6, 1);
    const phase = this.random.frac() * 5;
    this.motions.push((t) => {
      const age = (t + phase) % 5;
      glint.setVisible(age < 1).setFrame(Math.min(5, Math.floor(age * 6)));
    });
  }

  /** One of the guild's lights, gone out. Every so often the last of it stirs. */
  private waystone(x: number, base: number) {
    const stone = this.image('waystone', x, base + 2, base - 1).setOrigin(0.5, 1);
    const glow = this.scene.add
      .image(x, base - 30, TextureKey.LightGlow)
      .setTint(palette.accent)
      .setScale(0.42)
      .setAlpha(0)
      .setDepth(base)
      .setBlendMode(Phaser.BlendModes.ADD);
    // Catches, nearly holds, and goes.
    const gutter = [1, 2, 1, 0, 1, 2, 2, 3, 2, 1, 0, 0, 1, 0];
    this.motions.push((t) => {
      const frame = gutter[Math.floor((t % 10) * 8)] ?? 0;
      stone.setFrame(frame);
      glow.setAlpha([0, 0.1, 0.3, 0.17][frame]);
    });
  }

  private leaves() {
    const { width, height } = this.size;
    for (let i = 0; i < 26; i++) {
      const x = this.random.between(30, width - 30),
        y = this.random.between(60, height - 70),
        span = this.random.between(70, 110),
        every = this.random.realInRange(9, 15),
        phase = this.random.frac() * every;
      const leaf = this.image('leaf', x, y, 1040).setVisible(false);
      this.motions.push((t) => {
        const a = ((t + phase) % every) / 5;
        leaf.setVisible(a < 1);
        if (a >= 1) return;
        leaf
          .setPosition(x + round(a * 34 + 9 * Math.sin(a * 11)), y + round(a * span))
          .setFrame(Math.floor(a * 22) % 4)
          .setAlpha(a > 0.85 ? 0.5 : 0.95);
      });
    }
  }

  daily(_npcs: Npc[], player: Player) {
    for (const [i, perch] of this.random
      .shuffle([...this.perches])
      .slice(0, CROWS)
      .entries())
      this.crow(perch, i, player);
  }

  private crow(perch: { x: number; y: number; depth: number }, i: number, player: Player) {
    const crow = this.image('crow', perch.x, perch.y, perch.depth).setOrigin(0.5, 1);
    let left: number | null = null,
      away = 1;
    this.motions.push((t) => {
      if (!crow.visible) return;
      if (left === null) {
        // Measured to the foot of the tree: the crown is only drawn up there.
        if (Math.hypot(player.x - perch.x, player.y - perch.depth) < STARTLE) {
          left = t;
          away = player.x < perch.x ? 1 : -1;
          crow.setFlipX(away < 0).setDepth(1020);
          return;
        }
        if (t % HEED_EVERY < HEED_FOR) {
          crow.setFlipX(player.x < perch.x).setFrame(0);
          return;
        }
        const idle = Math.floor(t * 0.7 + i * 2.6) % 7;
        crow.setFlipX((idle + i) % 3 === 0).setFrame(idle % 4 === 1 ? 1 : 0);
        return;
      }
      const a = t - left;
      crow
        .setFrame(2 + (Math.floor(a * 12) % 4))
        .setPosition(perch.x + away * round(a * 82), perch.y - round(a * 46 + 5 * Math.sin(a * 5)));
      if (a > 4) crow.setVisible(false);
    });
  }
}
