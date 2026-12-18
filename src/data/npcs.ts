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

export type DialogueAction =
  { type: 'startQuest'; quest: QuestId } | { type: 'openShop' } | { type: 'setFlag'; flag: string };

/**
 * Set when the player reports back to Mira. Elin is placed in the Hollow until it is set and
 * beside Mira afterwards, so she walks home instead of standing in a cave saying she is about
 * to. Keyed on the report rather than on finding her, so she is never home before the news is.
 */
export const ELIN_HOME = 'elin-home';

/**
 * Set when Rowan sends the player up the glade trail. Bram stands across that trail until
 * then, and is in the guild hall afterwards, because he is the one who came to report it.
 */
export const GLADE_CALLED = 'glade:called';

/**
 * Whether a placement of an NPC exists right now. A character can be listed in more than one
 * map and appear only in the one the story has reached: Elin waits in the Hollow until she is
 * found, then stands in Willowbrook. Map objects carry `needsFlag` / `hiddenByFlag`.
 */
export function placementVisible(
  flags: ReadonlySet<string>,
  needsFlag?: string,
  hiddenByFlag?: string,
): boolean {
  if (needsFlag !== undefined && !flags.has(needsFlag)) return false;
  if (hiddenByFlag !== undefined && flags.has(hiddenByFlag)) return false;
  return true;
}

/**
 * A line of a conversation. A bare string is said by whoever the player is talking to;
 * naming an NPC hands the box to them mid-conversation, which is how Bram gets to burst
 * into the guild hall while Rowan is still talking.
 */
export type DialogueLine = string | { npc: NpcId; text: string };

export interface DialogueEntry {
  when?: DialogueCondition;
  lines: DialogueLine[];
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
   * Plays about near where it was placed instead of standing still: the radius it strays
   * inside, in pixels. Left out, the character stands where it was put, which is what you
   * want for anyone doing a job.
   */
  wanderRadius?: number;
  /**
   * Out of reach until this boss is defeated: no interact prompt and no conversation.
   * Elin is trapped past the Mire Heart, so talking to her first would skip the fight.
   */
  unreachableUntilBoss?: EnemyId;
}

