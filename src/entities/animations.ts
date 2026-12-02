import type Phaser from 'phaser';
import { TextureKey } from '../assets';
import type { Direction } from '../utils/vector';
import { WOLF_RUN_ANIM } from './enemies/Wolf';

/** Row of each facing in a character sheet. Each row has 3 frames: stand, step A, step B. */
const CHARACTER_ROWS: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };
const FRAMES_PER_ROW = 3;

/** Every sheet that uses the shared character layout. */
const CHARACTER_SHEETS = [
  TextureKey.Player,
  TextureKey.PlayerArcanist,
  TextureKey.PlayerHunter,
  TextureKey.NpcGuildmaster,
  TextureKey.NpcAssistant,
  TextureKey.NpcMerchant,
  TextureKey.NpcVillager,
  TextureKey.NpcHerbalist,
];

/** Animation keys are per sheet, so each class keeps its own colours. */
export const characterAnim = {
  walk: (sheet: string, d: Direction) => `${sheet}-walk-${d}`,
  idle: (sheet: string, d: Direction) => `${sheet}-idle-${d}`,
};

export function createAnimations(scene: Phaser.Scene): void {
  for (const sheet of CHARACTER_SHEETS) {
    for (const [direction, row] of Object.entries(CHARACTER_ROWS) as [Direction, number][]) {
      const first = row * FRAMES_PER_ROW;
      scene.anims.create({
        key: characterAnim.walk(sheet, direction),
        frames: scene.anims.generateFrameNumbers(sheet, {
          frames: [first + 1, first, first + 2, first],
        }),
        frameRate: 8,
        repeat: -1,
      });
      scene.anims.create({
        key: characterAnim.idle(sheet, direction),
        frames: [{ key: sheet, frame: first }],
      });
    }
  }

  scene.anims.create({
    key: WOLF_RUN_ANIM,
    frames: scene.anims.generateFrameNumbers(TextureKey.Wolf, { frames: [0, 1] }),
    frameRate: 8,
    repeat: -1,
  });
}
