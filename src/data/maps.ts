import type { QuestId } from './quests';

export const INTERIORS = [
  'home',
  'guild-hall',
  'supplies',
  'weavers-house',
  'garden-house',
] as const;

/** Stable map IDs used by saves and exits. */
export const MAP_IDS = [
  'willowbrook',
  'whispering-woods',
  'whisperroot-hollow',
  'old-well',
  'ashen-glade',
  'redwash',
  ...INTERIORS,
] as const;

export type MapId = (typeof MAP_IDS)[number];

export function isMapId(value: unknown): value is MapId {
  return typeof value === 'string' && (MAP_IDS as readonly string[]).includes(value);
}

/** Set the moment the hooded figure shatters the roots. See src/scenes/world/gladeIncident.ts. */
export const GLADE_AFTERMATH_FLAG = 'glade:aftermath';
/** Set once the body has got up, so dying to the boss does not replay the rising. */
export const GLADE_RISEN_FLAG = 'glade:risen';
export type MapVariant = MapId | 'glade-aftermath';
export function mapVariant(id: MapId, flags: ReadonlySet<string>): MapVariant {
  return id === 'ashen-glade' && flags.has(GLADE_AFTERMATH_FLAG) ? 'glade-aftermath' : id;
}

export function mapPath(id: MapVariant): string {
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
  // Bram is standing across the trail and will not be reasoned with until Rowan sends you.
  'ashen-glade': {
    quest: 'the-ashen-glade',
    need: 'started',
    refusal: 'Bram is planted across the trail. He has been waiting since spring; let him have it.',
  },
  redwash: {
    quest: 'the-red-road',
    need: 'started',
    refusal: 'The old road is red the whole way up. Rowan should hear about the glade first.',
  },
};

/** Where a new game starts. */
export const START_MAP: MapId = 'home';
export const START_SPAWN = 'bedside';
