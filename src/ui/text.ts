import type Phaser from 'phaser';
import { UI_FONT } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

/**
 * Render glyphs at the display's pixel density so small UI text stays crisp.
 *
 * The game canvas is 480x270 scaled up to fill the window, and `pixelArt: true` upscales
 * textures with nearest-neighbour. Left at resolution 1, text would be rasterised at its tiny
 * point size and then blown up blockily. Rendering at roughly the on-screen scale keeps edges
 * smooth without changing layout (which is still authored in the 480x270 space).
 */
const displayScale = Math.max(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT, 1);
const UI_RESOLUTION = Math.min(
  8,
  Math.max(2, Math.ceil(displayScale * (window.devicePixelRatio || 1))),
);

export const TEXT = {
  small: {
    fontFamily: UI_FONT,
    fontSize: '8px',
    color: '#f2ead3',
    resolution: UI_RESOLUTION,
  },
  title: {
    fontFamily: UI_FONT,
    fontSize: '16px',
    fontStyle: '700',
    color: '#f2ead3',
    resolution: UI_RESOLUTION,
  },
} satisfies Record<string, Phaser.Types.GameObjects.Text.TextStyle>;

/** Dark outline so text stays readable over any background. */
export const OUTLINE = { stroke: '#1a1420', strokeThickness: 2 } as const;
