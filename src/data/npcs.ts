import { TextureKey } from '../assets';
import type { QuestLog, QuestStatus } from '../systems/QuestLog';
import type { EnemyId } from './enemies';
import type { ItemId } from './items';
import type { NpcId, QuestId } from './quests';

/**
 * When a dialogue entry applies. 'waiting-on-me' means the quest's current objective is
 * to talk to this NPC (e.g. to hand in a bounty).
 */
export interface DialogueCondition {
  quest: QuestId;
  status: QuestStatus | 'waiting-on-me';
}

export type DialogueAction = { type: 'startQuest'; quest: QuestId } | { type: 'openShop' };

export interface DialogueEntry {
  when?: DialogueCondition;
  lines: string[];
  /** Run after the last line. */
  actions?: DialogueAction[];
}

export interface NpcDef {
  id: NpcId;
  name: string;
  texture: string;
  /** Checked top to bottom; the first entry whose condition matches is used. */
  dialogue: DialogueEntry[];
  /**
   * Out of reach until this boss is defeated: no interact prompt and no conversation.
   * Elin is trapped past the Mire Heart, so talking to her first would skip the fight.
   */
  unreachableUntilBoss?: EnemyId;
}

export const NPCS: Record<NpcId, NpcDef> = {
  guildmaster: {
    id: 'guildmaster',
    name: 'Guildmaster Rowan',
    texture: TextureKey.NpcGuildmaster,
    dialogue: [
      {
        when: { quest: 'slime-bounty', status: 'waiting-on-me' },
        lines: ['Five slimes cleared? The road will be safer for it.', 'Here is your bounty.'],
      },
      {
        when: { quest: 'slime-bounty', status: 'active' },
        lines: ['The slimes are thickest in Whispering Woods, east along the road.'],
      },
      {
        when: { quest: 'slime-bounty', status: 'not-started' },
        lines: [
          "So you're the new recruit. Welcome to Willowbrook's Adventurers' Guild.",
          'Something has the creatures of the woods on edge. Slimes are spilling onto the road.',
          'Clear out five of them and the guild will pay you for it.',
        ],
        actions: [{ type: 'startQuest', quest: 'slime-bounty' }],
      },
      {
        lines: [
          'The woods have been restless since the old lights in the ruins went dark.',
          "Mira by the plaza could use help, if you haven't spoken to her yet.",
        ],
      },
    ],
  },
  assistant: {
    id: 'assistant',
    name: 'Mira',
    texture: TextureKey.NpcAssistant,
    dialogue: [
      {
        when: { quest: 'into-the-hollow', status: 'waiting-on-me' },
        lines: [
          "Elin is alive? Oh, thank the stars. She'll be home by nightfall, she always is.",
          'She asked you to have this? Then it is yours. Willowbrook owes you a great deal.',
        ],
      },
      {
        when: { quest: 'into-the-hollow', status: 'active' },
        lines: [
          'The cave below the camp... Elin wrote about it. "The Hollow sleeps in darkness."',
          'If it is dark in there, look for a way to bring light with you.',
        ],
      },
      {
        when: { quest: 'missing-herbalist', status: 'waiting-on-me' },
        lines: [
          "Wolves, at the camp? And Elin's satchel left behind...",
          "She wouldn't leave her herbs unless she had to run. She must have gone deeper in.",
          "Thank you for going. Take this, it's the best thing we have. Elin would want it used.",
        ],
      },
      {
        when: { quest: 'missing-herbalist', status: 'active' },
        lines: ["Elin's camp is in the south-east of Whispering Woods. Please hurry."],
      },
      {
        when: { quest: 'missing-herbalist', status: 'not-started' },
        lines: [
          "You're with the guild? Please, I need help.",
          'My teacher Elin went to gather moonleaf in Whispering Woods three days ago.',
          "She hasn't come back. Her camp is in the south-east of the woods. Could you look?",
        ],
        actions: [{ type: 'startQuest', quest: 'missing-herbalist' }],
      },
      {
        // Reached only after The Missing Herbalist is complete (the entries above catch the rest).
        when: { quest: 'into-the-hollow', status: 'not-started' },
        lines: [
          "I've been through Elin's notes. She mentions a cave under the camp, a 'hollow'.",
          'If the wolves chased her anywhere, it was there. Please, bring her home.',
        ],
        actions: [{ type: 'startQuest', quest: 'into-the-hollow' }],
      },
      {
        lines: ['Elin is resting now. Thank you, truly. Come by any time.'],
      },
    ],
  },
  herbalist: {
    id: 'herbalist',
    name: 'Elin',
    texture: TextureKey.NpcHerbalist,
    unreachableUntilBoss: 'mire-heart',
    dialogue: [
      {
        when: { quest: 'into-the-hollow', status: 'waiting-on-me' },
        lines: [
          "You beat it? The Mire Heart... I've never seen a creature like that.",
          'It was feeding on the old magic down here. The crystals, the shrine - all of it waking up.',
          "Something is stirring the land's magic, and it isn't only here.",
          "Please tell Mira I'm safe. I left something with her for whoever found me.",
        ],
      },
      {
        when: { quest: 'into-the-hollow', status: 'active' },
        lines: ['Careful! It nearly had me. Stay out of the shadows it throws on the ground!'],
      },
      {
        lines: [
          "I'll head home once my legs stop shaking. Thank you, adventurer.",
          'The guild should hear about the magic waking down here.',
        ],
      },
    ],
  },
  merchant: {
    id: 'merchant',
    name: 'Tobin',
    texture: TextureKey.NpcMerchant,
    dialogue: [
      {
        lines: ["Tobin's Supplies! Everything an adventurer needs. Have a look."],
        actions: [{ type: 'openShop' }],
      },
    ],
  },
  villager: {
    id: 'villager',
    name: 'Old Hessa',
    texture: TextureKey.NpcVillager,
    dialogue: [
      {
        lines: [
          'When I was a girl, the river glowed blue at night. Pretty as anything.',
          "It stopped years ago. Nobody remembers why. Odd, isn't it?",
        ],
      },
    ],
  },
};

