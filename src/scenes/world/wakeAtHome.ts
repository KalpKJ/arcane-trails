import type Phaser from 'phaser';
import type { Player } from '../../entities/Player';

/** The opening leaves him sitting up, so the clip starts there and he gets out briskly. */
const FIRST_FRAME = 5;
const HOLD_MS = [700, 200, 170, 150, 150, 180, 160, 260];

/** The wake frames share a fixed canvas over the bed. The last one lands on the player's feet. */
export function wakeAtHome(scene: Phaser.Scene, player: Player, ready: () => void): void {
  player.disableBody(true, true);
  const sleeper = scene.add.image(108, 92, 'waking', FIRST_FRAME).setOrigin(0);
  const starts = HOLD_MS.map((_, i) => HOLD_MS.slice(0, i).reduce((a, b) => a + b, 0));
  const total = HOLD_MS.reduce((a, b) => a + b, 0);
  scene.tweens.addCounter({
    from: 0,
    to: total,
    duration: total,
    onUpdate: (tween) => {
      const now = tween.getValue() ?? 0;
      sleeper.setFrame(FIRST_FRAME + starts.filter((start) => start <= now).length - 1);
    },
    onComplete: () => {
      sleeper.destroy();
      player.enableBody(false, player.x, player.y, true, true);
      ready();
    },
  });
}
