import { TextureKey } from '../assets';
import type { QuestLog, QuestStatus } from '../systems/QuestLog';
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
        lines: ["I'm searching Elin's notes for where she might have gone. Thank you, truly."],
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
  const entry = npc.dialogue.find(({ when }) => {
    if (!when) return true;
    if (when.status === 'waiting-on-me') return quests.isWaitingOn(when.quest, npc.id);
    return quests.status(when.quest) === when.status;
  });
  // Every NPC ends with an unconditional entry, so this only fails on a data mistake.
  if (!entry) throw new Error(`NPC ${npc.id} has no dialogue for the current state`);
  return entry;
}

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
