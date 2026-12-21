// One horizontal strip per subject. All coordinates and anchors are in world pixels.
export const brookStrips = {
  oak0: [56, 72, 5],
  oak1: [56, 72, 5],
  oak2: [56, 72, 5],
  tuft0: [20, 14, 5],
  tuft1: [20, 14, 5],
  tuft2: [20, 14, 5],
  tuft3: [20, 14, 5],
  garden0: [112, 44, 5],
  garden1: [112, 44, 5],
  fountain: [72, 74, 12],
  swallow: [20, 16, 5],
  robin: [16, 13, 3],
  butterfly0: [14, 12, 4],
  butterfly1: [14, 12, 4],
  bee: [8, 7, 2],
  smoke: [26, 23, 6],
  ledger: [16, 13, 4],
} as const;
export const elevations: Readonly<Record<string, string>> = {
  'guild-hall': 'guild',
  home: 'home',
  supplies: 'shop',
  'weavers-house': 'weaver',
  'garden-house': 'garden',
};
export function breeze(t: number, x: number, y: number) {
  // A gust travels across the field. Neighbouring plants lean together.
  const wave = Math.sin(1.65 * t - x * 0.036 + y * 0.014) + 0.39 * Math.sin(t * 3.1 - y * 0.045);
  return Math.round(2 + wave * 1.43);
}
