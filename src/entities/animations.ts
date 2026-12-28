import { BREATH, CLIPS, GRID } from '../data/visuals';
import type Phaser from 'phaser';
import { TextureKey } from '../assets';
import type { Direction } from '../utils/vector';
import { ROOTLING_DIG_ANIM, rootlingRun } from './enemies/Rootling';
import { thresherRun } from './enemies/Thresher';
import { WOLF_RUN_ANIM } from './enemies/Wolf';

/** Row of each facing in a character sheet. Each row has 3 frames: stand, step A, step B. */
const CHARACTER_ROWS: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };
const FRAMES_PER_ROW = CLIPS.walk.columns;
/** Run sheets lay out 8 frames per direction row. */
const RUN_FRAMES_PER_ROW = CLIPS.run.columns;
/** Attack sheets lay out 6 frames per direction row. */
const ATTACK_FRAMES_PER_ROW = CLIPS.attack.columns;
/** 6 frames at 16fps is 375ms, just inside PLAYER.attackRecoveryMs, so the swing always lands. */
const ATTACK_FRAME_RATE = CLIPS.attack.fps;

/** Base character sheet -> its full walk, where it has more than the two steps on that sheet. */
const WALK_TEXTURES: Partial<Record<string, string>> = {
  [TextureKey.PlayerArcanist]: TextureKey.PlayerArcanistWalk,
  [TextureKey.PlayerHunter]: TextureKey.PlayerHunterWalk,
};

/** Base character sheet -> its optional run-cycle texture. Played while moving when present. */
const RUN_TEXTURES: Partial<Record<string, string>> = {
  [TextureKey.PlayerArcanist]: TextureKey.PlayerArcanistRun,
  [TextureKey.PlayerHunter]: TextureKey.PlayerHunterRun,
  [TextureKey.NpcChildBoy]: TextureKey.NpcChildBoyRun,
  [TextureKey.NpcChildGirl]: TextureKey.NpcChildGirlRun,
};

/** Base character sheet -> its optional attack texture, played once per shot. */
const ATTACK_TEXTURES: Partial<Record<string, string>> = {
  [TextureKey.PlayerArcanist]: TextureKey.PlayerArcanistAttack,
  [TextureKey.PlayerHunter]: TextureKey.PlayerHunterAttack,
};

export const CHANNEL_ANIM = 'grey-figure-channel';

/** Every sheet that uses the shared character layout. */
const CHARACTER_SHEETS = [
  TextureKey.Morning,
  TextureKey.PlayerPlain,
  TextureKey.Player,
  TextureKey.PlayerArcanist,
  TextureKey.PlayerHunter,
  TextureKey.NpcGuildmaster,
  TextureKey.NpcAssistant,
  TextureKey.NpcMerchant,
  TextureKey.NpcVillager,
  TextureKey.NpcHerbalist,
  TextureKey.NpcChildBoy,
  TextureKey.NpcChildGirl,
  TextureKey.NpcBram,
];

/** Animation keys are per sheet, so each class keeps its own colours. */
export const characterAnim = {
  walk: (sheet: string, d: Direction) => `${sheet}-walk-${d}`,
  idle: (sheet: string, d: Direction) => `${sheet}-idle-${d}`,
  run: (sheet: string, d: Direction) => `${sheet}-run-${d}`,
  attack: (sheet: string, d: Direction) => `${sheet}-attack-${d}`,
};

// Lift the shoulders and head by a pixel on inhalation. The belt, boots and
// physics body stay fixed. Each pose uses the standing frame for its direction.
function breathingFrames(scene: Phaser.Scene, sheet: string): string {
  const key = sheet + '-breath';
  const source = scene.textures.get(sheet).getSourceImage();
  const size = GRID.person;
  const texture = scene.textures.createCanvas(key, size, size * 4);
  if (!texture || !('naturalWidth' in source || 'getContext' in source))
    throw new Error('Missing character sheet: ' + sheet);
  const ctx = texture.getContext();
  for (let row = 0; row < 4; row++) {
    const y = row * size;
    const split = BREATH.split;
    ctx.drawImage(source, 0, y + 1, size, split, 0, y, size, split);
    ctx.drawImage(source, 0, y + split, size, size - split, 0, y + split, size, size - split);
    texture.add(row, 0, 0, y, size, size);
  }
  texture.refresh();
  return key;
}

