import Phaser from 'phaser';
import type { Player } from '../../entities/Player';

/** The mattress poses share a fixed canvas. The last pose lands on the player's feet. */
export function wakeAtHome(scene: Phaser.Scene, player: Player, ready: () => void): void {
  player.disableBody(true, true);
  const sleeper = scene.add.image(108, 92, 'waking', 0).setOrigin(0);
  const quilt = scene.add.image(0, 0, 'room-home').setOrigin(0);
  scene.tweens.addCounter({
    from: 0,
    to: 63,
    duration: 3950,
    onUpdate: (tween) => {
      const frame = Math.round(tween.getValue() ?? 0);
      sleeper.setFrame(frame);
      // Fold back the quilt as the knees rise, before swinging both feet out.
      const edge = 125 + Math.round(44 * Phaser.Math.Clamp((frame - 19) / 15, 0, 1));
      quilt.setCrop(edge, 99, 171 - edge, 39);
    },
    onComplete: () => {
      quilt.destroy();
      sleeper.destroy();
      player.enableBody(false, player.x, player.y, true, true);
      ready();
    },
  });
}
