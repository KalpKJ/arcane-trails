import type Phaser from 'phaser';
import { TextureKey } from '../assets';

/** Where the frame's decorated border ends and its flat interior begins, measured off the art. */
const WINDOW_INSET = 19;
const WINDOW_TEXTURE = TextureKey.Window;

/** Inset brass corners sit on whole design pixels at every render scale. */
export function panel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.94,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(0x090d18, 0.48).fillRect(x + 1, y + 2, w, h);
  g.fillStyle(0x111724, alpha).fillRect(x, y, w, h);
  g.lineStyle(1, 0x756048).strokeRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle(0xffd888);
  for (const dx of [0, w - 1]) {
    for (const dy of [0, h - 1]) {
      g.fillRect(x + dx - (dx ? 5 : 0), y + dy, 6, 1);
      g.fillRect(x + dx, y + dy - (dy ? 5 : 0), 1, 6);
      g.fillRect(x + dx + (dx ? -3 : 2), y + dy + (dy ? -3 : 2), 2, 2);
    }
  }
  return g;
}

/**
 * The drawn window frame, stretched to any size. Its border is 35 px of carved timber and
 * brass, so it suits the screens that fill the view - the inventory, the shop, the settings
 * - and not the HUD boxes or the dialogue strip, which are shorter than two borders and
 * keep the plain `panel` above.
 *
 * Returns a Graphics on top of the frame, so callers can keep drawing their own trim.
 */
export function windowPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 1,
): Phaser.GameObjects.Graphics {
  scene.add
    .nineslice(
      x,
      y,
      WINDOW_TEXTURE,
      undefined,
      w,
      h,
      WINDOW_INSET,
      WINDOW_INSET,
      WINDOW_INSET,
      WINDOW_INSET,
    )
    .setOrigin(0)
    .setAlpha(alpha);
  return scene.add.graphics();
}
