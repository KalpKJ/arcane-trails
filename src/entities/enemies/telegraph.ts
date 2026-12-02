import type Phaser from 'phaser';

/** Drawn just above the ground tiles but below every character. */
const TELEGRAPH_DEPTH = 1;
const DANGER = 0xff3b3b;

/**
 * A warning shape on the ground. The outline appears at once and the inside fills up
 * over `durationMs`, so the player can read exactly when the attack lands.
 */
export interface Telegraph {
  destroy(): void;
}

/** A circle centred on (x, y). */
export function telegraphCircle(
  scene: Phaser.Scene,
  x: number,
  y: number,
  radius: number,
  durationMs: number,
): Telegraph {
  const g = scene.add.graphics().setDepth(TELEGRAPH_DEPTH);
  const progress = { value: 0 };
  const draw = () => {
    g.clear();
    g.fillStyle(DANGER, 0.18).fillCircle(x, y, radius);
    g.fillStyle(DANGER, 0.35).fillCircle(x, y, radius * progress.value);
    g.lineStyle(1, DANGER, 0.9).strokeCircle(x, y, radius);
  };
  draw();
  const tween = scene.tweens.add({
    targets: progress,
    value: 1,
    duration: durationMs,
    onUpdate: draw,
  });
  return {
    destroy: () => {
      tween.remove();
      g.destroy();
    },
  };
}

/** A strip starting at (x, y) pointing along `angle` (radians). */
export function telegraphLine(
  scene: Phaser.Scene,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  durationMs: number,
): Telegraph {
  const g = scene.add.graphics().setDepth(TELEGRAPH_DEPTH).setPosition(x, y).setRotation(angle);
  const progress = { value: 0 };
  const draw = () => {
    g.clear();
    g.fillStyle(DANGER, 0.18).fillRect(0, -width / 2, length, width);
    g.fillStyle(DANGER, 0.35).fillRect(0, -width / 2, length * progress.value, width);
    g.lineStyle(1, DANGER, 0.9).strokeRect(0, -width / 2, length, width);
  };
  draw();
  const tween = scene.tweens.add({
    targets: progress,
    value: 1,
    duration: durationMs,
    onUpdate: draw,
  });
  return {
    destroy: () => {
      tween.remove();
      g.destroy();
    },
  };
}
