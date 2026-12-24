import { TextureKey } from '../assets';
import { RECRUIT_FLAG } from './classes';
import type { QuestLog, QuestStatus } from '../systems/QuestLog';
import type { EnemyId } from './enemies';
import type { ItemId } from './items';
import { QUESTS, type NpcId, type QuestId } from './quests';

/**
 * When a dialogue entry applies. 'waiting-on-me' means the quest's current objective is
 * to talk to this NPC (e.g. to hand in a bounty).
 */
export interface DialogueCondition {
  quest: QuestId;
  status: QuestStatus | 'waiting-on-me';
}

export type DialogueAction =
  | { type: 'startQuest'; quest: QuestId }
  | { type: 'openShop'; shop: ShopId }
  | { type: 'setFlag'; flag: string }
  /** Opens class select. Only Rowan does this, once. */
  | { type: 'chooseClass' };

/** A question at the end of a conversation. Saying yes runs the entry's actions. */
export interface DialogueChoice {
  accept: string;
  decline: string;
  /** Said if the player declines. */
  declined: DialogueLine[];
  /** Run instead of the entry's actions if the player declines. */
  declineActions?: DialogueAction[];
}

/**
 * Set when the player reports back to Mira. Elin is placed in the Hollow until it is set and
 * behind the counter of her shop afterwards, so she walks home instead of standing in a cave saying she is about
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
 * found, then keeps her shop. Map objects carry `needsFlag` / `hiddenByFlag`.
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
  /** Also needs this story flag to be set. */
  flag?: string;
  lines: DialogueLine[];
  /** Run after the last line. */
  actions?: DialogueAction[];
  choice?: DialogueChoice;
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
  /**
   * Works behind a counter: the band in front of it, in pixels below where they stand, that
   * a customer can talk from.
   */
  counter?: { near: number; far: number };
}

const DESK = { near: 39, far: 59 };
const TABLE = { near: 57, far: 84 };

