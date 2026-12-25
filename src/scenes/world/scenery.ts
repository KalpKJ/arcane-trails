import { TextureKey } from '../../assets';
import type { LivingMap } from './living';
import { WhisperrootHollow } from './hollow';
import { Glade } from './glade';
import { Redwash } from './redwash';
import { Willowbrook } from './willowbrook';
import { WhisperingWoods } from './woods';
import Phaser from 'phaser';
import type { MapVariant } from '../../data/maps';
import { GRID, regions, FOOTPRINT } from '../../data/visuals';

export const SCENERY = ['well', 'snag-1', 'snag-2', 'snag-3', 'pip', 'pip-run', 'hollow-steps'];

// Tiled global IDs start at 1. Keep the underlying tiles for collision and pathfinding.
const CROWN = 25;
const ROOF = 11;

function dressScenery(
  layer: MapLayer,
  detail: Phaser.GameObjects.Graphics,
  id: MapVariant,
  living: LivingMap | undefined,
): void {
  layer.forEachTile((tile) => {
    if (!tile.visible || (tile.index !== CROWN && tile.index !== ROOF)) return;
    const tree = tile.index === CROWN;
    let width: number = FOOTPRINT.treeCols;
    if (!tree) {
      width = 1;
      while (layer.getTileAt(tile.x + width, tile.y)?.index === ROOF) width++;
    }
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
    living?.scenery(tree, cx, base, width * GRID.tile);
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
const MOUTH = 22;

/** Lays a map's painted ground over its tiles and stands its scenery up. */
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
            : id === 'ashen-glade'
              ? new Glade(scene, ground, obstacles)
              : undefined;
  const detail = scene.add.graphics();
  caveMouth(scene, ground, obstacles);
  dressScenery(obstacles, detail, id, living);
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
