/** One horizontal strip per subject: frame width, frame height, frames. World pixels. */
export const woodStrips = {
  pine0: [56, 72, 5],
  pine1: [56, 72, 5],
  oak0: [56, 72, 5],
  oak1: [56, 72, 5],
  fern0: [24, 16, 5],
  fern1: [24, 16, 5],
  reeds: [22, 24, 5],
  bush: [26, 22, 5],
  rock: [22, 18, 1],
  crate: [20, 24, 1],
  waystone: [24, 42, 4],
  glint: [18, 5, 6],
  crow: [18, 14, 6],
  leaf: [6, 5, 4],
} as const;
/** The rock between the trail and the pond that stands in for one of the guild's lights. Tile coordinates. */
export const WAYSTONE = { x: 41, y: 18 } as const;
