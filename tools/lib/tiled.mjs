// Helpers for writing Tiled-compatible JSON maps (.tmj) from code.
import fs from 'node:fs';
import path from 'node:path';

export const TILE = 16;

/** Tile indices in tilesets/placeholder.png (see generate-placeholder-art.mjs). */
export const T = {
  EMPTY: -1,
  GRASS: 0,
  FLOWERS: 1,
  PATH: 2,
  WATER: 3,
  TREE: 4,
  ROCK: 5,
  BUSH: 6,
  TALL_GRASS: 7,
  PLAZA: 8,
  FENCE: 9,
  ROOF: 10,
  EAVE: 11,
  WALL: 12,
  WINDOW: 13,
  DOOR: 14,
  CRATE: 15,
  CAVE_FLOOR: 16,
  MOSS: 17,
  CAVE_WALL: 18,
  WALL_FACE: 19,
  BOULDER: 20,
  CAVE_MOUTH: 21,
  CRACKED: 22,
  STALAGMITE: 23,
  // Big tree, 2 tiles wide by 3 tall. Place with bigTree() rather than by hand.
  TREE_CROWN_L: 24,
  TREE_CROWN_R: 25,
  TREE_CANOPY_L: 26,
  TREE_CANOPY_R: 27,
  TREE_TRUNK_L: 28,
  TREE_TRUNK_R: 29,
};

/**
 * Stamps a big tree into an obstacle layer. (x, y) is its top-left tile; it fills 2x3 tiles.
 * Every part collides, so a tree is a solid thing you walk around.
 */
export function bigTree(layer, x, y) {
  const height = layer.length;
  const width = layer[0].length;
  if (x < 0 || y < 0 || x + 2 > width || y + 3 > height) return false;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      layer[y + row][x + col] = T.TREE_CROWN_L + row * 2 + col;
    }
  }
  return true;
}

const TILESET_COLUMNS = 30;
const COLLIDING_TILES = [
  T.WATER,
  T.TREE,
  T.ROCK,
  T.BUSH,
  T.FENCE,
  T.ROOF,
  T.EAVE,
  T.WALL,
  T.WINDOW,
  T.DOOR,
  T.CRATE,
  T.CAVE_WALL,
  T.WALL_FACE,
  T.BOULDER,
  T.STALAGMITE,
  T.TREE_CROWN_L,
  T.TREE_CROWN_R,
  T.TREE_CANOPY_L,
  T.TREE_CANOPY_R,
  T.TREE_TRUNK_L,
  T.TREE_TRUNK_R,
];

export function grid(width, height, fill) {
  return Array.from({ length: height }, () => Array(width).fill(fill));
}

/** Collects Tiled objects and hands out ids. Coordinates are in tiles unless noted. */
export class ObjectLayer {
  objects = [];
  nextId = 1;

  /** A point object at the centre of tile (x, y). */
  point(name, type, x, y, properties = {}) {
    return this.add({
      name,
      type,
      x: (x + 0.5) * TILE,
      y: (y + 0.5) * TILE,
      width: 0,
      height: 0,
      point: true,
      properties,
    });
  }

  /** A rectangle covering tiles (x, y) to (x + w, y + h). */
  rect(name, type, x, y, w, h, properties = {}) {
    return this.add({
      name,
      type,
      x: x * TILE,
      y: y * TILE,
      width: w * TILE,
      height: h * TILE,
      properties,
    });
  }

  add({ properties, ...rest }) {
    const object = {
      id: this.nextId++,
      rotation: 0,
      visible: true,
      ...rest,
      properties: Object.entries(properties).map(([name, value]) => ({
        name,
        type:
          typeof value === 'number'
            ? Number.isInteger(value)
              ? 'int'
              : 'float'
            : typeof value === 'boolean'
              ? 'bool'
              : 'string',
        value,
      })),
    };
    if (object.properties.length === 0) delete object.properties;
    this.objects.push(object);
    return object;
  }
}

/**
 * Writes a map with Ground and Obstacles tile layers and an Objects layer.
 * `properties` become Tiled map properties (e.g. displayName).
 */
export function writeMap(name, { ground, obstacles, objects, properties = {} }) {
  const height = ground.length;
  const width = ground[0].length;
  const toData = (rows) => rows.flat().map((t) => (t === T.EMPTY ? 0 : t + 1));
  const tileLayer = (id, layerName, rows) => ({
    id,
    name: layerName,
    type: 'tilelayer',
    width,
    height,
    x: 0,
    y: 0,
    opacity: 1,
    visible: true,
    data: toData(rows),
  });

  const map = {
    type: 'map',
    version: '1.10',
    tiledversion: '1.11.0',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    compressionlevel: -1,
    width,
    height,
    tilewidth: TILE,
    tileheight: TILE,
    nextlayerid: 4,
    nextobjectid: objects.nextId,
    properties: Object.entries(properties).map(([key, value]) => ({
      name: key,
      type: 'string',
      value,
    })),
    layers: [
      tileLayer(1, 'Ground', ground),
      tileLayer(2, 'Obstacles', obstacles),
      {
        id: 3,
        name: 'Objects',
        type: 'objectgroup',
        draworder: 'topdown',
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        objects: objects.objects,
      },
    ],
    tilesets: [
      {
        firstgid: 1,
        name: 'placeholder',
        image: '../tilesets/placeholder.png',
        imagewidth: TILESET_COLUMNS * TILE,
        imageheight: TILE,
        tilewidth: TILE,
        tileheight: TILE,
        tilecount: TILESET_COLUMNS,
        columns: TILESET_COLUMNS,
        margin: 0,
        spacing: 0,
        tiles: COLLIDING_TILES.map((id) => ({
          id,
          properties: [{ name: 'collides', type: 'bool', value: true }],
        })),
      },
    ],
  };

  const file = path.resolve(`public/assets/maps/${name}.tmj`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(map));
  console.log(`wrote ${path.relative(process.cwd(), file)} (${objects.objects.length} objects)`);
}
