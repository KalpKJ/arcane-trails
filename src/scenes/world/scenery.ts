import { TextureKey } from '../../assets';
import type { LivingMap } from './living';
import { WhisperrootHollow } from './hollow';
import { Redwash } from './redwash';
import { Willowbrook } from './willowbrook';
import { WhisperingWoods } from './woods';
import Phaser from 'phaser';
import type { MapVariant } from '../../data/maps';
import { GRID, regions, FOOTPRINT } from '../../data/visuals';

export const SCENERY = [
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

function dressScenery(
  scene: Phaser.Scene,
  layer: MapLayer,
  detail: Phaser.GameObjects.Graphics,
  id: MapVariant,
  living?: LivingMap,
): void {
  layer.forEachTile((tile) => {
    if (!tile.visible || (tile.index !== CROWN && tile.index !== ROOF)) return;
    const tree = tile.index === CROWN;
    let width: number = FOOTPRINT.treeCols;
    if (!tree) {
      width = 1;
      while (layer.getTileAt(tile.x + width, tile.y)?.index === ROOF) width++;
    }
    const key = tree
      ? 'oak-' + (1 + (Math.abs(Math.floor(tile.x / 2) + tile.y * 7) % 2))
      : 'house-' + width;
    if (!SCENERY.includes(key)) return;
    // The road cuts the trunk row off the last tree at each map entrance.
    const height = tree
      ? layer.getTileAt(tile.x, tile.y + FOOTPRINT.treeRows - 1)?.index === CROWN + 4
        ? FOOTPRINT.treeRows
        : FOOTPRINT.treeRows - 1
      : FOOTPRINT.houseRows;
    const tiles = layer.getTilesWithin(tile.x, tile.y, width, height);
    if (
      tiles.length !== width * height ||
      tiles.some((t) =>
        tree ? t.index < CROWN || t.index > CROWN + 5 : t.index < ROOF || t.index > 15,
      )
    )
      return;
    for (const part of tiles) part.visible = false;
    const cx = tile.pixelX + (width * GRID.tile) / 2;
    const base = tile.pixelY + height * GRID.tile;
    castShadow(detail, id, cx, base, width * GRID.tile, tree);
    if (living?.scenery(tree, cx, base, width * GRID.tile)) return;
    scene.add
      .image(cx, base, key)
      .setOrigin(0.5, 1)
      .setDepth(base - 1);
  });
}

/** Upper-left sun. The outline grows in whole-pixel steps away from the base.
 * Drawn on the ground, so the extra reach never blocks a path or dims a character. */
function castShadow(
  g: Phaser.GameObjects.Graphics,
  id: MapVariant,
  cx: number,
  base: number,
  width: number,
  round: boolean,
) {
  const { shade } = regions[id];
  if (round) {
    g.fillStyle(shade, 0.17);
    const radius = Math.round(width * 0.61);
    for (let row = -4; row <= 4; row++) {
      const w = Math.round(radius * Math.sqrt(1 - (row / 4.6) ** 2));
      g.fillRect(cx + 8 - w + row, base + row * 2, 2 * w, 2);
    }
    g.fillStyle(shade, 0.18)
      .fillRect(cx - 8, base - 2, 23, 4)
      .fillRect(cx - 5, base + 2, 17, 1);
  } else {
    const left = cx - width / 2;
    g.fillStyle(shade, 0.19);
    for (let y = 0; y < 9; y++) g.fillRect(left + 2 + y, base + y - 2, width - 4, 1);
    g.fillRect(left + width - 3, base - 42, 4, 40).fillRect(left + width + 1, base - 38, 4, 36);
    g.fillStyle(shade, 0.26).fillRect(left + 4, base - 2, width - 8, 4);
  }
}

type MapLayer = Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer;
const GRASS = 1,
  PATH = 3,
  PLAZA = 9,
  CAVE_FLOOR = 17,
  MOSS = 18,
  MOUTH = 22;

/** Scatter small details once per map, so the 16px texture doesn't repeat in lockstep. */
export function dressGround(
  scene: Phaser.Scene,
  ground: MapLayer,
  obstacles: MapLayer,
  id: MapVariant,
): LivingMap | undefined {
  const living =
    id === 'willowbrook'
      ? new Willowbrook(scene, ground, obstacles)
      : id === 'whispering-woods'
        ? new WhisperingWoods(scene, ground, obstacles)
        : id === 'whisperroot-hollow'
          ? new WhisperrootHollow(scene, obstacles)
          : id === 'redwash'
            ? new Redwash(scene, ground, obstacles)
            : undefined;
  const detail = scene.add.graphics();
  caveMouth(scene, ground, obstacles);
  if (!living) scatterDetail(ground, obstacles, detail, id);
  dressScenery(scene, obstacles, detail, id, living);
  landmarks(scene, ground.tilemap, obstacles, id, living);
  // Composite the painted floor, remaining static tiles and shadows once per visit.
  // Keep the original layers alive for collisions and tile queries.
  const key = 'ground-detail-' + scene.sys.settings.key;
  const surface = scene.textures.createCanvas(key, ground.width, ground.height)!;
  if (living) {
    const floor = scene.textures.get(living.groundKey).getSourceImage();
    surface.context.drawImage(floor as HTMLImageElement, 0, 0);
  }
  const sheet = scene.textures.get(TextureKey.Tiles).getSourceImage() as HTMLImageElement;
  for (const layer of living ? [obstacles] : [ground, obstacles]) {
    layer.forEachTile((tile) => {
      if (!tile.visible || !tile.tileset) return;
      const uv = tile.tileset.getTileTextureCoordinates(tile.index) as { x: number; y: number };
      const { width, height, pixelX, pixelY } = tile;
      surface.context.drawImage(sheet, uv.x, uv.y, width, height, pixelX, pixelY, width, height);
    });
  }
  ground.setVisible(false);
  obstacles.setVisible(false);
  detail.generateTexture(key, ground.width, ground.height);
  detail.destroy();
  scene.add.image(0, 0, key).setOrigin(0).setDepth(-1);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.remove(key));
  return living;
}

