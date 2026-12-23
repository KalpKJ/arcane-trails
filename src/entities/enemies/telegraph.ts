import type Phaser from 'phaser';
type Graphics = Phaser.GameObjects.Graphics;
const INK = 0x371b31,
  DANGER = 0xff6955,
  HOT = 0xffe79b;
export interface Telegraph {
  draw(progress: number): void;
  destroy(): void;
}

/** Brackets stay at the damage radius. Their closing gap is the time left to dodge. */
export function telegraphCircle(
  scene: Phaser.Scene,
  x: number,
  y: number,
  r: number,
  colour = DANGER,
): Telegraph {
  const g = scene.add.graphics().setDepth(9);
  const draw = (p: number) => {
    const rim = p > 0.78 ? HOT : colour;
    g.clear()
      .fillStyle(INK, 0.32)
      .fillCircle(x, y, r)
      .fillStyle(colour, 0.24)
      .fillCircle(x, y, r * p)
      .lineStyle(3, INK, 0.85)
      .strokeCircle(x, y, r)
      .lineStyle(1, rim)
      .strokeCircle(x, y, r)
      .lineStyle(1, colour, 0.86)
      .strokeCircle(x, y, r * p);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        dx = Math.cos(a),
        dy = Math.sin(a);
      const d = r + 6 * (1 - p);
      g.lineStyle(2, HOT).lineBetween(
        x + dx * (d - 3),
        y + dy * (d - 3),
        x + dx * (d + 2),
        y + dy * (d + 2),
      );
    }
  };
  draw(0);
  return { draw, destroy: () => g.destroy() };
}

/** The same warning can track a moving target, then hold its final heading for the launch. */
export function lane(g: Graphics, length: number, width: number, p: number, colour = DANGER) {
  const half = width / 2,
    edge = p > 0.75 ? HOT : colour;
  g.clear()
    .fillStyle(INK, 0.35)
    .fillRect(0, -half, length, width)
    .fillStyle(colour, 0.28)
    .fillRect(0, -half, length * p, width)
    .lineStyle(3, INK, 0.8)
    .strokeRect(0, -half, length, width)
    .lineStyle(1, edge)
    .strokeRect(0, -half, length, width);
  const size = Math.min(5, half - 2);
  for (let x = length - 5; x > 10; x -= 20) chevron(g, x, 0, 1, size, x <= length * p ? HOT : edge);
  g.fillStyle(HOT, 0.88).fillRect(Math.round(length * p) - 1, -half, 2, width);
}
export function chevron(
  g: Graphics,
  x: number,
  y: number,
  dir: number,
  size: number,
  colour: number,
) {
  g.lineStyle(2, colour)
    .lineBetween(x - dir * size, y - size, x, y)
    .lineBetween(x, y, x - dir * size, y + size);
}
export function telegraphLine(
  scene: Phaser.Scene,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
): Telegraph {
  const g = scene.add.graphics().setDepth(9).setPosition(x, y).setRotation(angle);
  const draw = (p: number) => lane(g, length, width, p);
  draw(0);
  return { draw, destroy: () => g.destroy() };
}
