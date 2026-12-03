import type Phaser from 'phaser';
import { UI_FONT } from '../assets';

/**
 * Pixelify Sans is a pixel font: it renders crisply at its native size on the low-res canvas.
 * Sizes are whole pixels so glyphs stay aligned to the pixel grid.
 */
export const TEXT = {
  small: {
    fontFamily: UI_FONT,
    fontSize: '8px',
    color: '#f2ead3',
  },
  title: {
    fontFamily: UI_FONT,
    fontSize: '16px',
    fontStyle: '700',
    color: '#f2ead3',
  },
} satisfies Record<string, Phaser.Types.GameObjects.Text.TextStyle>;

/** Dark outline so text stays readable over any background. */
export const OUTLINE = { stroke: '#1a1420', strokeThickness: 2 } as const;
