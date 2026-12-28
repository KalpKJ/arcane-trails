import type { MapVariant } from './maps';

/** All distances are world pixels at 1×. Feet is the first clear row below the boots. */
export const GRID = { width: 480, height: 270, tile: 16, person: 48, feet: 42, chest: 32 } as const;
export const FOOTPRINT = { treeCols: 2, treeRows: 3, houseRows: 6 } as const;
export const CLIPS = {
  walk: { columns: 3, fps: 8 },
  /** The classes' own walk. Two steps take as long as they do in the short one. */
  heroWalk: { columns: 8, fps: 16 },
  run: { columns: 8, fps: 13 },
  attack: { columns: 6, fps: 16 },
} as const;
/**
 * Walk, run and attack cells for the two classes. A raised bow or a levelled staff reaches past the
 * usual 48px, so these are drawn larger and lined up with the ordinary frame inside them.
 */
export const HERO_CELL = { size: 64, left: 8, top: 16 } as const;
export const BREATH = { fps: 10, rest: 2700, stagger: 147, lift: 720, split: 25 } as const;

function centredBody(frame: number, bottom: number, width: number, height: number) {
  return { width, height, x: (frame - width) / 2, y: bottom - height };
}
export const BODY = {
  player: centredBody(GRID.person, GRID.feet, 14, 12),
  npc: centredBody(GRID.person, GRID.feet, 14, 8),
  chest: centredBody(GRID.chest, GRID.chest, 16, 30),
};

/** Player offset from a speaker. Ignore transparent padding around the two sprites. */
export function obscuresSpeaker(dx: number, dy: number): boolean {
  return dy > 0 && dy < GRID.person / 2 && Math.abs(dx) < (BODY.player.width + BODY.npc.width) / 2;
}

export function footing(cx: number, bottom: number, width: number) {
  return {
    x: Math.round(cx),
    y: Math.round(bottom) - 1,
    width: Math.max(10, Math.round(width) + 6),
  };
}

/** The local art supplies the midtones. These inks, lit edges and accents tie additions to it. */
interface Palette {
  shade: number;
  edge: number;
  accent: number;
  contact: number;
  /** Fraction of free plain ground eligible for an extra tuft or chip. */
  detail: number;
}

const hearth = { shade: 0x301c2c, edge: 0xb66a41, accent: 0xffda89, contact: 0.27, detail: 0 };
export const regions: Record<MapVariant, Palette> = {
  willowbrook: { shade: 0x203432, edge: 0xb5d661, accent: 0xffdd72, contact: 0.33, detail: 0.135 },
  'whispering-woods': {
    shade: 0x101d30,
    edge: 0x77ae76,
    accent: 0x94e9d6,
    contact: 0.36,
    detail: 0.3,
  },
  'ashen-glade': { shade: 0x1c3733, edge: 0xc5df89, accent: 0xffefbe, contact: 0.3, detail: 0.24 },
  'glade-aftermath': {
    shade: 0x201a30,
    edge: 0x8f94ad,
    accent: 0xe4e2db,
    contact: 0.31,
    detail: 0,
  },
  'whisperroot-hollow': {
    shade: 0x100e21,
    edge: 0x8392a8,
    accent: 0x60ffdb,
    contact: 0.38,
    detail: 0.18,
  },
  redwash: {
    shade: 0x1a0a10,
    edge: 0x9a5a52,
    accent: 0xe08a78,
    contact: 0.36,
    detail: 0,
  },
  'old-well': { shade: 0x1a0d27, edge: 0x68818a, accent: 0xff2489, contact: 0.35, detail: 0 },
  home: hearth,
  'guild-hall': hearth,
  supplies: hearth,
  'weavers-house': hearth,
  'garden-house': hearth,
};

export const UI = {
  ink: 0x101524,
  inset: 0x1c263a,
  trim: 0x997544,
  gold: 0xe8c46a,
  paper: 0xf2ead3,
  muted: 0xb4b3cf,
  line: 0x3a394b,
  margin: 8,
  gap: 4,
  small: 8,
  body: 10,
  heading: 16,
} as const;
export const css = (colour: number) => '#' + colour.toString(16).padStart(6, '0');
