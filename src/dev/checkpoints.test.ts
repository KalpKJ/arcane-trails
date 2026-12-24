import { describe, expect, it, vi } from 'vitest';
import { ABILITY_FLAG } from '../data/classes';
import { bossFlag } from '../data/enemies';
import { clueFlag } from '../data/clues';
import { GLADE_AFTERMATH_FLAG, mapVariant } from '../data/maps';
import { QUESTS } from '../data/quests';
import { LIGHT_ORB, spellFlag } from '../data/spells';
import { GameState } from '../state/GameState';
import { parseSave, saveStorage, useDevSave } from '../systems/save';
import { CHECKPOINTS, findCheckpoint, saveForCheckpoint } from './checkpoints';

describe('developer checkpoints', () => {
  it('moves a Red Road from before the lamps went onto the step it amounts to', () => {
    const save = saveForCheckpoint(findCheckpoint('red-road')!, 'arcanist');
    const stepAfter = (step: number, flags: string[] = []) =>
      GameState.fromSave({
        ...save,
        flags: [...(save.flags ?? []), ...flags],
        quests: { ...save.quests, 'the-red-road': { step, count: 0, complete: false } },
      }).quests.progress('the-red-road');
    expect(stepAfter(1)).toMatchObject({ step: 1, complete: false });
    for (const old of [2, 3, 4]) expect(stepAfter(old)).toMatchObject({ step: 2, complete: false });
    expect(stepAfter(5, [clueFlag('steps-door')])).toMatchObject({ step: 3, complete: false });
  });

  it('every checkpoint builds a save the game will actually load', () => {
    for (const checkpoint of CHECKPOINTS) {
      for (const classId of ['arcanist', 'hunter'] as const) {
        const save = saveForCheckpoint(checkpoint, classId);
        // Through JSON, because that is how a save reaches the game on the next reload.
        expect(parseSave(JSON.parse(JSON.stringify(save))), checkpoint.id).not.toBeNull();
        const state = GameState.fromSave(save);
        expect(state.map, checkpoint.id).toBe(checkpoint.map);
        expect(state.classDef.id, checkpoint.id).toBe(classId);
      }
    }
  });

  it('gives ids that are unique and in story order', () => {
    const ids = CHECKPOINTS.map((checkpoint) => checkpoint.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(findCheckpoint(id)).toBeDefined();
  });

  it('works out the ability, boss flags and rewards from the quests themselves', () => {
    const before = GameState.fromSave(saveForCheckpoint(findCheckpoint('trial')!, 'arcanist'));
    expect(before.flags.has(ABILITY_FLAG)).toBe(false);

    const after = GameState.fromSave(saveForCheckpoint(findCheckpoint('herbalist')!, 'arcanist'));
    expect(after.flags.has(ABILITY_FLAG)).toBe(true);
    expect(after.inventory.gold).toBeGreaterThanOrEqual(QUESTS['slime-bounty'].rewards.gold);

    // The Mire Heart checkpoint is standing in front of a boss that is still alive.
    const atBoss = GameState.fromSave(saveForCheckpoint(findCheckpoint('mire-heart')!, 'hunter'));
    expect(atBoss.flags.has(bossFlag('mire-heart'))).toBe(false);
    expect(atBoss.quests.currentObjective('into-the-hollow')).toMatchObject({
      type: 'kill',
      enemyId: 'mire-heart',
    });

    // And the one after it has the kill behind it, so Elin can be reached.
    const afterBoss = GameState.fromSave(saveForCheckpoint(findCheckpoint('elin')!, 'hunter'));
    expect(afterBoss.flags.has(bossFlag('mire-heart'))).toBe(true);
    expect(afterBoss.inventory.equippedIn('weapon')?.id).toBe('ashwood-bow');
  });

  it('hands over the Light Orb from the Hollow onwards, since no quest grants it', () => {
    const orb = spellFlag(LIGHT_ORB.id);
    const has = (id: string) =>
      GameState.fromSave(saveForCheckpoint(findCheckpoint(id)!, 'arcanist')).flags.has(orb);
    expect(has('wolves')).toBe(false);
    const past = ['hollow', 'mire-heart', 'elin', 'congratulation', 'wolves-in-ash', 'done'];
    for (const id of past) {
      expect(has(id), id).toBe(true);
    }
  });

  it('starts the curse with two fallen wolves and resets them for a replay', () => {
    const load = (id: string) =>
      GameState.fromSave(saveForCheckpoint(findCheckpoint(id)!, 'hunter'));
    const rising = load('rising');
    expect(rising.fallenWolves).toHaveLength(2);
    expect(rising.flags.has('glade:risen')).toBe(false);
    expect(load('ashen-howl').fallenWolves).toEqual(rising.fallenWolves);
    const replay = load('ambush');
    expect(replay.fallenWolves).toHaveLength(0);
    expect(replay.quests.progress('the-ashen-glade')?.step).toBe(0);
    expect(replay.flags.has(bossFlag('ashen-howl'))).toBe(false);
    // Standing in the dead wood is not the same as having fought in it: two corpses here
    // would make the glade count the ambush as over and raise the boss without a fight.
    const waiting = load('wolves-in-ash');
    expect(waiting.fallenWolves).toHaveLength(0);
    expect(waiting.quests.currentObjective('the-ashen-glade')).toMatchObject({
      type: 'kill',
      enemyId: 'wolf',
    });
  });

  it('leaves the normal save intact when writing or clearing a test run', () => {
    const slots = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => slots.get(key) ?? null,
        setItem: (key: string, value: string) => slots.set(key, value),
        removeItem: (key: string) => slots.delete(key),
      },
    });
    try {
      const normal = GameState.newGame('hunter').toSave();
      expect(saveStorage.save(normal)).toBe(true);
      useDevSave();
      const testRun = saveForCheckpoint(findCheckpoint('rising')!, 'arcanist');
      expect(saveStorage.save(testRun)).toBe(true);
      expect(saveStorage.load()).toEqual(testRun);
      saveStorage.clear();
      expect(slots.get('arcane-trails:save')).toEqual(JSON.stringify(normal));
      expect(slots.size).toBe(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('puts the glade checkpoints in the right version of the map', () => {
    const living = GameState.fromSave(saveForCheckpoint(findCheckpoint('ambush')!, 'arcanist'));
    expect(mapVariant('ashen-glade', living.flags)).toBe('ashen-glade');
    expect(living.flags.has(GLADE_AFTERMATH_FLAG)).toBe(false);

    const dead = GameState.fromSave(saveForCheckpoint(findCheckpoint('ashen-howl')!, 'arcanist'));
    expect(mapVariant('ashen-glade', dead.flags)).toBe('glade-aftermath');
    expect(dead.quests.currentObjective('the-ashen-glade')).toMatchObject({
      type: 'kill',
      enemyId: 'ashen-howl',
    });

    const finished = GameState.fromSave(saveForCheckpoint(findCheckpoint('done')!, 'hunter'));
    expect(finished.quests.status('the-ashen-glade')).toBe('complete');
    expect(finished.flags.has(bossFlag('ashen-howl'))).toBe(true);
  });
});
