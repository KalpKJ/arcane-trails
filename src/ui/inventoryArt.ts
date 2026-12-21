import type Phaser from 'phaser';
import type { ClassId } from '../data/classes';
import type { EquipmentDef } from '../data/items';
import { TEXT } from './text';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';

export const GOLD = '#ffda87';
export const TEXT_COLOUR = '#fff3d9';
export const MUTED = '#b4b3cf';
export const BRASS = 0xad804b;
export const LINE = 0x49405a;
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
  const g = scene.add.graphics();
  const w = GAME_WIDTH,
    h = GAME_HEIGHT;
  g.fillStyle(0x0b0c18).fillRect(0, 0, w, h);
  g.fillStyle(0x161528).fillRect(4, 4, w - 8, h - 8);
  g.fillStyle(0x101120).fillRect(6, 35, w - 12, 151);
  g.fillStyle(0x1b192e).fillRect(6, 187, w - 12, 50);
  g.lineStyle(1, BRASS).strokeRect(3.5, 3.5, w - 7, h - 7);
  g.lineStyle(1, LINE).strokeRect(6.5, 6.5, w - 13, h - 13);
  for (const y of [34, 186, 237]) g.fillStyle(LINE).fillRect(7, y, w - 14, 1);
  for (const x of [133, 346]) {
    g.fillStyle(LINE).fillRect(x, 48, 1, 124);
    for (const y of [48, 172]) diamond(g, x, y, 2, BRASS);
  }
  for (const sx of [1, -1]) {
    const edge = sx === 1 ? 4 : w - 5;
    for (const sy of [1, -1]) {
      const top = sy === 1 ? 4 : h - 5;
      for (const [a, b] of [
        [0, 15],
        [3, 9],
        [6, 4],
      ]) {
        for (let j = 0; j < b; j++) {
          g.fillStyle(a === 3 ? BRASS : GOLD_PIXEL)
            .fillRect(edge + sx * a, top + sy * j, 1, 1)
            .fillRect(edge + sx * j, top + sy * a, 1, 1);
        }
      }
      diamond(g, edge + sx * 5, top + sy * 5, 2, GOLD_PIXEL);
    }
    const x = 240 + sx * 46;
    g.fillStyle(BRASS).fillRect(Math.min(x, x + sx * 49), 20, 49, 1);
    for (const [offset, size] of [
      [0, 2],
      [37, 1],
      [46, 3],
      [53, 1],
    ])
      diamond(g, x + offset * sx, 20, size, GOLD_PIXEL);
  }
  scene.add.image(240, 110, 'inventory-arch');
  // Sparse drifting lights between the trees and the character.
  for (let i = 0; i < 14; i++) {
    const spark = scene.add
      .rectangle(192 + ((i * 37) % 97), 99 + ((i * 13) % 65), 2, 2, 0xffdc88)
      .setAlpha(0);
    scene.tweens.add({
      targets: spark,
      y: spark.y - 15,
      alpha: 0.85,
      duration: 1400 + (i % 6) * 220,
      delay: i * 163,
      yoyo: true,
      repeat: -1,
    });
  }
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
    this.body = scene.add.container(240, 171);
    this.layers = Array.from({ length: 5 }, () =>
      scene.add
        .image(0, 0, 'inventory-gear', 'travellers-tunic')
        .setOrigin(0.5, 58 / 64)
        .setScale(2),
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
      id('armour') ?? 'travellers-tunic',
      this.hero,
      id('weapon'),
      this.hero + '-hands',
      id('accessory'),
    ];
    parts.forEach((part, index) => {
      const layer = this.layers[index];
      layer.setVisible(!!part && layer.texture.has(part));
      if (part && layer.visible) layer.setFrame(part);
    });
  }
  celebrate() {
    const notice = this.scene.add
      .text(240, 175, 'Equipped', {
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
    for (let i = 0; i < 12; i++) {
      const x = 240 + Math.round(Math.cos(i * 2.4) * 34);
      const y = 91 + ((i * 17) % 78);
      const spark = this.scene.add.graphics();
      diamond(spark, x, y, i % 3 === 0 ? 2 : 1, GOLD_PIXEL);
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
