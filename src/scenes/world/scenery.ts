import Phaser from 'phaser';

export const SCENERY = [
  'spring',
  'herbs',
  'well',
  'snag-1',
  'snag-2',
  'snag-3',
  'pip',
  'pip-run',
  'hollow-steps',
  'oak-1',
  'oak-2',
  'house-8',
  'house-9',
  'house-12',
];

// Tiled global IDs start at 1. Keep the underlying tiles for collision and pathfinding.
const CROWN = 25;
const ROOF = 11;

export function dressScenery(scene: Phaser.Scene, layer: MapLayer): void {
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

type MapLayer = Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer;
const GRASS = 1,
  PATH = 3,
  PLAZA = 9,
  CAVE_FLOOR = 17,
  MOSS = 18,
  MOUTH = 22;

/** Scatter small details once per map, so the 16px texture doesn't repeat in lockstep. */
export function dressGround(scene: Phaser.Scene, ground: MapLayer, obstacles: MapLayer): void {
  const detail = scene.add.graphics();
  const random = new Phaser.Math.RandomDataGenerator(['trail-edges']);
  ground.forEachTile((tile) => {
    const { x, y, pixelX: left, pixelY: top, index } = tile;
    if (index === MOUTH && ground.getTileAt(x - 1, y)?.index !== MOUTH) {
      // Retain the physical side walls and the walkable three-tile exit between them.
      for (const part of obstacles.getTilesWithin(x - 1, y, 5, 2)) part.visible = false;
      scene.add.image(left - tile.width, top, 'hollow-steps').setOrigin(0);
      return;
    }
    if (obstacles.getTileAt(x, y)) return;
    const px = left + random.between(3, 11),
      py = top + random.between(4, 12);
    if (index === GRASS) {
      if (random.frac() < 0.22) {
        detail.fillStyle(0x315e38, 0.56).fillRect(px - 2, py, 6, 1);
        for (let i = -1; i <= 1; i++) {
          const h = random.between(1, 3);
          detail.fillStyle(0x3a7039).fillRect(px + i * 2, py - h, 1, h);
          detail.fillStyle(0x9ebf58).fillRect(px + i * 2 + i, py - h, 1, 1);
        }
      }
      return;
    }
    if (index === PATH || index === PLAZA) {
      // Break up the perfectly straight boundary where grass meets the road.
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        if (![GRASS, 2, 8].includes(ground.getTileAt(x + dx, y + dy)?.index ?? 0)) continue;
        for (let i = 0; i < 16; i += 2) {
          const d = random.between(1, 3);
          const u = left + (dx === 0 ? i : dx > 0 ? 16 - d : 0);
          const v = top + (dy === 0 ? i : dy > 0 ? 16 - d : 0);
          detail.fillStyle(0x547139).fillRect(u, v, dx === 0 ? 2 : d, dy === 0 ? 2 : d);
          detail.fillStyle(0x619449).fillRect(u, v, 2, 1);
        }
      }
      if (random.frac() < 0.25) {
        detail.fillStyle(0x44332f, 0.38).fillRect(px, py, 4, 2);
        detail.fillStyle(0xdbc296, 0.7).fillRect(px, py, 3, 1);
      }
    } else if ((index === CAVE_FLOOR || index === MOSS) && random.frac() < 0.18) {
      detail
        .fillStyle(0x262638, 0.6)
        .fillRect(px - 2, py, 8, 2)
        .fillRect(px, py - 1, 4, 4);
      detail.fillStyle(0x8392a8, 0.5).fillRect(px, py, 3, 1);
    }
  });
  // Bake the hundreds of small marks once instead of tessellating them every frame.
  const key = 'ground-detail';
  detail.generateTexture(key, ground.width, ground.height);
  detail.destroy();
  scene.add.image(0, 0, key).setOrigin(0);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.remove(key));
}
