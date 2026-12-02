import type Phaser from 'phaser';
import { OUTLINE, TEXT } from './text';

export type DamageKind = 'normal' | 'crit' | 'player' | 'heal';

const COLOURS: Record<DamageKind, string> = {
  normal: '#f2ead3',
  crit: '#ffd75e',
  player: '#ff6b6b',
  heal: '#8fe07a',
};

/** Draw damage numbers above everything in the world. */
const DEPTH = 1_000_000;

/** A number that pops up at (x, y), floats upward and fades out. */
export function showDamageNumber(
  scene: Phaser.Scene,
  x: number,
  y: number,
  amount: number,
  kind: DamageKind,
): void {
  const label = kind === 'crit' ? `${amount}!` : kind === 'heal' ? `+${amount}` : `${amount}`;
  const text = scene.add
    .text(Math.round(x), Math.round(y - 10), label, {
      ...TEXT.small,
      ...OUTLINE,
      color: COLOURS[kind],
    })
    .setOrigin(0.5, 1)
    .setDepth(DEPTH);

  // A small random sideways drift stops numbers from stacking on top of each other.
  const drift = (Math.random() - 0.5) * 10;
  scene.tweens.add({
    targets: text,
    x: text.x + drift,
    y: text.y - 14,
    alpha: { from: 1, to: 0 },
    scale: kind === 'crit' ? { from: 1.5, to: 1 } : 1,
    duration: 650,
    ease: 'Cubic.Out',
    onComplete: () => text.destroy(),
  });
}
