import type Phaser from 'phaser';
import type { Player } from '../../entities/Player';

/** The actor on the mattress is visual only. The player body stays on clear floor. */
export function wakeAtHome(scene: Phaser.Scene, player: Player, ready: () => void): void {
  player.disableBody(true, true);
  const sleeper = scene.add
    .image(125, 116, player.classDef.texture, 0)
    .setAngle(-90)
    .setCrop(16, 0, 14, 48);
  // Reuse the painted quilt as a foreground layer, leaving the head on the pillow.
  const quilt = scene.add.image(0, 0, 'room-home').setOrigin(0).setCrop(129, 99, 42, 39);
  scene.tweens.chain({
    targets: sleeper,
    tweens: [
      { y: 114, duration: 650, yoyo: true, ease: 'Sine.easeInOut' },
      {
        angle: -35,
        onStart: () => sleeper.setCrop(),
        x: 139,
        y: 107,
        duration: 420,
        ease: 'Sine.easeOut',
      },
      { angle: 0, x: 145, y: 113, duration: 320, onStart: () => quilt.destroy() },
      { y: 108, x: 149, delay: 400, duration: 150 },
      { x: player.x, y: player.y, duration: 300, ease: 'Quad.easeIn' },
    ],
    onComplete: () => {
      sleeper.destroy();
      player.enableBody(false, player.x, player.y, true, true);
      ready();
    },
  });
}