export const NPCS: Record<NpcId, NpcDef> = {
  weaver: {
    id: 'weaver',
    name: 'Nell the Weaver',
    texture: TextureKey.NpcVillager,
    dialogue: [
      {
        lines: [
          'I stitched that diamond into every rug in Willowbrook.',
          'You can always find the door if you follow the point.',
        ],
      },
    ],
  },
  gardener: {
    id: 'gardener',
    name: 'Fern',
    texture: TextureKey.NpcHerbalist,
    dialogue: [
      {
        lines: [
          'The mint is for tea. The nettles are for anyone who picks the mint without asking.',
        ],
      },
    ],
  },
  porter: {
    id: 'porter',
    name: 'Kit',
    texture: TextureKey.NpcAssistant,
    dialogue: [
      {
        lines: [
          'Tobin keeps the potions on the counter. I keep the empties.',
          'I’m saving up enough to make a wind chime.',
        ],
      },
    ],
  },
  guildmaster: {
    id: 'guildmaster',
    name: 'Guildmaster Rowan',
    texture: TextureKey.NpcGuildmaster,
    dialogue: [
      {
        when: { quest: 'the-ashen-glade', status: 'complete' },
        lines: [
          'Sit down. You are shaking and pretending you are not.',
          'A man in grey, cutting at the roots, and the wood dead behind him before he was out of sight.',
          'I have no name to give you. I wish I had.',
        ],
      },
      {
        when: { quest: 'the-ashen-glade', status: 'waiting-on-me' },
        lines: [
          'You are back. And the glade?',
          'Grey. All of it, in an afternoon.',
          { npc: 'woodsman', text: 'I told you. I told you something was wrong up there.' },
          'You did, Bram. Go and sit down.',
          'Whoever he was, he knew what he was cutting, and he knew what cutting it would do.',
          'Take this. You have earned better than my thanks, and I have little else to give.',
        ],
      },
      {
        when: { quest: 'the-ashen-glade', status: 'active' },
        lines: [
          'Up the trail behind the cottages. Bram will not stop you now.',
          'Whatever is happening up there, I want it seen before it is finished.',
        ],
      },
      {
        // Reached only once Into the Hollow is done: Bram's news is what starts the next job.
        when: { quest: 'into-the-hollow', status: 'complete' },
        actions: [
          { type: 'setFlag', flag: GLADE_CALLED },
          { type: 'startQuest', quest: 'the-ashen-glade' },
        ],
        lines: [
          'There you are. Sit, sit. Elin is home, and the thing under the Hollow is not.',
          'I have been doing this a long time and I have never signed anyone who came back from a first year like yours.',
          'So. Formally, and only once, because you will get insufferable: well done.',
          { npc: 'woodsman', text: 'Rowan - Guildmaster - sorry, sorry, I ran -' },
          {
            npc: 'woodsman',
            text: 'It is the glade. Up past the cottages. Something is happening in there.',
          },
          {
            npc: 'woodsman',
            text: 'The birds went all at once. All of them. And I heard chopping.',
          },
          'Chopping. In Willowbrook Glade.',
          'Nobody in this village cuts in the glade. Nobody has for a hundred years.',
          'Go up and look. Only look. Come straight back and tell me what you see.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'waiting-on-me' },
        lines: [
          'Five, and you walked back. That is more than the last one managed.',
          'Here is your bounty. And something the guild owes you for it.',
          'Hold still. This is older than the guild, and it does not like being hurried.',
          'There. That is yours now. It will not come off, so spend it well.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'active' },
        lines: [
          'East road is yours now - I have posted you for it.',
          'The slimes are thickest in the Whispering Woods. Keep moving and they cannot land on you.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'not-started' },
        lines: [
          "So you're the one who answered. I had stopped expecting anyone.",
          "This guild's work was never monsters. We tend the lights along the trails - the",
          'crystals, where the old roots come up near the surface. Keeps the woods ordinary.',
          'They have been going out. One a month, then one a week, east along the road.',
          'And the woods have been getting braver ever since. Slimes on the road now.',
          'Clear five of them off it and you are guild. That is the whole trial.',
          'I would walk it myself. These legs stopped agreeing to that a long while back.',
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
        actions: [{ type: 'setFlag', flag: ELIN_HOME }],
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
        // Before the trial is done she has nothing to give out. Without these two the player can
        // take her contract first, which shuts the Woods behind the trial they never accepted and
        // deadlocks the game: one contract at a time, and the only way in needs the other one.
        when: { quest: 'slime-bounty', status: 'not-started' },
        lines: [
          "You want Rowan, up at the hall - he's the one who signs people on.",
          'I only keep the ledgers. And I would not know where to send you yet.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'active' },
        lines: [
          'Rowan has you on the road, I hear. Finish that first.',
          'What I need asking is not a job for someone the guild has not signed.',
        ],
      },
      {
        when: { quest: 'missing-herbalist', status: 'not-started' },
        lines: [
          "You're guild now. Then please, I need help, and I have been waiting to ask.",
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
        lines: [
          'Go on, tell Mira. She will have worn a groove in the floor by now.',
          'I will follow you up. Slowly.',
        ],
      },
      {
        // Only reached once she is home: in the Hollow the entries above always match.
        lines: [
          'Still here, and still shaking a little. Thank you for that.',
          'I have been going over what I saw down there, and it will not sit right.',
          'Whatever is pulling at the old magic, it was not that creature. It was only feeding.',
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
        // Once Rowan has put something in them. She is the only one uneasy about it, and she
        // never says why, because she does not know - she has only watched it happen before.
        when: { quest: 'slime-bounty', status: 'complete' },
        lines: [
          'He gave you something, didn’t he. I can see it on you.',
          'Tending the lights, he calls it. My mother called it that too.',
          'Funny word for it. All that tending, and the river still went dark.',
        ],
      },
      {
        lines: [
          'When I was a girl, the river glowed blue at night. Pretty as anything.',
          "It stopped years ago. Nobody remembers why. Odd, isn't it?",
        ],
      },
    ],
  },
  woodsman: {
    id: 'woodsman',
    name: 'Bram',
    texture: TextureKey.NpcBram,
    dialogue: [
      {
        when: { quest: 'the-ashen-glade', status: 'complete' },
        lines: [
          'Everyone keeps telling me it was not my fault for not going in sooner.',
          'I would have been in there when it turned. I know that. It does not help much.',
        ],
      },
      {
        when: { quest: 'the-ashen-glade', status: 'active' },
        lines: [
          'You are still here? Go, go.',
          'I would come with you. I would. I just would not be any use.',
        ],
      },
      {
        // The blocker. He has a reason and it is a completely ordinary one.
        lines: [
          'Oh - no. Sorry. Not up there, not today.',
          'My gran says there is a crystal at the top of this trail that has never once gone out.',
          'I am going to go up and see it. I have been going to go up and see it since spring.',
          'So if anyone is going first, it is me. That is only fair.',
        ],
      },
    ],
  },
  'child-boy': {
    id: 'child-boy',
    name: 'Tam',
    texture: TextureKey.NpcChildBoy,
    wanderRadius: 24,
    dialogue: [
      {
        when: { quest: 'slime-bounty', status: 'complete' },
        lines: [
          'You really did it. Were there five? Did they pop?',
          "I'm going to be guild as well. I've been practising on the fence.",
        ],
      },
      {
        lines: ['Bree and I take turns calling Pip.', 'He always runs to whoever has the biscuit.'],
      },
    ],
  },
  'child-girl': {
    id: 'child-girl',
    name: 'Bree',
    texture: TextureKey.NpcChildGirl,
    wanderRadius: 24,
    dialogue: [
      {
        // She has no idea what she is describing. Nobody in Willowbrook does yet.
        lines: [
          'Look what I found by the east road. It was glowing this morning.',
          'It is not now. They all stop. I keep finding ones that stopped.',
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