export function createAnimations(scene: Phaser.Scene): void {
  for (const [index, sheet] of CHARACTER_SHEETS.entries()) {
    const breath = breathingFrames(scene, sheet);
    const walk = WALK_TEXTURES[sheet];
    for (const [direction, row] of Object.entries(CHARACTER_ROWS) as [Direction, number][]) {
      const first = row * FRAMES_PER_ROW;
      scene.anims.create({
        key: characterAnim.walk(sheet, direction),
        frames: walk
          ? scene.anims.generateFrameNumbers(walk, {
              start: row * CLIPS.heroWalk.columns,
              end: (row + 1) * CLIPS.heroWalk.columns - 1,
            })
          : scene.anims.generateFrameNumbers(sheet, {
              frames: [first + 1, first, first + 2, first],
            }),
        frameRate: walk ? CLIPS.heroWalk.fps : CLIPS.walk.fps,
        repeat: -1,
      });
      scene.anims.create({
        key: characterAnim.idle(sheet, direction),
        // Stagger the villagers. A walk or turn starts the rest period again.
        frames: [
          { key: sheet, frame: first, duration: BREATH.rest + index * BREATH.stagger },
          { key: breath, frame: row, duration: BREATH.lift },
        ],
        frameRate: BREATH.fps,
        repeat: -1,
      });
    }
  }

  // Optional run cycles: 8 frames per direction, from a separate run texture.
  for (const [sheet, runTexture] of Object.entries(RUN_TEXTURES)) {
    if (!runTexture) continue;
    for (const [direction, row] of Object.entries(CHARACTER_ROWS) as [Direction, number][]) {
      const first = row * RUN_FRAMES_PER_ROW;
      scene.anims.create({
        key: characterAnim.run(sheet, direction),
        frames: scene.anims.generateFrameNumbers(runTexture, {
          start: first,
          end: first + RUN_FRAMES_PER_ROW - 1,
        }),
        frameRate: CLIPS.run.fps,
        repeat: -1,
      });
    }
  }

  // Attack clips: one pass per shot, so the cast or the draw reads as a single action.
  for (const [sheet, attackTexture] of Object.entries(ATTACK_TEXTURES)) {
    if (!attackTexture) continue;
    for (const [direction, row] of Object.entries(CHARACTER_ROWS) as [Direction, number][]) {
      const first = row * ATTACK_FRAMES_PER_ROW;
      scene.anims.create({
        key: characterAnim.attack(sheet, direction),
        frames: scene.anims.generateFrameNumbers(attackTexture, {
          start: first,
          end: first + ATTACK_FRAMES_PER_ROW - 1,
        }),
        frameRate: ATTACK_FRAME_RATE,
        repeat: 0,
      });
    }
  }

  // The hooded figure's spell, held for as long as he is charging it.
  scene.anims.create({
    key: CHANNEL_ANIM,
    frames: scene.anims.generateFrameNumbers(TextureKey.GreyFigureChannel, { start: 2, end: 5 }),
    frameRate: 9,
    repeat: -1,
  });

  for (const [direction, row] of Object.entries(CHARACTER_ROWS) as [Direction, number][])
    for (const [key, texture, columns, first, frameRate] of [
      [thresherRun(direction), TextureKey.Thresher, 6, 2, 9],
      [rootlingRun(direction), TextureKey.Rootling, 5, 1, 11],
    ] as const)
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(texture, {
          start: row * columns + first,
          end: row * columns + first + 3,
        }),
        frameRate,
        repeat: -1,
      });
  scene.anims.create({
    key: ROOTLING_DIG_ANIM,
    // The dig sits on a row of its own, under the four directions.
    frames: scene.anims.generateFrameNumbers(TextureKey.Rootling, { start: 21, end: 24 }),
    frameRate: 12,
    repeat: -1,
  });

  scene.anims.create({
    key: WOLF_RUN_ANIM,
    frames: scene.anims.generateFrameNumbers(TextureKey.Wolf, { frames: [0, 1] }),
    frameRate: CLIPS.walk.fps,
    repeat: -1,
  });
}
