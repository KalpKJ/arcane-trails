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
