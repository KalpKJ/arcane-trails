import type { ClueId } from '../data/clues';
import { describe, expect, it } from 'vitest';
import { RECRUIT_FLAG } from '../data/classes';
import { ELIN_HOME, NPCS, pickDialogue, placementVisible } from '../data/npcs';
import { QuestLog } from './QuestLog';

describe('QuestLog', () => {
  it('starts quests once', () => {
    const log = new QuestLog();
    expect(log.status('slime-bounty')).toBe('not-started');
    expect(log.start('slime-bounty')).toBe(true);
    expect(log.start('slime-bounty')).toBe(false);
    expect(log.status('slime-bounty')).toBe('active');
  });

  it('refuses a second contract while one is unfinished', () => {
    const log = new QuestLog();
    expect(log.start('slime-bounty')).toBe(true);
    expect(log.start('missing-herbalist')).toBe(false);
    expect(log.status('missing-herbalist')).toBe('not-started');
  });

  it('allows the next contract once the last one is done', () => {
    const log = new QuestLog();
    log.start('slime-bounty');
    log.notify({ type: 'collect', itemId: 'slime-core', have: 5 });
    log.notify({ type: 'talk', npcId: 'guildmaster' });
    expect(log.status('slime-bounty')).toBe('complete');
    expect(log.start('missing-herbalist')).toBe(true);
  });

  it('does not offer a new contract while one is running', () => {
    const log = new QuestLog();
    log.start('slime-bounty');
    // Mira offers the herbalist quest, but not while the bounty is still open.
    const entry = pickDialogue(NPCS.assistant, log);
    expect(entry.actions ?? []).toEqual([]);
  });

  it('counts what is in the bag, then moves to the next objective', () => {
    const log = new QuestLog();
    log.start('slime-bounty');
    expect(log.notify({ type: 'kill', enemyId: 'slime' })).toEqual([]);
    for (let have = 1; have <= 4; have++) {
      expect(log.notify({ type: 'collect', itemId: 'slime-core', have })).toEqual([
        { questId: 'slime-bounty', kind: 'progress' },
      ]);
    }
    // Saying the same thing twice is not progress, and losing one is not hidden.
    expect(log.notify({ type: 'collect', itemId: 'slime-core', have: 4 })).toEqual([]);
    log.notify({ type: 'collect', itemId: 'slime-core', have: 2 });
    expect(log.progress('slime-bounty')?.count).toBe(2);
    expect(log.notify({ type: 'collect', itemId: 'slime-core', have: 7 })).toEqual([
      { questId: 'slime-bounty', kind: 'step' },
    ]);
    expect(log.isWaitingOn('slime-bounty', 'guildmaster')).toBe(true);
  });

  it('ignores events for other objectives and inactive quests', () => {
    const log = new QuestLog();
    expect(log.notify({ type: 'kill', enemyId: 'slime' })).toEqual([]);
    log.start('missing-herbalist');
    // Wolves don't count until the camp has been found.
    expect(log.notify({ type: 'kill', enemyId: 'wolf' })).toEqual([]);
    expect(log.notify({ type: 'reach', zone: 'herbalist-camp' })).toHaveLength(1);
    expect(log.currentObjective('missing-herbalist')?.type).toBe('kill');
  });

  it('completes when the final objective is done', () => {
    const log = new QuestLog();
    log.start('slime-bounty');
    log.notify({ type: 'collect', itemId: 'slime-core', have: 5 });
    expect(log.notify({ type: 'talk', npcId: 'guildmaster' })).toEqual([
      { questId: 'slime-bounty', kind: 'complete' },
    ]);
    expect(log.status('slime-bounty')).toBe('complete');
    expect(log.activeQuests()).toEqual([]);
  });

  it('round-trips through JSON and drops unknown quests', () => {
    const log = new QuestLog();
    log.start('missing-herbalist');
    log.notify({ type: 'reach', zone: 'herbalist-camp' });
    log.notify({ type: 'kill', enemyId: 'wolf' });
    const restored = QuestLog.fromJSON({
      ...log.toJSON(),
      'deleted-quest': { step: 0, count: 0, complete: false },
    });
    expect(restored.progress('missing-herbalist')).toEqual({ step: 1, count: 1, complete: false });
    expect(restored.activeQuests()).toEqual(['missing-herbalist']);
  });
});

