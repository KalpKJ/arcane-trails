import { TextureKey } from '../assets';

export interface EffectSheet {
  /** Size of one frame. Every sheet is a single row. */
  frame: [width: number, height: number];
  frames: number;
  fps: number;
  /** The pixel that sits on the target, the feet or the tip of a shot. */
  anchor: [x: number, y: number];
  loop?: boolean;
  /**
   * Set on shots, which are painted flying right and turned to their heading. The length of the
   * shot itself, without its wake: the wake only shows once there is room for it behind the tip.
   */
  shot?: number;
}

/** Painted effects, in assets/effects under the same names as their texture keys. */
export const EFFECTS: Record<string, EffectSheet> = {
  [TextureKey.ArcaneBolt]: {
    frame: [36, 13],
    frames: 8,
    fps: 16,
    anchor: [29, 6],
    loop: true,
    shot: 9,
  },
  [TextureKey.Fireball]: {
    frame: [48, 16],
    frames: 8,
    fps: 14,
    anchor: [43, 10],
    loop: true,
    shot: 14,
  },
  [TextureKey.Arrow]: {
    frame: [30, 5],
    frames: 4,
    fps: 16,
    anchor: [28, 2],
    loop: true,
    shot: 16,
  },
  [TextureKey.PiercingArrow]: {
    frame: [45, 11],
    frames: 6,
    fps: 18,
    anchor: [43, 5],
    loop: true,
    shot: 18,
  },
  [TextureKey.ArcaneHit]: { frame: [30, 38], frames: 7, fps: 22, anchor: [16, 15] },
  [TextureKey.CurseHit]: { frame: [30, 38], frames: 7, fps: 22, anchor: [16, 15] },
  [TextureKey.CurseBurst]: { frame: [60, 74], frames: 10, fps: 18, anchor: [31, 31] },
  [TextureKey.ArrowHit]: { frame: [24, 22], frames: 4, fps: 18, anchor: [11, 11] },
  [TextureKey.PiercingHit]: { frame: [24, 22], frames: 4, fps: 18, anchor: [11, 11] },
  [TextureKey.Explosion]: { frame: [60, 74], frames: 10, fps: 20, anchor: [31, 31] },
  [TextureKey.Dust]: { frame: [31, 21], frames: 7, fps: 18, anchor: [16, 14] },
  [TextureKey.SlamDust]: { frame: [65, 44], frames: 9, fps: 16, anchor: [34, 28] },
  [TextureKey.Coin]: { frame: [7, 9], frames: 4, fps: 8, anchor: [3, 4], loop: true },
  [TextureKey.Satchel]: { frame: [13, 13], frames: 1, fps: 1, anchor: [6, 6] },
  [TextureKey.LightOrb]: { frame: [17, 17], frames: 4, fps: 7, anchor: [8, 8], loop: true },
};
