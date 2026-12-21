import type Phaser from 'phaser';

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
 * The background for a screen that fills the view: the inventory, the shop, the settings.
 *
 * Deliberately plain. A carved frame was tried here and it fought the content for the eye
 * on a 480x270 screen, where a border wide enough to look carved is a tenth of the width.
 * Flat ink, one hairline rule, and the screen's own text does the work.
 */
export function windowPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.97,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(0x0b0e18, alpha)
    .fillRect(x, y, w, h)
    .lineStyle(1, 0x6d6185, 0.9)
    .strokeRect(x + 1.5, y + 1.5, w - 3, h - 3)
    .lineStyle(1, 0xe8c46a, 0.35)
    .strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  return scene.add.graphics();
}
