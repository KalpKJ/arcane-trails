import { ABILITY_FLAG, CLASSES, RECRUIT_FLAG, type ClassDef, type ClassId } from '../data/classes';
import { CLUES, clueFlag } from '../data/clues';
import { bossFlag, ENEMIES } from '../data/enemies';
import { GLADE_AFTERMATH_FLAG, GLADE_RISEN_FLAG, type MapId } from '../data/maps';
import { ELIN_HOME, GLADE_CALLED } from '../data/npcs';
import { QUESTS, type QuestId } from '../data/quests';
import { LIGHT_ORB, spellFlag } from '../data/spells';
import { Inventory } from '../systems/Inventory';
import { SAVE_VERSION, type SaveData } from '../systems/save';

/** Where to put the player in each map. Not every map has a spawn called "start". */
export const WARP_SPAWNS: Partial<Record<MapId, string>> = {
  'whispering-woods': 'from-village',
  'whisperroot-hollow': 'from-woods',
  'ashen-glade': 'from-village',
  home: 'bedside',
  redwash: 'from-glade',
};

/**
 * A point on the story spine you can drop into. Only the things the story actually decides
 * are written down: everything a quest implies - the ability, the boss flags, the reward
 * items, the gold - is worked out from the quest data, so a checkpoint cannot drift out of
 * step with the quests it names.
 */
export interface Checkpoint {
  id: string;
  /** Shown in the menu. Keep it short enough to read in a list. */
  name: string;
  /** What this is for testing. */
  note: string;
  map: MapId;
  spawn: string;
  level: number;
  /** Contracts already finished. */
  done: readonly QuestId[];
  /** The contract in hand, and which objective is current (0 is the first). */
  active?: { quest: QuestId; step: number };
  /** Anything the story set that no quest implies. */
  flags?: readonly string[];
}

/**
 * The Light Orb is learned at a shrine rather than handed over by a quest, so no checkpoint
 * can work it out for itself. Everything from the Hollow onwards has been down the old well.
 */
const LIGHT = spellFlag(LIGHT_ORB.id);

const POTIONS = 5;
/** Spending money, on top of what the finished contracts paid. */
const POCKET_GOLD = 60;

