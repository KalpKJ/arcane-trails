import type { MapId } from './maps';

/**
 * The world is a handful of regions, each a main place with several areas around it. The
 * village, both forests and the cave under them are all one region. See docs/WORLD.md §4.
 */
export const REGIONS = {
  willowbrook: {
    name: 'Willowbrook',
    maps: [
      'willowbrook',
      'whispering-woods',
      'whisperroot-hollow',
      'ashen-glade',
      'old-well',
      'home',
      'guild-hall',
      'supplies',
      'weavers-house',
      'garden-house',
    ],
  },
  'drowned-steps': { name: 'The Drowned Steps', maps: ['redwash'] },
} as const satisfies Record<string, { name: string; maps: readonly MapId[] }>;
export type RegionId = keyof typeof REGIONS;

export function regionOf(map: MapId): RegionId {
  const found = (Object.keys(REGIONS) as RegionId[]).find((id) =>
    (REGIONS[id].maps as readonly MapId[]).includes(map),
  );
  if (!found) throw new Error(`Map ${map} is in no region`);
  return found;
}
