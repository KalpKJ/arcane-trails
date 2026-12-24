import type { ClueId } from './clues';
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
  | 'woodsman';

/** One step of a quest. Steps are completed in order. */
export type Objective =
  | { type: 'reach'; zone: string; text: string }
  | { type: 'kill'; enemyId: EnemyId; count: number; text: string }
  /** Counted from the bag, not from kills. While it is open, `from` always drops one. */
  | { type: 'collect'; itemId: ItemId; from: EnemyId; count: number; text: string }
  /** Things to look at, in any order. Ones read before the objective came up still count. */
  | { type: 'find'; clues: ClueId[]; count: number; text: string }
  /** `hands` is taken out of the bag when the conversation closes. */
  | { type: 'talk'; npcId: NpcId; text: string; hands?: { itemId: ItemId; count: number } };

export interface QuestDef {
  id: string;
  name: string;
  /** A favour rather than a contract: it can run alongside one, and never blocks the story. */
  side?: boolean;
  objectives: Objective[];
  rewards: {
    gold: number;
    xp: number;
    /** Item given on completion, chosen by class so it is always usable. */
    item?: Record<ClassId, ItemId>;
    /** Given to either class, on top of `item`. */
    extras?: ItemId[];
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
      {
        type: 'collect',
        itemId: 'slime-core',
        from: 'slime',
        count: 5,
        text: 'Collect Slime Cores',
      },
      {
        type: 'talk',
        npcId: 'guildmaster',
        text: 'Bring the cores to Rowan',
        hands: { itemId: 'slime-core', count: 5 },
      },
    ],
    // The gold is Rowan buying the cores, at six apiece. Turning it in is where Rowan teaches you your ability, and it is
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
  // The first contract outside Willowbrook's own ground, and the first proof that somebody
  // stood here before. It ends at a door nobody can open yet.
  'the-red-road': {
    name: 'The Red Road',
    objectives: [
      { type: 'reach', zone: 'redwash-edge', text: 'Go north from the dead glade' },
      {
        type: 'find',
        clues: ['redwash-contract', 'redwash-cloth', 'redwash-stone'],
        count: 3,
        text: 'Search by the three old lamps',
      },
      {
        type: 'reach',
        zone: 'drowned-steps',
        text: 'Light the three lamps and pass the ward',
      },
      { type: 'kill', enemyId: 'thresher', count: 2, text: 'Clear the threshers off the Steps' },
      { type: 'find', clues: ['steps-door'], count: 1, text: 'See where the stairs go' },
      { type: 'talk', npcId: 'guildmaster', text: 'Tell Rowan. All of it' },
    ],
    rewards: {
      gold: 220,
      xp: 200,
      item: { arcanist: 'fen-waders', hunter: 'fen-waders' },
    },
  },
  'elins-elixirs': {
    name: 'Something for the Pot',
    side: true,
    objectives: [
      {
        type: 'collect',
        itemId: 'slime-core',
        from: 'slime',
        count: 4,
        text: 'Collect Slime Cores for Elin',
      },
      {
        type: 'talk',
        npcId: 'herbalist',
        text: 'Take the cores to Elin’s shop',
        hands: { itemId: 'slime-core', count: 4 },
      },
    ],
    rewards: { gold: 35, xp: 25, extras: ['slime-elixir', 'slime-elixir'] },
  },
});

export type QuestId = keyof typeof QUESTS;

export function isQuestId(value: unknown): value is QuestId {
  return typeof value === 'string' && value in QUESTS;
}
