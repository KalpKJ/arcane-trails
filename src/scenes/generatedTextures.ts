import type Phaser from 'phaser';
import { TextureKey } from '../assets';

/**
 * Small effect textures drawn in code. These are effects rather than character art,
 * so they stay generated even after real sprites arrive.
 */
export function createGeneratedTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);

  const bake = (key: string, width: number, height: number, draw: () => void): void => {
    g.clear();
    draw();
    g.generateTexture(key, width, height);
  };

  bake(TextureKey.Pixel, 2, 2, () => {
    g.fillStyle(0xffffff).fillRect(0, 0, 2, 2);
  });

  // White ring, tinted and scaled for explosions.
  bake(TextureKey.Ring, 64, 64, () => {
    g.lineStyle(3, 0xffffff).strokeCircle(32, 32, 30);
  });

  bake(TextureKey.ArcaneBolt, 8, 8, () => {
    g.fillStyle(0x6a3cc8).fillCircle(4, 4, 4);
    g.fillStyle(0xb58cff).fillCircle(4, 4, 3);
    g.fillStyle(0xf2e8ff).fillCircle(4, 4, 1.5);
  });

  bake(TextureKey.Fireball, 12, 12, () => {
    g.fillStyle(0xb8321c).fillCircle(6, 6, 6);
    g.fillStyle(0xff7a2a).fillCircle(6, 6, 4.5);
    g.fillStyle(0xffd75e).fillCircle(6, 6, 2.5);
  });

  // Arrows point right (+x); rotated to their flight direction.
  bake(TextureKey.Arrow, 12, 5, () => {
    g.fillStyle(0xd8d0b8).fillRect(0, 1, 2, 1).fillRect(0, 3, 2, 1); // fletching
    g.fillStyle(0x8a5a2b).fillRect(1, 2, 8, 1); // shaft
    g.fillStyle(0xcfd4dc).fillTriangle(8, 0, 12, 2.5, 8, 5); // head
  });

  bake(TextureKey.PiercingArrow, 14, 7, () => {
    g.fillStyle(0x9fe8ff, 0.5).fillRect(0, 1, 10, 5);
    g.fillStyle(0xe8fbff).fillRect(0, 3, 10, 1);
    g.fillStyle(0xffffff).fillTriangle(9, 0, 14, 3.5, 9, 7);
  });

  g.destroy();
}
