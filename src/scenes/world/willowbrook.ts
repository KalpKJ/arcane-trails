import { regions } from '../../data/visuals';
import Phaser from 'phaser';
import { breeze, elevations } from '../../data/willowbrook';
import type { Npc } from '../../entities/Npc';
import { TextureKey } from '../../assets';

type Layer = Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer;
const round = Math.round;

/** Scene-local art for both normal play and Bram's cutaway. The scene clock owns the
 * single update loop, including pause, slow frames and teardown on map changes. */
export class Willowbrook {
  private readonly motions: ((seconds: number) => void)[] = [];
  private beds = 0;
  private readonly doors: Phaser.Types.Tilemaps.TiledObject[];

  constructor(
    private scene: Phaser.Scene,
    ground: Layer,
    obstacles: Layer,
  ) {
    this.doors = ground.tilemap.filterObjects('Objects', (o) => o.type === 'door') ?? [];
    ground.setVisible(false);
    scene.add.image(0, 0, 'brook-ground').setOrigin(0).setDepth(-1);
    const random = new Phaser.Math.RandomDataGenerator(['willowbrook-meadow']);
    ground.forEachTile((tile) => {
      if (
        (tile.index !== 1 && tile.index !== 2) ||
        obstacles.getTileAt(tile.x, tile.y) ||
        random.frac() > regions.willowbrook.detail
      )
        return;
      const x = tile.pixelX + random.between(5, 11),
        y = tile.pixelY + random.between(9, 15);
      // Keep the winding footpaths between tiles clear of grass.
      const colour = scene.textures.getPixel(x, y, 'brook-ground');
      if (colour && colour.red > colour.green) return;
      const type = random.between(0, 1) + (random.frac() < 0.24 ? 2 : 0);
      this.plant('tuft' + type, x, y, 2);
    });
    this.wildlife();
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

  private image(name: string, x: number, y: number, depth: number) {
    return this.scene.add.image(x, y, 'brook-' + name, 0).setDepth(depth);
  }

  private plant(name: string, x: number, y: number, depth: number) {
    const plant = this.image(name, x, y, depth).setOrigin(0.5, 1);
    let last = 0;
    this.motions.push((t) => {
      if (
        this.scene.cameras.main.worldView.contains(x, y - 8) ||
        name.startsWith('oak') ||
        name.startsWith('garden')
      ) {
        const frame = breeze(t, x, y);
        if (last !== frame) {
          plant.setFrame(frame);
          last = frame;
        }
      }
    });
  }

  landmark(name: string, x: number, y: number) {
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

  scenery(tree: boolean, x: number, y: number, width: number) {
    if (tree) {
      const kind = Math.abs(Math.floor(x / 32) + Math.floor(y / 16) * 7) % 3;
      this.plant('oak' + kind, x, y, y - 1);
      if (x > 32 && x < 850 && y > 50 && y < 650) this.sunlight(x, y);
      return true;
    }
    const door = this.doors.find((d) => d.y === y && Math.abs((d.x ?? 0) - x) < width / 2);
    const target = door?.properties?.find((p: { name: string }) => p.name === 'targetMap')?.value;
    const front = elevations[target];
    if (!front) return false;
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
    return true;
  }

  private sunlight(x: number, y: number) {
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

  private wildlife() {
    // Flights centre on the two herb beds, the village green and the east garden.
    for (const [i, [x, y]] of [
      [126, 305],
      [155, 352],
      [279, 206],
      [377, 202],
      [570, 227],
      [628, 371],
      [248, 494],
      [724, 549],
      [362, 440],
    ].entries()) {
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
            .fillStyle(0x583329)
            .fillRect(x + 3, y - 14 - lift, 5, 5 + lift)
            .fillStyle(0x98ad67)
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
