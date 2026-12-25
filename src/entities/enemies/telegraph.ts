import type Phaser from 'phaser';
import { paint, type Ink } from '../pixelShapes';

type Graphics = Phaser.GameObjects.Graphics;

const DANGER = 0xff6955;
/** What every warning turns in the last moments before it lands. */
const HOT = 0xffe79b;
const HOT_AT = 0.75;
const CHEVRON = { gap: 22, reach: 5, march: 12 } as const;

/** A shape on the ground that fills up as an attack gets closer. */
export interface Telegraph {
  draw(progress: number): void;
  destroy(): void;
}

/** `ground` is in danger, `filled` counts down to the hit and `rim` is the edge of the damage. */
function inks(colour: number, p: number) {
  const ink = (c: number, alpha: number): Ink => ({ colour: c, alpha });
  return {
    ground: ink(colour, 0.2),
    filled: ink(colour, 0.44),
    front: ink(colour, 0.95),
    rim: ink(p > HOT_AT ? HOT : colour, 1),
    hot: ink(HOT, 1),
  };
}

export function circle(g: Graphics, x: number, y: number, r: number, p: number, colour = DANGER) {
  const { ground, filled, front, rim } = inks(colour, p);
  paint(g, x, y, r, r, (dx, dy) => {
    const d = Math.hypot(dx, dy);
    if (d > r) return null;
    if (d > r - 1.5) return rim;
    if (d > r * p) return ground;
    return d > r * p - 1.2 ? front : filled;
  });
}

/** A strip starting at (x, y), with arrows marching the way the attack will travel. */
export function lane(
  g: Graphics,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  p: number,
  colour = DANGER,
) {
  const { ground, filled, rim, hot } = inks(colour, p);
  const half = width / 2;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const reach = Math.min(CHEVRON.reach, half - 3);
  const cx = x + (cos * length) / 2,
    cy = y + (sin * length) / 2;
  const rx = (Math.abs(cos) * length + Math.abs(sin) * width) / 2;
  const ry = (Math.abs(sin) * length + Math.abs(cos) * width) / 2;
  paint(g, cx, cy, rx, ry, (dx, dy) => {
    const along = dx * cos + dy * sin + length / 2;
    const across = Math.abs(dy * cos - dx * sin);
    if (along < 0 || along > length || across > half) return null;
    if (across > half - 1 || along < 1 || along > length - 1) return rim;
    const step = (along + across - p * CHEVRON.march + length) % CHEVRON.gap;
    const reached = along <= length * p;
    if (across <= reach && step < 2) return reached ? hot : rim;
    return reached ? filled : ground;
  });
}

/** A slice of a circle, for a swipe. */
export function wedge(
  g: Graphics,
  x: number,
  y: number,
  r: number,
  aim: number,
  halfAngle: number,
  p: number,
  colour = DANGER,
) {
  const { ground, filled, front, rim } = inks(colour, p);
  const cos = Math.cos(aim),
    sin = Math.sin(aim);
  paint(g, x, y, r, r, (dx, dy) => {
    const d = Math.hypot(dx, dy);
    if (d > r) return null;
    const ahead = dx * cos + dy * sin;
    const side = Math.abs(dy * cos - dx * sin);
    // Distance to the nearer straight edge, positive on the inside.
    const inside = ahead * Math.sin(halfAngle) - side * Math.cos(halfAngle);
    if (inside < 0) return null;
    if (d > r - 1.5 || inside < 1) return rim;
    if (d > r * p) return ground;
    return d > r * p - 1.2 ? front : filled;
  });
}

function telegraph(scene: Phaser.Scene, shape: (g: Graphics, p: number) => void): Telegraph {
  const g = scene.add.graphics().setDepth(9);
  const draw = (p: number) => shape(g.clear(), p);
  draw(0);
  return { draw, destroy: () => g.destroy() };
}

export const telegraphCircle = (
  scene: Phaser.Scene,
  x: number,
  y: number,
  r: number,
  colour?: number,
) => telegraph(scene, (g, p) => circle(g, x, y, r, p, colour));

export const telegraphLine = (
  scene: Phaser.Scene,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
) => telegraph(scene, (g, p) => lane(g, x, y, angle, length, width, p));
