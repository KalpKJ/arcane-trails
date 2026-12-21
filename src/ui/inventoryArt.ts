import type Phaser from 'phaser';
import type { ClassId } from '../data/classes';
import type { EquipmentDef } from '../data/items';
import { TEXT } from './text';
import { windowPanel } from './panel';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';

export const GOLD = '#e8c46a';
export const TEXT_COLOUR = '#f2ead3';
export const MUTED = '#b4b3cf';
export const BRASS = 0xad804b;
export const LINE = 0x393447;
const GOLD_PIXEL = 0xffd283;

type Graphics = Phaser.GameObjects.Graphics;
export function diamond(g: Graphics, x: number, y: number, size: number, colour: number) {
  g.fillStyle(colour);
  for (let dy = -size; dy <= size; dy++) {
    const w = size - Math.abs(dy);
    g.fillRect(x - w, y + dy, w * 2 + 1, 1);
  }
}

export function frame(scene: Phaser.Scene) {
  windowPanel(scene, 0, 0, GAME_WIDTH, GAME_HEIGHT, 1);
  const g = scene.add.graphics();
  for (const y of [34, 186, 237]) g.fillStyle(LINE).fillRect(14, y, 452, 1);
  for (const x of [133, 346]) g.fillStyle(LINE).fillRect(x, 45, 1, 130);
  scene.add.image(240, 107, 'inventory-arch');
}

/** Feet stay planted as the upper body takes a slow breath. */
export class PaperDoll {
  private layers: Phaser.GameObjects.Image[];
  private body: Phaser.GameObjects.Container;
  private notice?: Phaser.GameObjects.Text;
  constructor(
    private scene: Phaser.Scene,
    private hero: ClassId,
  ) {
    this.body = scene.add.container(240, 141);
    this.layers = Array.from({ length: 9 }, () =>
      scene.add
        .image(0, 0, 'inventory-gear', 'travellers-tunic')
        .setOrigin(0.5, 58 / 64)
        .setScale(1.5),
    );
    this.body.add(this.layers);
    scene.tweens.add({
      targets: this.body,
      scaleY: 1.015,
      duration: 1450,
      yoyo: true,
      ease: 'Sine.easeInOut',
      repeat: -1,
    });
  }
  dress(gear: EquipmentDef[]) {
    this.notice?.destroy();
    this.notice = undefined;
    const id = (slot: EquipmentDef['slot']) => gear.find((item) => item.slot === slot)?.id;
    const parts = [
      id('pants') ?? 'linen-pants',
      id('armour') ?? 'travellers-tunic',
      this.hero,
      id('head') === 'trail-hood' ? undefined : id('head'),
      id('boots') ?? 'walking-boots',
      id('weapon'),
      id('gloves') ?? 'hand-wraps',
      id('necklace'),
      id('ring'),
    ];
    parts.forEach((part, index) => {
      const layer = this.layers[index];
      layer.setVisible(!!part && layer.texture.has(part));
      if (part && layer.visible) layer.setFrame(part);
    });
  }
  celebrate() {
    const notice = this.scene.add
      .text(240, 162, 'Equipped', {
        ...TEXT.small,
        backgroundColor: '#112332',
        color: '#98ffd0',
        padding: { x: 6, y: 1 },
      })
      .setOrigin(0.5);
    this.notice = notice;
    this.scene.tweens.add({
      targets: notice,
      delay: 480,
      duration: 320,
      alpha: 0,
      onComplete: () => notice.destroy(),
    });
    for (let i = 0; i < 5; i++) {
      const x = 240 + Math.round(Math.cos(i * 2.4) * 34);
      const y = 78 + ((i * 17) % 60);
      const spark = this.scene.add.graphics();
      diamond(spark, x, y, 1, GOLD_PIXEL);
      this.scene.tweens.add({
        targets: spark,
        y: -24,
        alpha: 0,
        duration: 440 + 20 * i,
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }
}

const GLYPHS = {
  heart: [
    '.xx...xx.',
    'xhhxxxhhx',
    'xhxxxxxxx',
    'xxxxxxxxx',
    '.xxxxxxx.',
    '..xxxxx..',
    '...xxx...',
    '....x....',
  ],
  drop: [
    '....x....',
    '...xxx...',
    '...xxx...',
    '..xhxxx..',
    '.xhxxxxx.',
    '.xhxxxxx.',
    '.xxxxxxx.',
    '..xxxxx..',
    '...xxx...',
  ],
  star: [
    '....x....',
    '...xxx...',
    'xxxxhxxxx',
    '.xxhhhxx.',
    '..xxhxx..',
    '..xxxxx..',
    '.xxx.xxx.',
    '.x.....x.',
  ],
  blade: [
    '.......xx',
    '......xhx',
    '.....xhx.',
    '....xhx..',
    '.x.xhx...',
    '..xhx....',
    '..xxx....',
    '.x...x...',
    'x........',
  ],
  shield: [
    '....x....',
    '.xxxxxxx.',
    '.xhhhhxx.',
    '.xhhhxxx.',
    '.xhhhxxx.',
    '.xxhhxxx.',
    '..xxhxx..',
    '...xxx...',
    '....x....',
  ],
  crit: [
    '..xxxxx..',
    '.x.....x.',
    'x...x...x',
    'x..xhx..x',
    'x.xhhhx.x',
    'x..xhx..x',
    'x...x...x',
    '.x.....x.',
    '..xxxxx..',
  ],
  speed: [
    '..xxx.xxx',
    '.xhhxxhx.',
    'xxhhxxx..',
    '.xxxxxx..',
    '..xxxxx..',
    '....xx...',
    '...xx....',
    '..xx.....',
  ],
};
export function glyph(
  g: Graphics,
  kind: keyof typeof GLYPHS,
  x: number,
  y: number,
  colour: number,
) {
  GLYPHS[kind].forEach((row, j) =>
    [...row].forEach((pixel, i) => {
      if (pixel !== '.')
        g.fillStyle(pixel === 'h' ? 0xfff7dc : colour).fillRect(x + i, y + j, 1, 1);
    }),
  );
}
