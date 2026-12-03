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

  bake(TextureKey.LightOrb, 10, 10, () => {
    g.fillStyle(0xffe08a, 0.35).fillCircle(5, 5, 5);
    g.fillStyle(0xfff2c0).fillCircle(5, 5, 3);
    g.fillStyle(0xffffff).fillCircle(5, 5, 1.5);
  });

  // A small red flask.
  bake(TextureKey.Potion, 10, 12, () => {
    g.fillStyle(0x2a1f2e).fillRect(3, 0, 4, 4).fillCircle(5, 7.5, 4.5);
    g.fillStyle(0xc8b896).fillRect(4, 1, 2, 2);
    g.fillStyle(0xd94f4f).fillCircle(5, 7.5, 3.5);
    g.fillStyle(0xff9a9a).fillRect(3, 6, 1, 2);
  });

  createLightGlow(scene);
  createVignette(scene);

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

/**
 * A soft radial gradient used by the lighting system to erase darkness. Drawn on a canvas
 * because Graphics can't do smooth gradients. Solid in the middle, fading to nothing at the
 * edge, so lights have a bright core and a gentle falloff.
 */
function createLightGlow(scene: Phaser.Scene): void {
  const size = 128;
  const texture = scene.textures.createCanvas(TextureKey.LightGlow, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  const r = size / 2;
  const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,0.85)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  texture.refresh();
}

/**
 * A soft vignette: clear through the middle, darkening towards the corners. Stretched over the
 * screen it gently frames the view, which reads calmer than a flat, evenly-lit scene.
 */
function createVignette(scene: Phaser.Scene): void {
  const size = 256;
  const texture = scene.textures.createCanvas(TextureKey.Vignette, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  const r = size / 2;
  const gradient = ctx.createRadialGradient(r, r, r * 0.55, r, r, r);
  gradient.addColorStop(0, 'rgba(10,8,18,0)');
  gradient.addColorStop(0.8, 'rgba(10,8,18,0.28)');
  gradient.addColorStop(1, 'rgba(8,6,14,0.75)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  texture.refresh();
}
