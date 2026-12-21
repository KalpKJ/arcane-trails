import { GRID } from './data/visuals';

/** Design resolution. All scene layout and world framing is authored in these units. */
export const GAME_WIDTH = GRID.width;
export const GAME_HEIGHT = GRID.height;

/** Size of one map tile in pixels. All art is authored on this grid. */
export const TILE_SIZE = GRID.tile;

/**
 * How many real pixels the canvas uses per design pixel.
 *
 * The canvas is created at RENDER_SCALE times the design resolution and every camera zooms by
 * the same factor, so the world frames and looks exactly the same. The difference is detail:
 * text is rasterised at RENDER_SCALE times the size, which is what makes small UI text legible
 * instead of a blocky nearest-neighbour upscale of an 8px glyph. Sprites still land on whole
 * pixels because the zoom is an integer.
 *
 * Chosen once from the window so the canvas lands near the display's own resolution: too low
 * and text is blocky, too high and the canvas is downsampled (which drops pixels).
 */
export const RENDER_SCALE = (() => {
  const fit = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  // Never below 2: one real pixel per design pixel is what made small text unreadable.
  return Math.min(4, Math.max(2, Math.round(fit || 2)));
})();

/** Append `?debug` to the URL to draw physics bodies. */
export const DEBUG = new URLSearchParams(window.location.search).has('debug');

/**
 * Where a full-screen, camera-fixed overlay (scrollFactor 0) has to sit.
 *
 * Every camera is zoomed by RENDER_SCALE, and that zoom scales objects which ignore scroll
 * just like everything else. An overlay placed at (0, 0) is drawn off to the top-left and
 * covers only part of the viewport, so it has to start here instead.
 */
export const OVERLAY_ORIGIN = {
  x: (GAME_WIDTH * (RENDER_SCALE - 1)) / 2,
  y: (GAME_HEIGHT * (RENDER_SCALE - 1)) / 2,
};
