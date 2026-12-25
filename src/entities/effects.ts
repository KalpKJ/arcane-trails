import type Phaser from 'phaser';
import { EFFECTS, type EffectSheet } from '../data/effects';
import type { Vec2 } from '../utils/vector';

/** Headings painted between flying right and flying down. The other quarters are mirrored. */
const HEADINGS = 8;

const turned = (key: string) => `${key}-turned`;

/** Frame shown before a shot has room for its wake. */
const bare = (sheet: EffectSheet, row: number) => row * (sheet.frames + 1) + sheet.frames;

export function createEffects(scene: Phaser.Scene): void {
  for (const [key, sheet] of Object.entries(EFFECTS)) {
    const { frames, fps, loop, shot } = sheet;
    const repeat = loop ? -1 : 0;
    if (shot === undefined) {
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(key, { start: 0, end: frames - 1 }),
        frameRate: fps,
        repeat,
      });
      continue;
    }
    bakeHeadings(scene, key, sheet, shot);
    for (let row = 0; row <= HEADINGS; row++) {
      const start = row * (frames + 1);
      scene.anims.create({
        key: `${key}-${row}`,
        frames: scene.anims.generateFrameNumbers(turned(key), { start, end: start + frames - 1 }),
        frameRate: fps,
        repeat,
      });
    }
  }
}

/**
 * Turning a sprite as it is drawn tilts its pixels off the grid everything else sits on, so
 * each heading is worked out once here, a whole pixel at a time.
 */
function bakeHeadings(scene: Phaser.Scene, key: string, sheet: EffectSheet, shot: number): void {
  const [w, h] = sheet.frame;
  const [ax, ay] = sheet.anchor;
  const reach = Math.ceil(Math.hypot(ax, h));
  const size = reach * 2 + 1;
  const columns = sheet.frames + 1;
  const source = document.createElement('canvas');
  source.width = w * sheet.frames;
  source.height = h;
  const from = source.getContext('2d');
  const texture = scene.textures.createCanvas(turned(key), size * columns, size * (HEADINGS + 1));
  if (!from || !texture) throw new Error('No canvas to turn ' + key + ' on');
  from.drawImage(scene.textures.get(key).getSourceImage() as HTMLImageElement, 0, 0);
  const paint = new Uint32Array(from.getImageData(0, 0, source.width, h).data.buffer);
  const context = texture.getContext();
  const image = context.createImageData(texture.width, texture.height);
  const out = new Uint32Array(image.data.buffer);

  for (let row = 0; row <= HEADINGS; row++) {
    const angle = (row / HEADINGS) * (Math.PI / 2);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let column = 0; column < columns; column++) {
      const wake = column < sheet.frames;
      const left = column * size;
      const top = row * size;
      texture.add(row * columns + column, 0, left, top, size, size);
      for (let dy = -reach; dy <= reach; dy++)
        for (let dx = -reach; dx <= reach; dx++) {
          const x = ax + Math.round(dx * cos + dy * sin);
          const y = ay + Math.round(dy * cos - dx * sin);
          if (x < 0 || x >= w || y < 0 || y >= h) continue;
          // Rounded off at the back, or a flame would look sawn in half.
          if (!wake && x < ax && ((ax - x) / shot) ** 2 + ((y - ay) / h) ** 2 * 4 > 1) continue;
          out[(top + dy + reach) * texture.width + left + dx + reach] =
            paint[y * source.width + (wake ? column * w : 0) + x]!;
        }
    }
  }
  context.putImageData(image, 0, 0);
  texture.refresh();
}

/** Points a sprite along `direction`, without its wake. */
export function aimShot(sprite: Phaser.GameObjects.Sprite, key: string, { x, y }: Vec2): string {
  const row = Math.round((Math.atan2(Math.abs(y), Math.abs(x)) / (Math.PI / 2)) * HEADINGS);
  sprite.anims.stop();
  sprite
    .setTexture(turned(key), bare(EFFECTS[key]!, row))
    .setFlip(x < 0, y < 0)
    .setOrigin(0.5);
  return `${key}-${row}`;
}

/** Plays an effect once on the spot and clears it away. */
export function playEffect(
  scene: Phaser.Scene,
  key: string,
  x: number,
  y: number,
  depth = y,
): Phaser.GameObjects.Sprite {
  const [ax, ay] = EFFECTS[key]!.anchor;
  const sprite = scene.add
    .sprite(Math.round(x), Math.round(y), key)
    .setDisplayOrigin(ax, ay)
    .setDepth(depth)
    .play(key);
  sprite.once('animationcomplete', () => sprite.destroy());
  return sprite;
}