export function landmarks(
  scene: Phaser.Scene,
  map: Phaser.Tilemaps.Tilemap,
  layer: MapLayer,
  id: MapVariant,
  living?: LivingMap,
): void {
  const shadows = scene.add.graphics();
  for (const obj of map.filterObjects('Objects', (o) => o.type === 'landmark') ?? []) {
    const { x = 0, y = 0, width = 0, height = 0, name } = obj;
    for (const tile of layer.getTilesWithin(
      x / map.tileWidth,
      y / map.tileHeight,
      width / map.tileWidth,
      height / map.tileHeight,
    ))
      tile.visible = false;
    const cx = x + width / 2,
      base = y + height;
    if (name !== 'herbs') castShadow(shadows, id, cx, base, width, true);
    if (living?.landmark(name, cx, base)) continue;
    scene.add
      .image(cx, base, name)
      .setOrigin(0.5, 1)
      .setDepth(base - 1);
  }
}

function caveMouth(scene: Phaser.Scene, ground: MapLayer, obstacles: MapLayer) {
  ground.forEachTile(({ x, y, pixelX, pixelY, width, index }) => {
    if (index !== MOUTH || ground.getTileAt(x - 1, y)?.index === MOUTH) return;
    // Retain the physical side walls and the walkable three-tile exit between them.
    for (const part of obstacles.getTilesWithin(x - 1, y, 5, 2)) part.visible = false;
    scene.add.image(pixelX - width, pixelY, 'hollow-steps').setOrigin(0);
  });
}

function scatterDetail(
  ground: MapLayer,
  obstacles: MapLayer,
  detail: Phaser.GameObjects.Graphics,
  id: MapVariant,
) {
  const random = new Phaser.Math.RandomDataGenerator(['trail-edges', id]);
  const palette = regions[id];
  ground.forEachTile((tile) => {
    const { x, y, pixelX: left, pixelY: top, index } = tile;
    if (obstacles.getTileAt(x, y)) return;
    const px = left + random.between(3, 11),
      py = top + random.between(4, 12);
    if (index === GRASS) {
      if (random.frac() >= palette.detail) return;
      // Short broken patches read as a cluster, leaving most of the lawn quiet.
      const flower = random.frac() < 0.14;
      detail
        .fillStyle(palette.shade, 0.15)
        .fillRect(px - 4, py, 10, 2)
        .fillRect(px - 2, py - 1, 5, 1);
      for (let i = -1; i <= 1; i++) {
        const h = random.between(1, 4);
        const tip = px + i * 3;
        detail.fillStyle(palette.shade, 0.52).fillRect(px + i * 2, py - h + 1, 1, h);
        detail.fillStyle(palette.edge, 0.86).fillRect(tip, py - h, 1, 2);
        if (flower && i !== 1)
          detail
            .fillStyle(palette.accent)
            .fillRect(tip - 1, py - h - 1, 2, 2)
            .fillStyle(0xfff6d8)
            .fillRect(tip, py - h - 2, 1, 2);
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
          detail.fillStyle(palette.shade, 0.45).fillRect(u, v, dx === 0 ? 2 : d, dy === 0 ? 2 : d);
          detail.fillStyle(palette.edge, 0.63).fillRect(u, v, 2, 1);
        }
      }
      if (random.frac() < 0.25) {
        detail.fillStyle(0x44332f, 0.38).fillRect(px, py, 4, 2);
        detail.fillStyle(0xdbc296, 0.7).fillRect(px, py, 3, 1);
      }
    } else if ((index === CAVE_FLOOR || index === MOSS) && random.frac() < palette.detail) {
      detail
        .fillStyle(palette.shade, 0.6)
        .fillRect(px - 2, py, 8, 2)
        .fillRect(px, py - 1, 4, 4);
      detail.fillStyle(palette.edge, 0.5).fillRect(px, py, 3, 1);
    }
  });
}
