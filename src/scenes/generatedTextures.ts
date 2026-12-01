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

  bake(TextureKey.Coin, 8, 8, () => {
    g.fillStyle(0x8a5a1c).fillCircle(4, 4, 4);
    g.fillStyle(0xf0c040).fillCircle(4, 4, 3);
    g.fillStyle(0xfff2a8).fillRect(3, 2, 1, 2);
  });

  bake(TextureKey.Satchel, 12, 12, () => {
    g.fillStyle(0x2a1f2e).fillRoundedRect(1, 3, 10, 9, 3);
    g.fillStyle(0x8a5a2b).fillRoundedRect(2, 4, 8, 7, 2);
    g.fillStyle(0x5e3b1c).fillRect(4, 1, 4, 3);
    g.fillStyle(0xf0c040).fillRect(5, 6, 2, 2);
  });

  // Item icons are drawn in light greys and tinted with each item's colour.
  bake(TextureKey.ItemWeapon, 12, 12, () => {
    g.lineStyle(2, 0x2a1f2e).lineBetween(2, 10, 10, 2);
    g.lineStyle(1, 0xffffff).lineBetween(2, 10, 10, 2);
    g.fillStyle(0xffffff).fillCircle(10, 2, 2);
  });

  bake(TextureKey.ItemArmour, 12, 12, () => {
    g.fillStyle(0x2a1f2e).fillRect(1, 1, 10, 11);
    g.fillStyle(0xffffff).fillRect(2, 2, 8, 9);
    g.fillStyle(0xbdbdbd).fillRect(2, 2, 2, 3).fillRect(8, 2, 2, 3).fillRect(5, 5, 2, 6);
  });

  bake(TextureKey.ItemAccessory, 12, 12, () => {
    g.lineStyle(3, 0x2a1f2e).strokeCircle(6, 7, 3.5);
    g.lineStyle(1.5, 0xffffff).strokeCircle(6, 7, 3.5);
    g.fillStyle(0xffffff).fillCircle(6, 3, 1.5);
  });

  g.destroy();
}
