import type Phaser from 'phaser';
import { PIXEL_FONT } from '../assets';

/** Silkscreen is drawn on an 8 px grid; multiples of 8 stay crisp. */
export const TEXT = {
  small: {
    fontFamily: PIXEL_FONT,
    fontSize: '8px',
    color: '#f2ead3',
  },
  title: {
    fontFamily: PIXEL_FONT,
    fontSize: '16px',
    color: '#f2ead3',
  },
} satisfies Record<string, Phaser.Types.GameObjects.Text.TextStyle>;

/** Dark outline so text stays readable over any background. */
export const OUTLINE = { stroke: '#1a1420', strokeThickness: 2 } as const;
