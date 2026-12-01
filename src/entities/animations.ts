import type Phaser from 'phaser';
import { TextureKey } from '../assets';
import type { Direction } from '../utils/vector';
import { WOLF_RUN_ANIM } from './enemies/Wolf';

/** Row of each facing in player.png. Each row has 3 frames: stand, step A, step B. */
const PLAYER_ROWS: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };
const FRAMES_PER_ROW = 3;

export const playerAnim = {
  walk: (d: Direction) => `player-walk-${d}`,
  idle: (d: Direction) => `player-idle-${d}`,
};

export function createAnimations(scene: Phaser.Scene): void {
  for (const [direction, row] of Object.entries(PLAYER_ROWS) as [Direction, number][]) {
    const first = row * FRAMES_PER_ROW;
    scene.anims.create({
      key: playerAnim.walk(direction),
      frames: scene.anims.generateFrameNumbers(TextureKey.Player, {
        frames: [first + 1, first, first + 2, first],
      }),
      frameRate: 8,
      repeat: -1,
    });
    scene.anims.create({
      key: playerAnim.idle(direction),
      frames: [{ key: TextureKey.Player, frame: first }],
    });
  }

  scene.anims.create({
    key: WOLF_RUN_ANIM,
    frames: scene.anims.generateFrameNumbers(TextureKey.Wolf, { frames: [0, 1] }),
    frameRate: 8,
    repeat: -1,
  });
}