export const CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'waking',
    name: '1. Waking up',
    note: 'The first morning, still undressed. The wardrobe prompt is the first thing.',
    map: 'home',
    spawn: 'bedside',
    level: 1,
    done: [],
    flags: ['morning:undressed', RECRUIT_FLAG],
  },
  {
    id: 'village',
    name: '2. Out in Willowbrook',
    note: 'In plain clothes, with no class yet. Rowan is waiting in the big hall.',
    map: 'willowbrook',
    spawn: 'start',
    level: 1,
    done: [],
    flags: [RECRUIT_FLAG],
  },
  {
    id: 'register',
    name: '3. Signing on',
    note: 'At the desk, unregistered. Talk to Rowan to choose a class and get the test.',
    map: 'guild-hall',
    spawn: 'desk',
    level: 1,
    done: [],
    flags: [RECRUIT_FLAG],
  },
  {
    id: 'trial',
    name: '4. The trial, on the road',
    note: 'Slime bounty in hand, in the Woods. Five cores to collect.',
    map: 'whispering-woods',
    spawn: 'from-village',
    level: 2,
    done: [],
    active: { quest: 'slime-bounty', step: 0 },
  },
  {
    id: 'trial-report',
    name: '5. Trial done, Rowan waiting',
    note: 'Five cores in the bag. Handing them to Rowan teaches the class ability.',
    map: 'guild-hall',
    spawn: 'start',
    level: 3,
    done: [],
    active: { quest: 'slime-bounty', step: 1 },
  },
  {
    id: 'herbalist',
    name: "6. Looking for Elin's camp",
    note: 'Ability learned. The camp is in the south-east of the Woods.',
    map: 'whispering-woods',
    spawn: 'from-village',
    level: 4,
    done: ['slime-bounty'],
    active: { quest: 'missing-herbalist', step: 0 },
  },
  {
    id: 'wolves',
    name: '7. Wolves at the camp',
    note: 'The camp is found. Three wolves to drive off.',
    map: 'whispering-woods',
    spawn: 'from-village',
    level: 4,
    done: ['slime-bounty'],
    active: { quest: 'missing-herbalist', step: 1 },
  },
  {
    id: 'hollow',
    name: '8. Into the Hollow',
    note: 'The Hollow is open. Needs the Light Orb to see down there.',
    map: 'whispering-woods',
    spawn: 'from-hollow',
    level: 5,
    done: ['slime-bounty', 'missing-herbalist'],
    active: { quest: 'into-the-hollow', step: 0 },
    flags: [LIGHT],
  },
  {
    id: 'mire-heart',
    name: '9. The Mire Heart',
    note: 'In the Hollow with the first boss alive. Walk into the arena to wake it.',
    map: 'whisperroot-hollow',
    spawn: 'from-woods',
    level: 6,
    done: ['slime-bounty', 'missing-herbalist'],
    active: { quest: 'into-the-hollow', step: 1 },
    flags: [LIGHT],
  },
  {
    id: 'elin',
    name: '10. Mire Heart down, Elin found',
    note: 'The boss is dead and Elin can be talked to. Then the news goes to Mira.',
    map: 'whisperroot-hollow',
    spawn: 'from-woods',
    level: 7,
    done: ['slime-bounty', 'missing-herbalist'],
    active: { quest: 'into-the-hollow', step: 2 },
    flags: [LIGHT],
  },
  {
    id: 'herb-shop',
    name: "11. Elin's shop",
    note: 'Elin is home. Her shelf is open and she has a favour to ask.',
    map: 'garden-house',
    spawn: 'start',
    level: 8,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    flags: [LIGHT, ELIN_HOME],
  },
  {
    id: 'congratulation',
    name: "12. Rowan's congratulation",
    note: 'All three contracts done. Talking to Rowan is where Bram bursts in.',
    map: 'guild-hall',
    spawn: 'start',
    level: 8,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    flags: [LIGHT, ELIN_HOME],
  },
  {
    id: 'glade-trail',
    name: '13. Sent up the glade trail',
    note: 'Bram has moved to the hall and the trail is open. Walk north past the cottages.',
    map: 'willowbrook',
    spawn: 'from-glade',
    level: 8,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    active: { quest: 'the-ashen-glade', step: 0 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED],
  },
  {
    id: 'ambush',
    name: '14. The glade, before the ambush',
    note: 'The figure charges his spell and calls two wolves to stall for time.',
    map: 'ashen-glade',
    spawn: 'from-village',
    level: 8,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    active: { quest: 'the-ashen-glade', step: 0 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED],
  },
  {
    id: 'wolves-in-ash',
    name: '15. The two wolves',
    note: 'Straight into the ambush. With both down he finishes the spell and shatters the roots.',
    map: 'ashen-glade',
    spawn: 'from-village',
    level: 9,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    active: { quest: 'the-ashen-glade', step: 1 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED],
  },
  {
    id: 'ashen-howl',
    name: '16. The Ashen Howl',
    note: 'The dead wood, the body already up. Straight into the second boss fight.',
    map: 'ashen-glade',
    spawn: 'clearing',
    level: 9,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    active: { quest: 'the-ashen-glade', step: 2 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED, GLADE_AFTERMATH_FLAG, GLADE_RISEN_FLAG],
  },
  {
    id: 'rising',
    name: '17. The body getting up',
    note: 'The curse leaves the roots and revives the second wolf.',
    map: 'ashen-glade',
    spawn: 'clearing',
    level: 9,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    active: { quest: 'the-ashen-glade', step: 2 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED, GLADE_AFTERMATH_FLAG],
  },
  {
    id: 'red-road',
    name: '18. The Redwash',
    note: 'Over the edge of a new region, with the first contract outside Willowbrook in hand.',
    map: 'redwash',
    spawn: 'from-glade',
    level: 10,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow', 'the-ashen-glade'],
    active: { quest: 'the-red-road', step: 0 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED, GLADE_AFTERMATH_FLAG, GLADE_RISEN_FLAG],
  },
  {
    id: 'redwash-voice',
    name: '19. A voice at the cave',
    note: 'All three finds in hand. Follow the voice to the flooded steps.',
    map: 'redwash',
    spawn: 'steps',
    level: 10,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow', 'the-ashen-glade'],
    active: { quest: 'the-red-road', step: 2 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED, GLADE_AFTERMATH_FLAG, GLADE_RISEN_FLAG],
  },
  {
    id: 'done',
    name: '20. Everything so far, finished',
    note: 'Every contract closed, after Elin’s visit to the cottage.',
    map: 'willowbrook',
    spawn: 'start',
    level: 11,
    done: [
      'slime-bounty',
      'missing-herbalist',
      'into-the-hollow',
      'the-ashen-glade',
      'the-red-road',
    ],
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED, GLADE_AFTERMATH_FLAG, GLADE_RISEN_FLAG],
  },
];

