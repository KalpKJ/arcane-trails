import Phaser from 'phaser';
import type { Player } from '../../entities/Player';

/** How long each frame of the wake clip is held. He sleeps, stirs, then gets up briskly. */
const HOLD_MS = [1300, 420, 260, 200, 200, 420, 200, 170, 150, 150, 180, 160, 260];
/** The frames over which the quilt is folded back, before his legs come over the edge. */
const FOLD = { from: 1, to: 5 };

/** The wake frames share a fixed canvas over the bed. The last one lands on the player's feet. */
export function wakeAtHome(
  scene: Phaser.Scene,
  player: Player,
  ready: () => void,
  seated = false,
): void {
  player.disableBody(true, true);
  const sleeper = scene.add.image(108, 92, 'waking', seated ? FOLD.to : 0).setOrigin(0);
  const quilt = scene.add.image(0, 0, 'room-home').setOrigin(0);
  quilt.setVisible(!seated).setCrop(125, 99, 46, 39);
  const starts = HOLD_MS.map((_, i) => HOLD_MS.slice(0, i).reduce((a, b) => a + b, 0));
  const total = HOLD_MS.reduce((a, b) => a + b, 0);
  const from = seated ? starts[FOLD.to] : 0;
  scene.tweens.addCounter({
    from,
    to: total,
    duration: total - from,
    onUpdate: (tween) => {
      const now = tween.getValue() ?? 0;
      sleeper.setFrame(starts.filter((start) => start <= now).length - 1);
      const folded = Phaser.Math.Clamp(
        (now - starts[FOLD.from]) / (starts[FOLD.to] - starts[FOLD.from]),
        0,
        1,
      );
      const edge = 125 + Math.round(46 * folded);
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
