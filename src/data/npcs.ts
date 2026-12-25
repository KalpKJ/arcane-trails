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
 * behind the counter of her shop afterwards, so she walks home instead of standing in a cave
 * saying she is about to. Keyed on the report rather than on finding her, so she is never home before the news is.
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
        lines: ['That diamond is in every rug I make. The point always faces the door.'],
      },
    ],
  },
  porter: {
    id: 'porter',
    name: 'Kit',
    texture: TextureKey.NpcAssistant,
    dialogue: [
      {
        lines: ['Tobin lets me keep the empty bottles. I’m making a wind chime.'],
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
          'I am still reading about that water. Leave the stairs alone until I find a way down.',
        ],
      },
      {
        when: { quest: 'the-red-road', status: 'waiting-on-me' },
        lines: [
          'You followed it all the way to the Steps. Good work.',
          'What is that paper? Let me see it.',
          'An old contract. The guild has always worded them the same way.',
          'The recruit who signed it was very good. Better than I was. I would rather leave it there.',
          'Nobody can go down those stairs through the water. I will look for a way.',
          'These were made for that road. Take them.',
        ],
      },
      {
        when: { quest: 'the-red-road', status: 'active' },
        lines: [
          'Go north through the dead glade and follow the road to its end. Look at anything the guild left behind.',
          'The red silt will slow you down. If something is asleep in it, do not wake it.',
        ],
      },
      {
        when: { quest: 'the-ashen-glade', status: 'complete' },
        actions: [{ type: 'startQuest', quest: 'the-red-road' }],
        lines: [
          'Sit down a moment. You are shaking.',
          'A man in grey broke one of the great roots, and the whole glade died with it. I have no name to give you.',
          'There is one road out of there. It goes north to the Drowned Steps, and nobody from the guild has walked it in fifty years.',
          'It crosses a place called the Redwash. My teacher had it closed.',
          'Find out what that man wanted up there, then come and tell me.',
        ],
      },
      {
        when: { quest: 'the-ashen-glade', status: 'waiting-on-me' },
        lines: [
          'You are covered in ash. How much of the glade is gone?',
          { npc: 'woodsman', text: 'I told you something was wrong up there.' },
          'You did, Bram.',
          'All of it, then. And a dead wolf got up and fought you. Whoever broke that root knew what he was doing.',
          'Take this. You have earned it.',
        ],
      },
      {
        when: { quest: 'the-ashen-glade', status: 'active' },
        lines: ['Take the trail behind the cottages. Bram will let you through now.'],
      },
      {
        // Reached only once Into the Hollow is done: Bram's news is what starts the next job.
        when: { quest: 'into-the-hollow', status: 'complete' },
        actions: [
          { type: 'setFlag', flag: GLADE_CALLED },
          { type: 'startQuest', quest: 'the-ashen-glade' },
        ],
        lines: [
          'Elin is safe and the Mire Heart is dead. Well done.',
          {
            npc: 'woodsman',
            text: 'Rowan! Two blasts, up by the glade. The ground shook under my boots.',
          },
          'Slow down, Bram. Did you see anyone?',
          {
            npc: 'woodsman',
            text: 'Someone in a grey hood, past the trees. Then a flash, right where the big roots come up.',
          },
          'Stay here, Bram. Recruit, take the trail behind the cottages and find out what happened.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'waiting-on-me' },
        lines: [
          'Five cores. Good. The guild pays six gold apiece.',
          'That is the test passed, so I have something for you. Hold still. This is older than the guild.',
          'There. It is yours now, and it does not come off.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'active' },
        lines: [
          'The slimes are in the Whispering Woods, out along the east road.',
          'Keep moving and they cannot land on you. Bring me five cores.',
        ],
      },
      {
        when: { quest: 'slime-bounty', status: 'not-started' },
        flag: RECRUIT_FLAG,
        lines: [
          'Good, you are up. And dressed.',
          'The guild tends the lights along the trails, and they are going out. It was one a month. Now it is one a week.',
          'Each time one goes, the woods get more dangerous.',
          'I have taught you what I can, and I need the help. Are you ready to register as an adventurer?',
        ],
        choice: {
          accept: 'I’m ready',
          decline: 'Not yet',
          declined: ['Take your time. I will be here.'],
        },
        actions: [{ type: 'chooseClass' }],
      },
      {
        // Opens by itself as the player comes back from choosing.
        when: { quest: 'slime-bounty', status: 'not-started' },
        lines: [
          'I thought you would choose that one.',
          'Everyone starts with the same test. Slimes have come out of the Whispering Woods onto the east road.',
          'Put down five, and bring back their cores as proof.',
        ],
        actions: [{ type: 'startQuest', quest: 'slime-bounty' }],
      },
      {
        lines: ['Mira could use your help. Go and see her.'],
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
          'Elin’s alive? Oh, thank goodness.',
          'She left this with me, for whoever found her. It’s yours.',
          'Rowan’s asking for you, up at the hall.',
        ],
      },
      {
        when: { quest: 'into-the-hollow', status: 'active' },
        lines: [
          'Elin’s notes say the Hollow is pitch dark. Look for something down there that gives you light.',
        ],
      },
      {
        when: { quest: 'missing-herbalist', status: 'waiting-on-me' },
        lines: [
          'Wolves? At her camp?',
          'And she left her satchel behind. She must have run.',
          'Thank you for going. Take this, it’s the best thing we have.',
        ],
      },
      {
        when: { quest: 'missing-herbalist', status: 'active' },
        lines: ['Her camp is in the south-east of the Whispering Woods. Please hurry.'],
      },
      {
        // Before the trial is done she has nothing to give out. Without these two the player can
        // take her contract first, which shuts the Woods behind the trial they never accepted and
        // deadlocks the game: one contract at a time, and the only way in needs the other one.
        when: { quest: 'slime-bounty', status: 'not-started' },
        lines: ['You want Rowan, up at the hall. He signs people on.'],
      },
      {
        when: { quest: 'slime-bounty', status: 'active' },
        lines: ['Rowan’s already given you a job. Come and see me when it’s done.'],
      },
      {
        when: { quest: 'missing-herbalist', status: 'not-started' },
        lines: [
          'You’re guild now, aren’t you? I need your help.',
          'Elin from the herb shop went into the Whispering Woods for moonleaf. That was three days ago.',
          'Her camp is in the south-east of the woods. Could you look?',
        ],
        actions: [{ type: 'startQuest', quest: 'missing-herbalist' }],
      },
      {
        // Reached only after The Missing Herbalist is complete (the entries above catch the rest).
        when: { quest: 'into-the-hollow', status: 'not-started' },
        lines: [
          'I’ve been through Elin’s notes. There’s a cave under her camp. She calls it the Hollow.',
          'If the wolves chased her, she’ll have gone in there. Please bring her home.',
        ],
        actions: [{ type: 'startQuest', quest: 'into-the-hollow' }],
      },
      {
        lines: [
          'Elin’s back at work. She says she’s fine, but she’s dusted that counter four times.',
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
          'You killed it? I’ve never seen anything like that.',
          'It grew out of the grey root behind it. That root’s been dead since before I was born.',
          'I think it’s what has been turning the slimes and the wolves.',
          'Tell Mira I’m safe. I left something with her, for whoever found me.',
        ],
      },
      {
        when: { quest: 'into-the-hollow', status: 'active' },
        lines: ['Go and tell Mira. I’ll follow you up, slowly.'],
      },
      {
        // From here on she is home: in the Hollow the entries above always match.
        when: { quest: 'elins-elixirs', status: 'waiting-on-me' },
        lines: [
          'Four, and none of them burst. Thank you.',
          'Two for you. Drink one before a big fight.',
          'I’ll keep one on the shelf from now on.',
        ],
      },
      {
        when: { quest: 'elins-elixirs', status: 'active' },
        lines: ['Four slime cores, when you have them. What can I get you?'],
        actions: [{ type: 'openShop', shop: 'elin' }],
      },
      {
        when: { quest: 'elins-elixirs', status: 'not-started' },
        lines: [
          'Oh, it’s you. Come in, and mind the drying rack.',
          'I’d like to brew you an elixir, but I need four slime cores. Could you bring me some? There’s no hurry.',
        ],
        choice: {
          accept: 'I’ll bring them',
          decline: 'Just browsing',
          declined: ['Of course. Have a look.'],
          declineActions: [{ type: 'openShop', shop: 'elin' }],
        },
        actions: [{ type: 'startQuest', quest: 'elins-elixirs' }],
      },
      {
        lines: ['I only sell what I’ve picked, so there isn’t much. Have a look.'],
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
          'Tobin’s Supplies! Everything an adventurer needs.',
          'Which you’re not, yet. See Rowan first, then I’ll gladly take your money.',
        ],
      },
      {
        lines: ['Tobin’s Supplies! Have a look.'],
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
          'You’ve been up the red road. It’s all over your boots.',
          'A boy used to go up there when I was small. The guild sent him. Lovely manners.',
          'He had a glow to him by the end. Everyone said how well he looked.',
        ],
      },
      {
        // Once Rowan has put something in them. She is the only one uneasy about it, and she
        // never says why, because she does not know - she has only watched it happen before.
        when: { quest: 'slime-bounty', status: 'complete' },
        lines: [
          'Rowan’s given you something. I can see it on you.',
          'Tending the lights, he calls it. My mother called it that too, and the river still went dark.',
        ],
      },
      {
        lines: [
          'When I was a girl, the river glowed blue at night.',
          'It stopped years ago. Nobody remembers why.',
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
        lines: ['Everyone says it’s not my fault. I keep thinking I should have gone up sooner.'],
      },
      {
        when: { quest: 'the-ashen-glade', status: 'active' },
        lines: ['I’d come with you, but I wouldn’t be any use. Go on.'],
      },
      {
        // The blocker. He has a reason and it is a completely ordinary one.
        lines: [
          'Sorry, you can’t go up there today.',
          'My gran says there’s a crystal at the top that’s never once gone out. I’ve been meaning to see it since spring.',
          'So if anyone’s going first, it’s me.',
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
          'Did you really get five? Did they pop?',
          'I’m joining the guild too. I’ve been practising on the fence.',
        ],
      },
      {
        lines: ['Bree and I take turns calling Pip. He goes to whoever has the biscuit.'],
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
          'Look, I found this by the east road. It was glowing this morning.',
          'It’s stopped now. They always stop.',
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
  tobin: { title: 'Tobin’s Supplies', stock: SHOP_STOCK, general: true },
  elin: { title: 'Elin’s Herbs', stock: HERB_STOCK, general: false },
} satisfies Record<string, ShopDef>;
export type ShopId = keyof typeof SHOPS;

/** Price Tobin pays for an item: half its shop price, or a flat amount if nobody stocks it. */
export function sellPrice(id: ItemId): number {
  const listed = [...SHOP_STOCK, ...HERB_STOCK].find((entry) => entry.id === id);
  return listed ? Math.floor(listed.price / 2) : 10;
}