/** Objectives of `quest` up to `upTo` are treated as already met. */
function flagsFromObjectives(quest: QuestId, upTo: number, into: Set<string>): void {
  for (const objective of QUESTS[quest].objectives.slice(0, upTo)) {
    if (objective.type === 'kill' && ENEMIES[objective.enemyId].boss) {
      into.add(bossFlag(objective.enemyId));
    }
    if (objective.type === 'find') for (const id of objective.clues) into.add(clueFlag(id));
  }
}

function flagsFor(checkpoint: Checkpoint): string[] {
  const flags = new Set<string>(checkpoint.flags ?? []);
  for (const quest of checkpoint.done) {
    flagsFromObjectives(quest, QUESTS[quest].objectives.length, flags);
    if (QUESTS[quest].rewards.unlocksAbility) flags.add(ABILITY_FLAG);
  }
  if (checkpoint.active)
    flagsFromObjectives(checkpoint.active.quest, checkpoint.active.step, flags);
  return [...flags];
}

/** The gear and money the finished contracts would have handed over by now. */
function inventoryFor(checkpoint: Checkpoint, classDef: ClassDef) {
  const inventory = new Inventory(classDef);
  inventory.addGold(POCKET_GOLD);
  inventory.addPotions(POTIONS);
  const flags = new Set(flagsFor(checkpoint));
  for (const [id, clue] of Object.entries(CLUES)) {
    if (clue.item && flags.has('clue:' + id)) inventory.add(clue.item);
  }
  for (const quest of checkpoint.done) {
    const { gold, item } = QUESTS[quest].rewards;
    inventory.addGold(gold);
    const id = item?.[classDef.id];
    if (id) {
      inventory.add(id);
      inventory.equip(id);
    }
  }
  // Anything the current objective is about to hand over has to be there to hand.
  const current =
    checkpoint.active && QUESTS[checkpoint.active.quest].objectives[checkpoint.active.step];
  if (current?.type === 'talk' && current.hands)
    for (let i = 0; i < current.hands.count; i++) inventory.add(current.hands.itemId);
  return inventory.toJSON();
}

/** Where the two wolves of the ambush are left lying. Once risen, only the first is shown. */
const WOLF_DEATH_SPOTS = [
  { x: 274, y: 256 },
  { x: 348, y: 256 },
];
/** Which objective of the glade contract is the ambush. */
const AMBUSH_STEP = QUESTS['the-ashen-glade'].objectives.findIndex(
  (objective) => objective.type === 'kill' && objective.enemyId === 'wolf',
);

/**
 * The bodies are the ambush's leftovers, so they exist only once it has been fought. Keying
 * them on the dead wood instead would hand two corpses to a checkpoint standing in front of
 * two live wolves, and the glade counts bodies to decide when to raise the boss - it would
 * skip the fight entirely.
 */
function fallenWolvesFor(checkpoint: Checkpoint): { x: number; y: number }[] {
  if (!checkpoint.flags?.includes(GLADE_AFTERMATH_FLAG)) return [];
  const fought = checkpoint.active === undefined || checkpoint.active.step > AMBUSH_STEP;
  return fought ? WOLF_DEATH_SPOTS.map((spot) => ({ ...spot })) : [];
}

/** Turns a checkpoint into a save the game can be started from. */
export function saveForCheckpoint(checkpoint: Checkpoint, classId: ClassId): SaveData {
  const classDef = CLASSES[classId];
  const quests: SaveData['quests'] = {};
  for (const quest of checkpoint.done) {
    quests[quest] = { step: QUESTS[quest].objectives.length, count: 0, complete: true };
  }
  if (checkpoint.active) {
    quests[checkpoint.active.quest] = { step: checkpoint.active.step, count: 0, complete: false };
  }
  return {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    classId,
    level: checkpoint.level,
    xp: 0,
    ...inventoryFor(checkpoint, classDef),
    // Full on arrival: a checkpoint is a place to start from, not a state to survive.
    hp: Number.MAX_SAFE_INTEGER,
    mana: Number.MAX_SAFE_INTEGER,
    quests,
    openedChests: [],
    flags: flagsFor(checkpoint),
    fallenWolves: fallenWolvesFor(checkpoint),
    satchel: null,
    map: checkpoint.map,
    spawn: checkpoint.spawn,
  };
}

export function findCheckpoint(id: string): Checkpoint | undefined {
  return CHECKPOINTS.find((checkpoint) => checkpoint.id === id);
}
