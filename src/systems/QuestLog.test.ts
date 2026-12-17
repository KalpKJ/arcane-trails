import { describe, expect, it } from 'vitest';
import { ELIN_RESCUED, NPCS, pickDialogue, placementVisible } from '../data/npcs';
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
    for (let i = 0; i < 5; i++) log.notify({ type: 'kill', enemyId: 'slime' });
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

  it('counts kills, then moves to the next objective', () => {
    const log = new QuestLog();
    log.start('slime-bounty');
    for (let i = 0; i < 4; i++) {
      expect(log.notify({ type: 'kill', enemyId: 'slime' })).toEqual([
        { questId: 'slime-bounty', kind: 'progress' },
      ]);
    }
    expect(log.notify({ type: 'kill', enemyId: 'slime' })).toEqual([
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
    for (let i = 0; i < 5; i++) log.notify({ type: 'kill', enemyId: 'slime' });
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
    for (let i = 0; i < 5; i++) log.notify({ type: 'kill', enemyId: 'slime' });
    expect(pickDialogue(rowan, log).when).toEqual({
      quest: 'slime-bounty',
      status: 'waiting-on-me',
    });
    log.notify({ type: 'talk', npcId: 'guildmaster' });
    expect(pickDialogue(rowan, log).when).toBeUndefined();
  });

  it('sets the rescued flag when Elin is found in the Hollow', () => {
    const log = new QuestLog();
    log.start('into-the-hollow');
    log.notify({ type: 'reach', zone: 'hollow-entrance' });
    log.notify({ type: 'kill', enemyId: 'mire-heart' });
    // Her rescue speech is what moves her home: the flag gates both map placements.
    const entry = pickDialogue(NPCS.herbalist, log);
    expect(entry.actions).toEqual([{ type: 'setFlag', flag: ELIN_RESCUED }]);
  });

  it('places a character in the map the story has reached', () => {
    const none = new Set<string>();
    const rescued = new Set([ELIN_RESCUED]);
    // the Hollow placement carries hiddenByFlag, the Willowbrook one needsFlag
    expect(placementVisible(none, undefined, ELIN_RESCUED)).toBe(true);
    expect(placementVisible(none, ELIN_RESCUED, undefined)).toBe(false);
    expect(placementVisible(rescued, undefined, ELIN_RESCUED)).toBe(false);
    expect(placementVisible(rescued, ELIN_RESCUED, undefined)).toBe(true);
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

describe('quest chain', () => {
  it('Mira offers Into the Hollow only after The Missing Herbalist is done', () => {
    const log = new QuestLog();
    const mira = NPCS.assistant;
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