describe('pickDialogue', () => {
  it('follows quest progress', () => {
    const log = new QuestLog();
    const rowan = NPCS.guildmaster;
    expect(pickDialogue(rowan, log).actions).toEqual([
      { type: 'startQuest', quest: 'slime-bounty' },
    ]);
    // Assert which entry is chosen, not its wording: the lines get rewritten often.
    log.start('slime-bounty');
    expect(pickDialogue(rowan, log).when).toEqual({ quest: 'slime-bounty', status: 'active' });
    log.notify({ type: 'collect', itemId: 'slime-core', have: 5 });
    expect(pickDialogue(rowan, log).when).toEqual({
      quest: 'slime-bounty',
      status: 'waiting-on-me',
    });
    log.notify({ type: 'talk', npcId: 'guildmaster' });
    expect(pickDialogue(rowan, log).when).toBeUndefined();
  });

  it('sends Elin home when the news reaches Mira, not when she is found', () => {
    const log = new QuestLog();
    log.start('into-the-hollow');
    log.notify({ type: 'reach', zone: 'hollow-entrance' });
    log.notify({ type: 'kill', enemyId: 'mire-heart' });
    // Finding her is not enough: she must not be home before the news is.
    expect(pickDialogue(NPCS.herbalist, log).actions ?? []).toEqual([]);
    log.notify({ type: 'talk', npcId: 'herbalist' });
    expect(pickDialogue(NPCS.assistant, log).actions).toEqual([
      { type: 'setFlag', flag: ELIN_HOME },
    ]);
  });

  it('does not let Mira hand out her contract before the trial', () => {
    // Taking hers first deadlocks the game: the Woods need the trial started, the trial cannot
    // start while a contract is open, and her quest is only completable through the Woods.
    const fresh = new QuestLog();
    // and she must not fall through to the last entry, which assumes the story is over
    const before = pickDialogue(NPCS.assistant, fresh);
    expect(before.actions ?? []).toEqual([]);
    expect(before.when).toBeDefined();
    fresh.start('slime-bounty');
    const during = pickDialogue(NPCS.assistant, fresh);
    expect(during.actions ?? []).toEqual([]);
    expect(during.when).toBeDefined();
    // once the trial is turned in she offers it
    fresh.notify({ type: 'collect', itemId: 'slime-core', have: 5 });
    fresh.notify({ type: 'talk', npcId: 'guildmaster' });
    expect(pickDialogue(NPCS.assistant, fresh).actions).toEqual([
      { type: 'startQuest', quest: 'missing-herbalist' },
    ]);
  });

  it('places a character in the map the story has reached', () => {
    const none = new Set<string>();
    const rescued = new Set([ELIN_HOME]);
    // the Hollow placement carries hiddenByFlag, the Willowbrook one needsFlag
    expect(placementVisible(none, undefined, ELIN_HOME)).toBe(true);
    expect(placementVisible(none, ELIN_HOME, undefined)).toBe(false);
    expect(placementVisible(rescued, undefined, ELIN_HOME)).toBe(false);
    expect(placementVisible(rescued, ELIN_HOME, undefined)).toBe(true);
    // an ordinary placement with neither property is always there
    expect(placementVisible(none)).toBe(true);
    expect(placementVisible(rescued)).toBe(true);
  });

  it('gives every NPC a fallback entry', () => {
    const log = new QuestLog();
    for (const npc of Object.values(NPCS)) {
      expect(npc.dialogue.at(-1)?.when).toBeUndefined();
      expect(() => pickDialogue(npc, log)).not.toThrow();
    }
  });
});

