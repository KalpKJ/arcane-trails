/** Internal render resolution. Scaled up to fit the window with integer-ish crispness. */
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;

/** Size of one map tile in pixels. All art is authored on this grid. */
export const TILE_SIZE = 16;

/** Append `?debug` to the URL to draw physics bodies. */
export const DEBUG = new URLSearchParams(window.location.search).has('debug');
