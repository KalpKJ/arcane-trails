import type { ClassId } from './classes';
import type { EnemyId } from './enemies';
import type { ItemId } from './items';

export type NpcId =
  | 'guildmaster'
  | 'assistant'
  | 'merchant'
  | 'villager'
  | 'herbalist'
  | 'child-boy'
  | 'child-girl'
  | 'porter'
  | 'weaver'
  | 'gardener'
  | 'woodsman';

/** One step of a quest. Steps are completed in order. */
export type Objective =
  | { type: 'reach'; zone: string; text: string }
  | { type: 'kill'; enemyId: EnemyId; count: number; text: string }
  | { type: 'talk'; npcId: NpcId; text: string };

export interface QuestDef {
  id: string;
  name: string;
  objectives: Objective[];
  rewards: {
    gold: number;
    xp: number;
    /** Item given on completion, chosen by class so it is always usable. */
    item?: Record<ClassId, ItemId>;
    /** Teaches the class ability (Fireball / Piercing Arrow), which is locked until then. */
    unlocksAbility?: boolean;
  };
}

const defineQuests = <T extends Record<string, Omit<QuestDef, 'id'>>>(quests: T) =>
  Object.fromEntries(Object.entries(quests).map(([id, q]) => [id, { ...q, id }])) as {
    [K in keyof T]: QuestDef;
  };

/** Quest ids are stored in save files, so don't rename one once it has shipped. */
export const QUESTS = defineQuests({
  'slime-bounty': {
    name: 'Guild Bounty: Slimes',
    objectives: [
      { type: 'kill', enemyId: 'slime', count: 5, text: 'Defeat Forest Slimes' },
      { type: 'talk', npcId: 'guildmaster', text: 'Report to Rowan in the Guild Hall' },
    ],
    // The trial contract. Turning it in is where Rowan teaches you your ability, and it is
    // the first thing in the game the player earns rather than starts with.
    rewards: { gold: 30, xp: 15, unlocksAbility: true },
  },
  'missing-herbalist': {
    name: 'The Missing Herbalist',
    objectives: [
      { type: 'reach', zone: 'herbalist-camp', text: "Find Elin's camp in Whispering Woods" },
      { type: 'kill', enemyId: 'wolf', count: 3, text: 'Drive off the wolves' },
      { type: 'talk', npcId: 'assistant', text: 'Tell Mira what you found' },
    ],
    rewards: {
      gold: 60,
      xp: 40,
      item: { arcanist: 'crystal-staff', hunter: 'ashwood-bow' },
    },
  },
  'into-the-hollow': {
    name: 'Into the Hollow',
    objectives: [
      { type: 'reach', zone: 'hollow-entrance', text: "Enter the cave below Elin's camp" },
      { type: 'kill', enemyId: 'mire-heart', count: 1, text: 'Defeat what lurks in the Hollow' },
      { type: 'talk', npcId: 'herbalist', text: 'Speak with Elin' },
      { type: 'talk', npcId: 'assistant', text: 'Bring the news to Mira' },
    ],
    rewards: {
      gold: 120,
      xp: 90,
      item: { arcanist: 'elder-staff', hunter: 'heartwood-bow' },
    },
  },
  'the-ashen-glade': {
    name: 'The Ashen Glade',
    objectives: [
      { type: 'reach', zone: 'glade-clearing', text: 'Look into Willowbrook Glade' },
      { type: 'kill', enemyId: 'wolf', count: 2, text: 'Defeat the two wolves in the glade' },
      { type: 'kill', enemyId: 'ashen-howl', count: 1, text: 'Put down what rose from the ash' },
      { type: 'talk', npcId: 'guildmaster', text: 'Tell Rowan what you saw' },
    ],
    rewards: {
      gold: 180,
      xp: 150,
      item: { arcanist: 'ashen-mantle', hunter: 'ashen-mantle' },
    },
  },
});

export type QuestId = keyof typeof QUESTS;

export function isQuestId(value: unknown): value is QuestId {
  return typeof value === 'string' && value in QUESTS;
}
