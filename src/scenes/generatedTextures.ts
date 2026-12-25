import type Phaser from 'phaser';
import { TextureKey } from '../assets';

/** The two textures that are plain shapes: a spark, and the falloff of a light. */
export function createGeneratedTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff).fillRect(0, 0, 2, 2).generateTexture(TextureKey.Pixel, 2, 2);
  g.destroy();
  createLightGlow(scene);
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