export function isNpcId(value: unknown): value is NpcId {
  return typeof value === 'string' && value in NPCS;
}

/** The dialogue an NPC should say right now, based on quest progress. */
export function pickDialogue(npc: NpcDef, quests: QuestLog): DialogueEntry {
  const busy = quests.activeQuests().length > 0;
  const entry = npc.dialogue.find(({ when, actions }) => {
    // QuestLog refuses a second contract, so don't let anyone offer one and look ignored.
    if (busy && actions?.some((action) => action.type === 'startQuest')) return false;
    if (!when) return true;
    if (when.status === 'waiting-on-me') return quests.isWaitingOn(when.quest, npc.id);
    return quests.status(when.quest) === when.status;
  });
  // Every NPC ends with an unconditional entry, so this only fails on a data mistake.
  if (!entry) throw new Error(`NPC ${npc.id} has no dialogue for the current state`);
  return entry;
}

/** Price of one health potion at Tobin's. */
export const POTION_PRICE = 15;

/** What Tobin sells, and for how much. Items sell back for half price. */
export const SHOP_STOCK: { id: ItemId; price: number }[] = [
  { id: 'oak-staff', price: 40 },
  { id: 'longbow', price: 40 },
  { id: 'leather-armour', price: 45 },
  { id: 'copper-ring', price: 30 },
  { id: 'swift-charm', price: 55 },
];

/** Price Tobin pays for an item: half its shop price, or a flat amount if he doesn't stock it. */
export function sellPrice(id: ItemId): number {
  const listed = SHOP_STOCK.find((entry) => entry.id === id);
  return listed ? Math.floor(listed.price / 2) : 10;
}
