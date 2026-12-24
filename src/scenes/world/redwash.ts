import Phaser from 'phaser';
import type { Npc } from '../../entities/Npc';
import type { Player } from '../../entities/Player';
import { LivingMap, type Layer } from './living';

const FIRM = 17;
/** How much of a prop's picture is under the ground it stands in. */
const SUNK: Readonly<Record<string, number>> = { lamp: 4, stone: 4, gate: 3, tree: 5 };
/** Some things were drawn large to be legible, and are smaller than a boar. */
const SCALE: Readonly<Record<string, number>> = {
  satchel: 0.5,
  cloth: 0.75,
  sign: 0.75,
  antlers: 0.75,
};
/** Loose things on open ground, and how often one turns up on a tile that could take it. */
const LITTER = ['skulls', 'fungus', 'antlers'] as const;
const BUBBLES = 26;

/**
 * The Redwash. The ground is one painting; reeds mark the shallows, and the only thing moving is
 * the water letting go of what is under it.
 */
export class Redwash extends LivingMap {
  private readonly random = new Phaser.Math.RandomDataGenerator(['redwash']);

  constructor(scene: Phaser.Scene, ground: Layer, obstacles: Layer) {
    super(scene, 'redwash-');
    const water: { x: number; y: number }[] = [];
    obstacles.forEachTile((tile) => {
      tile.visible = false;
    });
    ground.forEachTile((tile) => {
      const land = (dx: number, dy: number) => {
        const index = ground.getTileAt(tile.x + dx, tile.y + dy)?.index;
        return index !== undefined && index >= FIRM;
      };
      const x = tile.pixelX + this.random.between(2, 14),
        y = tile.pixelY + this.random.between(6, 15);
      if (!land(0, 0)) {
        const shore = land(1, 0) || land(-1, 0) || land(0, -1);
        if (shore && !land(0, 1) && this.random.frac() < 0.2) this.prop('reeds', x, y + 3, 0.62);
        else if (!shore) water.push({ x, y });
        return;
      }
      if (tile.index !== FIRM || obstacles.getTileAt(tile.x, tile.y)) return;
      if (this.random.frac() < 0.022) this.prop(this.random.pick([...LITTER]), x, y, 0.5);
    });
    this.bubbles(water);
  }

  private prop(name: string, x: number, y: number, scale: number) {
    this.scene.add
      .image(Math.round(x), Math.round(y), 'redwash-' + name)
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setFlipX(this.random.frac() < 0.5)
      .setDepth(y);
  }

  /** The big things come from the map, because they stand in the way. */
  override landmark(name: string, x: number, y: number) {
    if (!name.startsWith('rw-')) return false;
    const key = name.slice(3);
    this.scene.add
      .image(Math.round(x), Math.round(y) + (SUNK[key] ?? 2), 'redwash-' + key)
      .setOrigin(0.5, 1)
      .setScale(SCALE[key] ?? 1)
      .setDepth(y - 1);
    return true;
  }

  /** One at a time, a long way apart. */
  private bubbles(water: { x: number; y: number }[]) {
    for (const { x, y } of this.random.shuffle(water).slice(0, BUBBLES)) {
      const ring = this.scene.add.graphics({ x, y }).setDepth(1).setVisible(false);
      const every = this.random.realInRange(5, 13),
        phase = this.random.frac() * every;
      this.motions.push((t) => {
        const age = (t + phase) % every;
        ring.setVisible(age < 1.2);
        if (age >= 1.2) return;
        ring.clear();
        if (age < 0.5) ring.fillStyle(0xa04048).fillCircle(0, 0, 1 + age * 4);
        else
          ring
            .lineStyle(1, 0xa04048, 1 - (age - 0.5) / 0.7)
            .strokeEllipse(0, 0, 6 + (age - 0.5) * 22, 3 + (age - 0.5) * 9);
      });
    }
  }

  scenery() {
    return false;
  }

  /** Nobody lives here. */
  daily(_npcs: Npc[], _player: Player) {}
}
