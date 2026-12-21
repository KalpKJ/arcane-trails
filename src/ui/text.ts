import { UI, css } from '../data/visuals';
import type Phaser from 'phaser';
import { DISPLAY_FONT, UI_FONT } from '../assets';
import { RENDER_SCALE } from '../config';

/**
 * Text is rasterised at RENDER_SCALE times its size and the camera zooms by the same factor,
 * so glyphs map one-to-one onto real pixels: smooth and legible rather than a blocky upscale.
 * Sizes stay in design units, so layout is unchanged.
 */
export const TEXT = {
  small: {
    fontFamily: UI_FONT,
    fontSize: UI.small + 'px',
    fontStyle: '500',
    color: css(UI.paper),
    resolution: RENDER_SCALE,
  },
  title: {
    fontFamily: DISPLAY_FONT,
    fontSize: UI.heading + 'px',
    fontStyle: '700',
    color: css(UI.paper),
    resolution: RENDER_SCALE,
  },
} satisfies Record<string, Phaser.Types.GameObjects.Text.TextStyle>;

/** Dark outline so text stays readable over any background. */
export const OUTLINE = { stroke: '#1a1420', strokeThickness: 1.5 } as const;
