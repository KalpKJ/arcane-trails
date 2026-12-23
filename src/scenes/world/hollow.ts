import Phaser from 'phaser';
import { regions } from '../../data/visuals';
import type { Npc } from '../../entities/Npc';
import type { Player } from '../../entities/Player';
import { LivingMap, type Layer } from './living';

const palette = regions['whisperroot-hollow'];
/** Tiled global ids. */
const WALL_FACE = 20,
  BOULDER = 21,
  STALAGMITE = 24;
/** One roof tile in this many grows a root through it, and one in this many drips. */
const ROOT_EVERY = 7,
  DRIP_EVERY = 23;
/** Seconds between a drop forming and the next one. */
const DRIP_CYCLE = 6.5;

/**
 * Whisperroot Hollow. Everything the player can see is painted into one image; the tilemap
 * keeps the colliders. The only things that move are water off the roof and the roots that
 * have found their way down through it, which is what makes the stillness read as stillness.
 */
export class WhisperrootHollow extends LivingMap {
  private readonly random = new Phaser.Math.RandomDataGenerator(['whisperroot-hollow']);

  constructor(scene: Phaser.Scene, ground: Layer, obstacles: Layer) {
    super(scene, 'hollow-');
    ground.setVisible(false);
    scene.add.image(0, 0, 'hollow-ground').setOrigin(0).setDepth(-1);

    const contact = scene.add.graphics().setDepth(1);
    contact.fillStyle(palette.shade, 0.42);
    let roofs = 0;
    obstacles.forEachTile((tile) => {
      // The rock itself is painted. Only the free-standing props are drawn as sprites.
      tile.visible = false;
      const x = tile.pixelX + 8,
        base = tile.pixelY + 16;
      if (tile.index === BOULDER || tile.index === STALAGMITE) {
        const kind = (tile.x * 3 + tile.y) % 2;
        const name = (tile.index === BOULDER ? 'boulder' : 'stalagmite') + kind;
        contact.fillRect(x - 10, base - 3, 21, 4).fillRect(x - 6, base + 1, 13, 1);
        this.image(name, x, base + 2, base - 1).setOrigin(0.5, 1);
        return;
      }
      // A roof tile: one the player sees the underside of, with open floor below it.
      if (tile.index !== WALL_FACE) return;
      roofs++;
      if (roofs % ROOT_EVERY === 0)
        this.plant('hangroot', x, base + 30, base + 1).setOrigin(0.5, 1);
      else if (roofs % DRIP_EVERY === 3) this.drip(x, base);
    });
  }

  /** Water off the roof. One drop at a time, with a long wait between, never a stream. */
  private drip(x: number, base: number) {
    const drop = this.image('drip', x, base - 2, base)
      .setOrigin(0.5, 0)
      .setVisible(false);
    const phase = this.random.frac() * DRIP_CYCLE;
    this.motions.push((t) => {
      const age = (t + phase) % DRIP_CYCLE;
      drop.setVisible(age < 0.5);
      if (age < 0.5) drop.setFrame(Math.min(5, Math.floor(age * 12)));
    });
  }

  /** The Hollow has no trees and no houses. */
  scenery() {
    return false;
  }

  /** Nothing down here keeps a routine. Elin waits where she is until she is let out. */
  daily(_npcs: Npc[], _player: Player) {}
}
