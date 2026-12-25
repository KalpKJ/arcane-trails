import type Phaser from 'phaser';
import type { Npc } from '../../entities/Npc';
import type { Player } from '../../entities/Player';
import type { Layer } from './living';
import { Meadow } from './meadow';

/** The glade while it is still alive. What is left of it afterwards is a single painting. */
export class Glade extends Meadow {
  constructor(scene: Phaser.Scene, ground: Layer, obstacles: Layer) {
    super(scene, ground, obstacles, 'ashen-glade');
    this.insects([
      [118, 176],
      [212, 300],
      [286, 148],
      [402, 232],
      [470, 128],
      [532, 268],
    ]);
  }

  override get groundKey() {
    return 'brook-glade';
  }

  override landmark(name: string, x: number, y: number) {
    if (name !== 'oak') return false;
    this.oak(x, y);
    // Only the trees standing in the open let the sun through.
    if (x > 48 && x < 592 && y > 90 && y < 380) this.sunlight(x, y);
    return true;
  }

  /** Nobody lives here. */
  daily(_npcs: Npc[], _player: Player) {}
}
