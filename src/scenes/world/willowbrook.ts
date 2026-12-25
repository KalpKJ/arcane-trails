import type Phaser from 'phaser';
import { elevations } from '../../data/willowbrook';
import type { Npc } from '../../entities/Npc';
import type { Layer } from './living';
import { Meadow } from './meadow';

const round = Math.round;

/** The village: art for both normal play and Bram's cutaway. */
export class Willowbrook extends Meadow {
  private beds = 0;
  private readonly doors: Phaser.Types.Tilemaps.TiledObject[];

  constructor(scene: Phaser.Scene, ground: Layer, obstacles: Layer) {
    super(scene, ground, obstacles, 'willowbrook');
    this.doors = ground.tilemap.filterObjects('Objects', (o) => o.type === 'door') ?? [];
    this.wildlife();
  }

  override landmark(name: string, x: number, y: number) {
    if (name === 'herbs') {
      this.plant('garden' + (this.beds++ % 2), x, y, y - 1);
      return true;
    }
    if (name === 'spring') {
      const fountain = this.image('fountain', x, y, y - 1).setOrigin(0.5, 1);
      this.motions.push((t) => fountain.setFrame(round(t * 12) % 12));
      return true;
    }
    return false;
  }

  override scenery(tree: boolean, x: number, y: number, width: number) {
    if (tree) {
      this.oak(x, y);
      if (x > 32 && x < 850 && y > 50 && y < 650) this.sunlight(x, y);
      return;
    }
    const door = this.doors.find((d) => d.y === y && Math.abs((d.x ?? 0) - x) < width / 2);
    const target = door?.properties?.find((p: { name: string }) => p.name === 'targetMap')?.value;
    const front = elevations[target];
    if (!front) return;
    this.image(front, x, y, y - 1).setOrigin(0.5, 1);
    const stack = x - width / 2 + 22;
    for (let i = 0; i < 5; i++) {
      const smoke = this.image('smoke', stack, y - 106, y).setAlpha(0);
      this.motions.push((t) => {
        const age = (t * 0.26 + i / 5 + x * 0.01) % 1;
        smoke
          .setFrame(Math.floor(age * 6))
          .setAlpha((1 - age) * 0.78)
          .setPosition(
            stack + round(age * (18 + 6 * Math.sin(2 * t + age * 4))),
            y - 107 - round(age * 53),
          );
      });
    }
  }

  private wildlife() {
    // Flights centre on the two herb beds, the village green and the east garden.
    this.insects([
      [126, 305],
      [155, 352],
      [279, 206],
      [377, 202],
      [570, 227],
      [628, 371],
      [248, 494],
      [724, 549],
      [362, 440],
    ]);
    for (let i = 0; i < 3; i++) {
      const bird = this.image('swallow', 0, 0, 1020);
      const shade = this.scene.add.ellipse(0, 0, 15, 5, 0x1c3535, 0.23).setDepth(4);
      this.motions.push((t) => {
        const a = (t + i * 5.3) % 16;
        const x = round(a * 86 - 75),
          y = round(124 + i * 148 + 44 * Math.sin(a * 1.1 + i) + 13 * Math.sin(a * 2));
        const fly = i % 2 === 0;
        bird
          .setPosition(fly ? x : 896 - x, y)
          .setFlipX(!fly)
          .setFrame(a % 3 < 1.1 ? 1 : [0, 1, 3, 4, 2, 1][round(t * 12) % 6]);
        shade.setPosition(bird.x + 18, y + 45);
      });
    }
  }

  daily(npcs: Npc[]) {
    const mira = npcs.find((n) => n.def.id === 'assistant');
    if (mira) {
      const book = this.image('ledger', mira.x - 10, mira.y + 3, mira.depth + 1);
      this.motions.push((t) => {
        const a = t % 9;
        const reading = a < 6;
        book
          .setVisible(reading)
          .setFrame(a % 3 < 2.5 ? 0 : Math.min(3, Math.floor(((a % 3) - 2.5) * 8)));
        mira.goAboutDay(reading ? 'left' : 'down');
      });
    }
    const hessa = npcs.find((n) => n.def.id === 'villager');
    if (hessa) {
      const x = hessa.x,
        y = hessa.y + 17;
      const crumbs = this.scene.add.graphics().setDepth(hessa.depth + 1);
      const arm = this.scene.add.graphics().setDepth(hessa.depth + 1);
      const robin = this.image('robin', x + 33, y, y + 1).setOrigin(0.5, 1);
      this.motions.push((t) => {
        const a = t % 8;
        hessa.goAboutDay(a < 6 ? 'right' : 'down');
        arm.clear();
        if (a < 1.6) {
          const lift = round(5 * Math.sin((a * Math.PI) / 1.6));
          arm
            .fillStyle(0x182c3c)
            .fillRect(x + 3, y - 14 - lift, 5, 5 + lift)
            .fillStyle(0x2c5564)
            .fillRect(x + 4, y - 13 - lift, 3, 4 + lift)
            .fillStyle(0xf4ae78)
            .fillRect(x + 6, y - 14 - lift, 4, 3);
        }
        crumbs.clear();
        for (let i = 0; i < 5; i++) {
          const progress = Math.min(1, (a - 0.25 - i * 0.105) / 0.65);
          if (progress < 0 || a > 3.5 + i * 0.45) continue;
          crumbs
            .fillStyle(0xffdf86)
            .fillRect(
              x + 8 + round((12 + i * 2) * progress),
              y - 14 + round(progress * (i + 12) - Math.sin(progress * Math.PI) * 10),
              2,
              2,
            );
        }
        const approach = Math.min(1, a / 3, (8 - a) / 2);
        const hop = approach === 1 ? 0 : Math.abs(Math.sin(a * 6));
        robin
          .setPosition(x + 52 - round(21 * approach), y + 4 - round(hop * 5))
          .setFlipX(a < 6)
          .setFrame(approach === 1 ? [0, 1, 2, 1, 0, 0][Math.floor(a * 9) % 6] : 0);
      });
    }
    const bram = npcs.find((n) => n.def.id === 'woodsman');
    if (bram)
      this.motions.push((t) =>
        bram.goAboutDay(t % 12 < 8 ? 'down' : t % 12 < 10 ? 'left' : 'right'),
      );
  }
}