export const NPCS: Record<NpcId, NpcDef> = {
  weaver: {
    id: 'weaver',
    name: 'Nell the Weaver',
    texture: TextureKey.NpcVillager,
    counter: TABLE,
    dialogue: [
      {
        lines: [
          'I stitched that diamond into every rug in Willowbrook.',
          'You can always find the door if you follow the point.',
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
    counter: DESK,
    dialogue: [
      {
        when: { quest: 'the-red-road', status: 'complete' },
        lines: [
          'I am reading about water. It is slower than walking, and I am out of practice at both.',
          'Leave the Steps alone until I have it worked out. I mean that kindly.',
        ],
      },
      {
        when: { quest: 'the-red-road', status: 'waiting-on-me' },
        lines: [
          'You lit all three. I saw it from the window. I had forgotten what that road looks like with a light on it.',
          'And you found the Steps.',
          'What is that you are holding? Ah. Give that here a moment.',
          'It is only old paper. The guild has always needed people. Of course the wording is the same.',
          'The one it was written for was very good. Better than I was. That is all I am going to say about it.',
          'Nobody can go down those stairs through that water. When I have found out how, you will be the first to know.',
          'These were made for that road. Somebody should wear them.',
        ],
      },
      {
        when: { quest: 'the-red-road', status: 'active' },
        lines: [
          'North, past what is left of the roots. Your orb will wake the lamps, if anything will.',
          'Keep off the red ground where you can. It holds on. And if something is asleep out there, let it sleep.',
        ],
      },
      {
        when: { quest: 'the-ashen-glade', status: 'complete' },
        actions: [{ type: 'startQuest', quest: 'the-red-road' }],
        lines: [
          'Sit down. You are shaking and pretending you are not.',
          'A man in grey broke one of the great roots, and a whole wood died in the time it took him to vanish.',
          'I have no name to give you. I wish I had. But there is only one road out of that glade, and it goes north.',
          'It is not Willowbrook up there. It is the Drowned Steps, and we have not kept a light on it in fifty years.',
          'There are three guild lamps in a place called the Redwash. My own teacher had them put out.',
          'Light them again, and see what a man like that wanted up there. Then come back and tell me. All of it.',
        ],
      },
      {
        when: { quest: 'the-ashen-glade', status: 'waiting-on-me' },
        lines: [
          'You are back. And the glade?',
          'Grey. All of it, in an afternoon.',
          { npc: 'woodsman', text: 'I told you. I told you something was wrong up there.' },
          'You did, Bram. Go and sit down.',
          'The roots bled into a dead wolf and it stood up again? Whoever broke them knew what he was doing.',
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
          'Elin is safe and the Mire Heart is dead. You have done the guild proud.',
          {
            npc: 'woodsman',
            text: 'Rowan! Two blasts up by the glade. The ground shook right under my boots.',
          },
          'Bram, take a breath. Did you see anyone?',
          {
            npc: 'woodsman',
            text: 'A grey hood, beyond the trees. Then a flash where the big roots break through the soil.',
          },
          'Stay here, Bram. You know the trail behind the cottages, recruit. Find out what happened.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'waiting-on-me' },
        lines: [
          'Five cores, and you walked back with them. That is more than the last one managed.',
          'The guild buys these. Six gold apiece, and no, I will not say what we do with them.',
          'That is the test passed. So there is something else the guild owes you.',
          'Hold still. This is older than the guild, and it does not like being hurried.',
          'There. That is yours now. It will not come off, so spend it well.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'active' },
        lines: [
          'East road is yours now - I have posted you for it.',
          'The slimes are thickest in the Whispering Woods. Keep moving and they cannot land on you.',
          'Bring me the cores. Anyone can say they killed five.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'not-started' },
        flag: RECRUIT_FLAG,
        lines: [
          'There you are. Up before noon, and dressed. I am choosing to be encouraged.',
          'You know what this guild does. We tend the lights along the trails, where the old roots come up.',
          'They have been going out. One a month, then one a week. The woods get braver every time.',
          'I have taught you the basics of a fair few weapons by now. I need another pair of hands, and I trust yours.',
          'So I will ask it properly. Are you ready to register as an adventurer?',
        ],
        choice: {
          accept: 'I am ready',
          decline: 'Not yet',
          declined: [
            'Good. The ones who say yes before I have finished asking never last.',
            'I will be here. I am always here.',
          ],
        },
        actions: [{ type: 'chooseClass' }],
      },
      {
        // Opens by itself as the player comes back from choosing.
        when: { quest: 'slime-bounty', status: 'not-started' },
        lines: [
          'That one. Yes. It sat right in your hands from the first week.',
          'Now, a test. Everyone gets one, so do not take it to heart.',
          'Slimes have come up onto the east road, out of the Whispering Woods.',
          'Put down five and bring me back their cores as proof. I will buy them off you.',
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
          'Rowan is waiting in the guild hall. Tell him what you found beneath the woods.',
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
          'Elin keeps the herb shop. She went into Whispering Woods for moonleaf three days ago.',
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
        lines: [
          'Elin is back behind her counter. She says she is fine. She has dusted it four times.',
          'Go and see her, if you need anything for the road.',
        ],
      },
    ],
  },
  herbalist: {
    id: 'herbalist',
    name: 'Elin',
    texture: TextureKey.NpcHerbalist,
    unreachableUntilBoss: 'mire-heart',
    counter: TABLE,
    dialogue: [
      {
        when: { quest: 'into-the-hollow', status: 'waiting-on-me' },
        lines: [
          "You beat it? The Mire Heart... I've never seen a creature like that.",
          'It grew up out of that root behind it. The big grey one. That has been dead since before I was born.',
          'Things go wrong around a dead root. The slimes, the wolves. I think that is all that has been happening to us.',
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
        // From here on she is home: in the Hollow the entries above always match.
        when: { quest: 'elins-elixirs', status: 'waiting-on-me' },
        lines: [
          'Four, and none of them burst. You have careful hands.',
          'Give me a moment. It has to come off the heat while it is still arguing.',
          'There. Two for you. Drink one before something large, not after.',
          'I will keep one back on the shelf from now on.',
        ],
      },
      {
        when: { quest: 'elins-elixirs', status: 'active' },
        lines: ['Four slime cores, when you have them. The pot can wait. What can I get you?'],
        actions: [{ type: 'openShop', shop: 'elin' }],
      },
      {
        when: { quest: 'elins-elixirs', status: 'not-started' },
        lines: [
          'Oh, it is you. Come in, mind the drying rack. Still here, and only shaking a little.',
          'It will not sit right with me, what I saw down there. That creature was only feeding.',
          'So I would like to be useful. There is an elixir I have not brewed in years.',
          'I need four slime cores for it. Would you bring me some? There is no hurry.',
        ],
        choice: {
          accept: 'I will bring them',
          decline: 'Just browsing',
          declined: ['Of course. I have not much in, but have a look.'],
          declineActions: [{ type: 'openShop', shop: 'elin' }],
        },
        actions: [{ type: 'startQuest', quest: 'elins-elixirs' }],
      },
      {
        lines: ['There is not much on the shelf. I only pick what I can carry. Have a look.'],
        actions: [{ type: 'openShop', shop: 'elin' }],
      },
    ],
  },
  merchant: {
    id: 'merchant',
    name: 'Tobin',
    texture: TextureKey.NpcMerchant,
    counter: DESK,
    dialogue: [
      {
        flag: RECRUIT_FLAG,
        lines: [
          "Tobin's Supplies! Everything an adventurer needs.",
          'Which you are not, yet. Go and see Rowan, then come back and I will rob you properly.',
        ],
      },
      {
        lines: ["Tobin's Supplies! Everything an adventurer needs. Have a look."],
        actions: [{ type: 'openShop', shop: 'tobin' }],
      },
    ],
  },
  villager: {
    id: 'villager',
    name: 'Old Hessa',
    texture: TextureKey.NpcVillager,
    dialogue: [
      {
        when: { quest: 'the-red-road', status: 'complete' },
        lines: [
          'You have been up the red road. I can smell it on your boots.',
          'There was a boy who used to go up there, when I was small. Lovely manners. The guild sent him.',
          'He had a sort of glow to him, by the end. We all said how well he was looking.',
        ],
      },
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
export function pickDialogue(
  npc: NpcDef,
  quests: QuestLog,
  flags: ReadonlySet<string> = new Set(),
): DialogueEntry {
  const busy = quests.activeContracts().length > 0;
  const entry = npc.dialogue.find(({ when, flag, actions }) => {
    if (flag && !flags.has(flag)) return false;
    // QuestLog refuses a second contract, so don't let anyone offer one and look ignored.
    if (
      busy &&
      actions?.some((action) => action.type === 'startQuest' && !QUESTS[action.quest].side)
    )
      return false;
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

export interface StockEntry {
  id: ItemId;
  price: number;
  /** How many there are until the shelf is refilled. Left out, there is always another. */
  limit?: number;
  /** Only on the shelf once this quest is done. */
  after?: QuestId;
}

/** What Tobin sells, and for how much. Items sell back for half price. */
export const SHOP_STOCK: StockEntry[] = [
  { id: 'oak-staff', price: 40 },
  { id: 'longbow', price: 40 },
  { id: 'leather-armour', price: 45 },
  { id: 'copper-ring', price: 30 },
  { id: 'swift-charm', price: 55 },
  { id: 'iron-helm', price: 45 },
  { id: 'ranger-pants', price: 30 },
  { id: 'windstep-boots', price: 40 },
  { id: 'iron-gauntlets', price: 40 },
];

/**
 * Elin's shelf: a handful, because she only sells what she has picked. It fills up again
 * whenever the player has been out on the trails. See GameState.shelf.
 */
export const HERB_STOCK: StockEntry[] = [
  { id: 'moonleaf', price: 12, limit: 3 },
  { id: 'bitterroot', price: 16, limit: 2 },
  { id: 'slime-elixir', price: 28, limit: 1, after: 'elins-elixirs' },
];

export interface ShopDef {
  title: string;
  stock: StockEntry[];
  /** Sells health potions, and buys things back. */
  general: boolean;
}

export const SHOPS = {
  tobin: { title: "Tobin's Supplies", stock: SHOP_STOCK, general: true },
  elin: { title: "Elin's Herbs", stock: HERB_STOCK, general: false },
} satisfies Record<string, ShopDef>;
export type ShopId = keyof typeof SHOPS;

/** Price Tobin pays for an item: half its shop price, or a flat amount if nobody stocks it. */
export function sellPrice(id: ItemId): number {
  const listed = [...SHOP_STOCK, ...HERB_STOCK].find((entry) => entry.id === id);
  return listed ? Math.floor(listed.price / 2) : 10;
}
