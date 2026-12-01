/** Asset keys in one place so typos are compile errors, not missing textures. */

export const TextureKey = {
  Tiles: 'tiles-placeholder',
  Player: 'player',
  Slime: 'slime',
  Wolf: 'wolf',
  /** Generated at runtime in BootScene. */
  Pixel: 'pixel',
  Slash: 'slash',
} as const;

export const MapKey = {
  TestMeadow: 'test-meadow',
} as const;

/** Name of the tileset inside the Tiled map (must match the map file). */
export const TILESET_NAME = 'placeholder';
