import type Phaser from 'phaser';
type Graphics = Phaser.GameObjects.Graphics;
export function diamond(g: Graphics, x: number, y: number, size: number, colour: number) {
  g.fillStyle(colour);
  for (let dy = -size; dy <= size; dy++) {
    const w = size - Math.abs(dy);
    g.fillRect(x - w, y + dy, w * 2 + 1, 1);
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
