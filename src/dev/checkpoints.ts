import { ABILITY_FLAG, CLASSES, type ClassDef, type ClassId } from '../data/classes';
import { bossFlag, ENEMIES } from '../data/enemies';
import { GLADE_AFTERMATH_FLAG, GLADE_RISEN_FLAG, type MapId } from '../data/maps';
import { ELIN_HOME, GLADE_CALLED } from '../data/npcs';
import { QUESTS, type QuestId } from '../data/quests';
import { LIGHT_ORB, spellFlag } from '../data/spells';
import { Inventory } from '../systems/Inventory';
import { SAVE_VERSION, type SaveData } from '../systems/save';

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
    flags: ['morning:undressed'],
  },
  {
    id: 'village',
    name: '2. Out in Willowbrook',
    note: 'Dressed, no contract. Rowan has the trial waiting.',
    map: 'willowbrook',
    spawn: 'start',
    level: 1,
    done: [],
  },
  {
    id: 'trial',
    name: '3. The trial, on the road',
    note: 'Slime bounty in hand, in the Woods. Five slimes to kill.',
    map: 'whispering-woods',
    spawn: 'from-village',
    level: 2,
    done: [],
    active: { quest: 'slime-bounty', step: 0 },
  },
  {
    id: 'trial-report',
    name: '4. Trial done, Rowan waiting',
    note: 'Five slimes down. Talking to Rowan teaches the class ability.',
    map: 'guild-hall',
    spawn: 'start',
    level: 3,
    done: [],
    active: { quest: 'slime-bounty', step: 1 },
  },
  {
    id: 'herbalist',
    name: "5. Looking for Elin's camp",
    note: 'Ability learned. The camp is in the south-east of the Woods.',
    map: 'whispering-woods',
    spawn: 'from-village',
    level: 4,
    done: ['slime-bounty'],
    active: { quest: 'missing-herbalist', step: 0 },
  },
  {
    id: 'wolves',
    name: '6. Wolves at the camp',
    note: 'The camp is found. Three wolves to drive off.',
    map: 'whispering-woods',
    spawn: 'from-village',
    level: 4,
    done: ['slime-bounty'],
    active: { quest: 'missing-herbalist', step: 1 },
  },
  {
    id: 'hollow',
    name: '7. Into the Hollow',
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
    name: '8. The Mire Heart',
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
    name: '9. Mire Heart down, Elin found',
    note: 'The boss is dead and Elin can be talked to. Then the news goes to Mira.',
    map: 'whisperroot-hollow',
    spawn: 'from-woods',
    level: 7,
    done: ['slime-bounty', 'missing-herbalist'],
    active: { quest: 'into-the-hollow', step: 2 },
    flags: [LIGHT],
  },
  {
    id: 'congratulation',
    name: "10. Rowan's congratulation",
    note: 'All three contracts done. Talking to Rowan is where Bram bursts in.',
    map: 'guild-hall',
    spawn: 'start',
    level: 8,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    flags: [LIGHT, ELIN_HOME],
  },
  {
    id: 'glade-trail',
    name: '11. Sent up the glade trail',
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
    name: '12. The glade, before the ambush',
    note: 'Watch the figure shatter the roots, then fight the two wolves.',
    map: 'ashen-glade',
    spawn: 'from-village',
    level: 8,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    active: { quest: 'the-ashen-glade', step: 0 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED],
  },
  {
    id: 'wolves-in-ash',
    name: '13. The two wolves in the ash',
    note: 'The dead wood with the ambush waiting. Both bodies down is what raises the boss.',
    map: 'ashen-glade',
    spawn: 'clearing',
    level: 9,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    active: { quest: 'the-ashen-glade', step: 1 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED, GLADE_AFTERMATH_FLAG],
  },
  {
    id: 'ashen-howl',
    name: '14. The Ashen Howl',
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
    name: '15. The body getting up',
    note: 'The curse leaves the roots and revives the second wolf.',
    map: 'ashen-glade',
    spawn: 'clearing',
    level: 9,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow'],
    active: { quest: 'the-ashen-glade', step: 2 },
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED, GLADE_AFTERMATH_FLAG],
  },
  {
    id: 'done',
    name: '16. Everything so far, finished',
    note: 'Both bosses dead, every contract closed. The end of the written story.',
    map: 'willowbrook',
    spawn: 'start',
    level: 10,
    done: ['slime-bounty', 'missing-herbalist', 'into-the-hollow', 'the-ashen-glade'],
    flags: [LIGHT, ELIN_HOME, GLADE_CALLED, GLADE_AFTERMATH_FLAG, GLADE_RISEN_FLAG],
  },
];

/** Objectives of `quest` up to `upTo` are treated as already met. */
function flagsFromObjectives(quest: QuestId, upTo: number, into: Set<string>): void {
  for (const objective of QUESTS[quest].objectives.slice(0, upTo)) {
    if (objective.type === 'kill' && ENEMIES[objective.enemyId].boss) {
      into.add(bossFlag(objective.enemyId));
    }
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
  for (const quest of checkpoint.done) {
    const { gold, item } = QUESTS[quest].rewards;
    inventory.addGold(gold);
    const id = item?.[classDef.id];
    if (id) {
      inventory.add(id);
      inventory.equip(id);
    }
  }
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
