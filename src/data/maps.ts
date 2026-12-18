import type { QuestId } from './quests';

export const INTERIORS = [
  'home',
  'guild-hall',
  'supplies',
  'weavers-house',
  'garden-house',
] as const;

/** Every map in the game. The id is also the Phaser cache key and the file name. */
export const MAP_IDS = [
  'willowbrook',
  'whispering-woods',
  'whisperroot-hollow',
  'old-well',
  'ashen-glade',
  ...INTERIORS,
] as const;

export type MapId = (typeof MAP_IDS)[number];

export function isMapId(value: unknown): value is MapId {
  return typeof value === 'string' && (MAP_IDS as readonly string[]).includes(value);
}

export function mapPath(id: MapId): string {
  return `assets/maps/${id}.tmj`;
}

/** What a map asks of the player before it will let them in, and what to say when it won't. */
export interface MapGate {
  quest: QuestId;
  /** 'started': the contract is in hand. 'complete': the whole trail has been walked. */
  need: 'started' | 'complete';
  refusal: string;
}

/**
 * Maps that stay shut until the story has caught up with them, so the world visibly opens as
 * the player earns their way through it.
 *
 * The Woods only asks that Rowan has signed a contract - the trial's slimes live there, so
 * asking for the trial to be finished would lock the quest behind itself.
 */
export const MAP_REQUIRES: Partial<Record<MapId, MapGate>> = {
  'whispering-woods': {
    quest: 'slime-bounty',
    need: 'started',
    refusal: 'The guild posts the east road. Take a contract from Rowan first.',
  },
  'whisperroot-hollow': {
    quest: 'missing-herbalist',
    need: 'complete',
    refusal: 'A cold draught comes up out of the dark. Not yet - find Elin first.',
  },
};

/** Where a new game starts. */
export const START_MAP: MapId = 'home';
export const START_SPAWN = 'bedside';
