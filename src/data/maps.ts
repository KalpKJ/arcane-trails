import type { QuestId } from './quests';

/** Every map in the game. The id is also the Phaser cache key and the file name. */
export const MAP_IDS = ['willowbrook', 'whispering-woods', 'whisperroot-hollow'] as const;

export type MapId = (typeof MAP_IDS)[number];

export function isMapId(value: unknown): value is MapId {
  return typeof value === 'string' && (MAP_IDS as readonly string[]).includes(value);
}

export function mapPath(id: MapId): string {
  return `assets/maps/${id}.tmj`;
}

/**
 * A map you cannot walk into until a quest is finished. The Hollow stays shut until the
 * herbalist's trail has been followed to its end - Mira, the camp, then the wolves - so the
 * boss can't be reached before the story that explains it.
 */
export const MAP_REQUIRES: Partial<Record<MapId, QuestId>> = {
  'whisperroot-hollow': 'missing-herbalist',
};

/** Where a new game starts. */
export const START_MAP: MapId = 'willowbrook';
export const START_SPAWN = 'start';
