import { describe, expect, it } from 'vitest';
import { GLADE_AFTERMATH_FLAG, MAP_REQUIRES, mapVariant } from './maps';
import { GLADE_CALLED, NPCS, pickDialogue, placementVisible } from './npcs';
import { MAP_MUSIC } from './music';
import { parseSave } from '../systems/save';
import { GameState } from '../state/GameState';
import type { QuestLog } from '../systems/QuestLog';
import type { QuestId } from './quests';

describe('Willowbrook Glade', () => {
  it('shares village music until the incident and remembers the aftermath on reload', () => {
    const state = GameState.newGame('hunter');
    state.map = 'ashen-glade';
    state.spawn = 'from-village';
    const resume = () => GameState.fromSave(state.toSave());
    const before = resume();
    expect(mapVariant(before.map, before.flags)).toBe('ashen-glade');
    expect(MAP_MUSIC['ashen-glade']).toBe(MAP_MUSIC.willowbrook);
    state.flags.add(GLADE_AFTERMATH_FLAG);
    const saved = resume();
    expect(saved.map).toBe('ashen-glade');
    const variant = mapVariant(saved.map, saved.flags);
    expect(variant).toBe('glade-aftermath');
    expect(MAP_MUSIC[variant]).toBe('glade');
    expect(mapVariant('willowbrook', saved.flags)).toBe('willowbrook');
  });
});

describe('the Ashen Glade incident', () => {
  /** Plays a quest out through its real objectives, so the test uses the shipped data. */
  const finish = (quests: QuestLog, id: QuestId) => {
    quests.start(id);
    for (let guard = 0; quests.status(id) === 'active' && guard < 50; guard++) {
      const objective = quests.currentObjective(id);
      if (!objective) break;
      if (objective.type === 'reach') quests.notify({ type: 'reach', zone: objective.zone });
      else if (objective.type === 'talk') quests.notify({ type: 'talk', npcId: objective.npcId });
      else if (objective.type === 'find')
        quests.notify({ type: 'find', read: new Set(objective.clues) });
      else if (objective.type === 'collect')
        quests.notify({
          type: 'collect',
          itemId: objective.itemId,
          have: objective.count,
        });
      else {
        for (let i = 0; i < objective.count; i++) {
          quests.notify({ type: 'kill', enemyId: objective.enemyId });
        }
      }
    }
  };

  /** A playthrough standing in the guild hall with the Hollow behind it. */
  const sendTheHero = () => {
    const state = GameState.newGame('arcanist');
    state.dress();
    for (const id of ['slime-bounty', 'missing-herbalist', 'into-the-hollow'] as const) {
      finish(state.quests, id);
    }
    return state;
  };

  it('restores both wolves in defeat order and rejects invalid positions', () => {
    const state = sendTheHero();
    state.fallenWolves = [
      { x: 354, y: 282 },
      { x: 255, y: 202 },
    ];
    const saved = state.toSave();
    expect(GameState.fromSave(parseSave(saved)!).fallenWolves).toEqual(state.fallenWolves);
    expect(
      parseSave({ ...saved, fallenWolves: [...state.fallenWolves, { x: 12, y: 31 }] }),
    ).toBeNull();
    expect(parseSave({ ...saved, fallenWolves: [{ x: 651, y: 30 }] })).toBeNull();
  });

  it('restores legacy saves mid-ambush without counting vanished wolves toward the new pair', () => {
    const state = sendTheHero();
    state.quests.start('the-ashen-glade');
    state.quests.notify({ type: 'reach', zone: 'glade-clearing' });
    state.quests.notify({ type: 'kill', enemyId: 'wolf' });
    const saved = state.toSave();
    delete saved.fallenWolves;
    const loaded = GameState.fromSave(parseSave(saved)!);
    expect(loaded.quests.progress('the-ashen-glade')).toMatchObject({ step: 1, count: 0 });
    loaded.fallenWolves.push({ x: 335, y: 225 });
    loaded.quests.notify({ type: 'kill', enemyId: 'wolf' });
    expect(GameState.fromSave(loaded.toSave()).quests.progress('the-ashen-glade')).toMatchObject({
      step: 1,
      count: 1,
    });
  });

  it('keeps the trail shut until Rowan sends the player up it', () => {
    const state = sendTheHero();
    const gate = MAP_REQUIRES['ashen-glade'];
    expect(gate).toBeDefined();
    expect(state.quests.status(gate!.quest)).toBe('not-started');
    expect(gate!.need).toBe('started');
    state.quests.start('the-ashen-glade');
    expect(state.quests.status(gate!.quest)).toBe('active');
  });

  it('only lets Rowan give the contract once the Hollow is behind the player', () => {
    const fresh = GameState.newGame('arcanist');
    const early = pickDialogue(NPCS.guildmaster, fresh.quests);
    expect(
      early.actions?.some((a) => a.type === 'startQuest' && a.quest === 'the-ashen-glade'),
    ).toBe(false);

    const ready = sendTheHero();
    const entry = pickDialogue(NPCS.guildmaster, ready.quests);
    expect(entry.actions).toEqual([
      { type: 'setFlag', flag: GLADE_CALLED },
      { type: 'startQuest', quest: 'the-ashen-glade' },
    ]);
    // Bram interrupts partway through, which is what puts him in the hall afterwards.
    expect(entry.lines.some((line) => typeof line !== 'string' && line.npc === 'woodsman')).toBe(
      true,
    );
  });

  it('moves Bram off the trail and into the guild hall when he reports it', () => {
    const flags = new Set<string>();
    expect(placementVisible(flags, undefined, GLADE_CALLED)).toBe(true); // on the trail
    expect(placementVisible(flags, GLADE_CALLED, undefined)).toBe(false); // not in the hall
    flags.add(GLADE_CALLED);
    expect(placementVisible(flags, undefined, GLADE_CALLED)).toBe(false);
    expect(placementVisible(flags, GLADE_CALLED, undefined)).toBe(true);
  });

  it('walks the contract from the clearing to the body to Rowan', () => {
    const state = sendTheHero();
    state.quests.start('the-ashen-glade');
    const step = () => state.quests.currentObjective('the-ashen-glade');
    expect(step()).toMatchObject({ type: 'reach', zone: 'glade-clearing' });
    state.quests.notify({ type: 'reach', zone: 'glade-clearing' });
    expect(step()).toMatchObject({ type: 'kill', enemyId: 'wolf', count: 2 });
    for (let i = 0; i < 2; i++) state.quests.notify({ type: 'kill', enemyId: 'wolf' });
    expect(step()).toMatchObject({ type: 'kill', enemyId: 'ashen-howl' });
    state.quests.notify({ type: 'kill', enemyId: 'ashen-howl' });
    expect(step()).toMatchObject({ type: 'talk', npcId: 'guildmaster' });
    state.quests.notify({ type: 'talk', npcId: 'guildmaster' });
    expect(state.quests.status('the-ashen-glade')).toBe('complete');
  });
});