describe('favours', () => {
  const home = () => {
    const log = new QuestLog();
    log.start('into-the-hollow');
    log.notify({ type: 'reach', zone: 'hollow-entrance' });
    log.notify({ type: 'kill', enemyId: 'mire-heart' });
    log.notify({ type: 'talk', npcId: 'herbalist' });
    log.notify({ type: 'talk', npcId: 'assistant' });
    return log;
  };

  it('runs beside the story without holding it up', () => {
    const log = home();
    expect(pickDialogue(NPCS.herbalist, log).actions).toEqual([
      { type: 'startQuest', quest: 'elins-elixirs' },
    ]);
    expect(log.start('elins-elixirs')).toBe(true);
    // Rowan still offers the next contract, and it can be taken.
    expect(pickDialogue(NPCS.guildmaster, log).actions).toContainEqual({
      type: 'startQuest',
      quest: 'the-ashen-glade',
    });
    expect(log.start('the-ashen-glade')).toBe(true);
    expect(log.activeContracts()).toEqual(['the-ashen-glade']);
  });

  it('opens her shop whether or not the player says yes', () => {
    const log = home();
    const shop = { type: 'openShop', shop: 'elin' };
    expect(pickDialogue(NPCS.herbalist, log).choice?.declineActions).toEqual([shop]);
    log.start('elins-elixirs');
    expect(pickDialogue(NPCS.herbalist, log).actions).toEqual([shop]);
    expect(log.promised('slime-core')).toBe(4);
    log.notify({ type: 'collect', itemId: 'slime-core', have: 4 });
    expect(log.promised('slime-core')).toBe(4);
    log.notify({ type: 'talk', npcId: 'herbalist' });
    expect(log.status('elins-elixirs')).toBe('complete');
    expect(log.promised('slime-core')).toBe(0);
    expect(pickDialogue(NPCS.herbalist, log).actions).toEqual([shop]);
  });
});

describe('finding things', () => {
  it('counts clues in any order, including ones read early', () => {
    const log = new QuestLog();
    log.start('the-red-road');
    const read = new Set<ClueId>(['redwash-stone', 'dead-root']);
    expect(log.notify({ type: 'find', read })).toEqual([]);
    log.notify({ type: 'reach', zone: 'redwash-edge' });
    expect(log.notify({ type: 'find', read })).toEqual([
      { questId: 'the-red-road', kind: 'progress' },
    ]);
    expect(log.progress('the-red-road')?.count).toBe(1);
    read.add('redwash-cloth').add('redwash-contract');
    expect(log.notify({ type: 'find', read })).toEqual([{ questId: 'the-red-road', kind: 'step' }]);
  });
});

describe('signing on', () => {
  const recruit = new Set([RECRUIT_FLAG]);

  it('has Rowan ask first, and only then give out the test', () => {
    const log = new QuestLog();
    const ask = pickDialogue(NPCS.guildmaster, log, recruit);
    expect(ask.actions).toEqual([{ type: 'chooseClass' }]);
    expect(ask.choice?.declined.length).toBeGreaterThan(0);
    expect(pickDialogue(NPCS.guildmaster, log).actions).toEqual([
      { type: 'startQuest', quest: 'slime-bounty' },
    ]);
  });

  it('keeps Tobin from selling to someone with no class', () => {
    const log = new QuestLog();
    expect(pickDialogue(NPCS.merchant, log, recruit).actions).toBeUndefined();
    expect(pickDialogue(NPCS.merchant, log).actions).toEqual([{ type: 'openShop', shop: 'tobin' }]);
  });
});

describe('quest chain', () => {
  it('Mira offers Into the Hollow only after The Missing Herbalist is done', () => {
    const log = new QuestLog();
    const mira = NPCS.assistant;
    // The trial comes first: she has nothing to hand out until the guild has signed you.
    log.notify({ type: 'collect', itemId: 'slime-core', have: 5 });
    log.start('slime-bounty');
    log.notify({ type: 'collect', itemId: 'slime-core', have: 5 });
    log.notify({ type: 'talk', npcId: 'guildmaster' });
    expect(pickDialogue(mira, log).actions).toEqual([
      { type: 'startQuest', quest: 'missing-herbalist' },
    ]);
    log.start('missing-herbalist');
    log.notify({ type: 'reach', zone: 'herbalist-camp' });
    for (let i = 0; i < 3; i++) log.notify({ type: 'kill', enemyId: 'wolf' });
    log.notify({ type: 'talk', npcId: 'assistant' });
    expect(pickDialogue(mira, log).actions).toEqual([
      { type: 'startQuest', quest: 'into-the-hollow' },
    ]);
  });

  it('needs the boss defeated before Elin can be spoken to for the quest', () => {
    const log = new QuestLog();
    log.start('into-the-hollow');
    log.notify({ type: 'reach', zone: 'hollow-entrance' });
    expect(log.notify({ type: 'talk', npcId: 'herbalist' })).toEqual([]);
    log.notify({ type: 'kill', enemyId: 'mire-heart' });
    expect(log.isWaitingOn('into-the-hollow', 'herbalist')).toBe(true);
  });
});
