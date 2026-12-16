import type Phaser from 'phaser';

export const SCENERY = ['oak-1', 'oak-2', 'house-8', 'house-9', 'house-12'];

// Tiled global IDs start at 1. Keep the underlying tiles for collision and pathfinding.
const CROWN = 25;
const ROOF = 11;

export function dressScenery(
  scene: Phaser.Scene,
  layer: Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer,
): void {
  layer.forEachTile((tile) => {
    if (!tile.visible || (tile.index !== CROWN && tile.index !== ROOF)) return;
    const tree = tile.index === CROWN;
    let width = 2;
    if (!tree) {
      width = 1;
      while (layer.getTileAt(tile.x + width, tile.y)?.index === ROOF) width++;
    }
    const key = tree
      ? 'oak-' + (1 + (Math.abs(Math.floor(tile.x / 2) + tile.y * 7) % 2))
      : 'house-' + width;
    if (!SCENERY.includes(key)) return;
    // The road cuts the trunk row off the last tree at each map entrance.
    const height = tree ? (layer.getTileAt(tile.x, tile.y + 2)?.index === CROWN + 4 ? 3 : 2) : 6;
    const tiles = layer.getTilesWithin(tile.x, tile.y, width, height);
    if (
      tiles.length !== width * height ||
      tiles.some((t) =>
        tree ? t.index < CROWN || t.index > CROWN + 5 : t.index < ROOF || t.index > 15,
      )
    )
      return;
    for (const part of tiles) part.visible = false;
    scene.add
      .image(tile.pixelX + (width * tile.width) / 2, tile.pixelY + height * tile.height, key)
      .setOrigin(0.5, 1)
      .setDepth(tile.pixelY + height * tile.height - 1);
  });
}
