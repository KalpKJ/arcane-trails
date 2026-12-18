import { describe, expect, it } from 'vitest';
import { ABILITY_FLAG } from '../data/classes';
import { bossFlag } from '../data/enemies';
import { GLADE_AFTERMATH_FLAG, mapVariant } from '../data/maps';
import { QUESTS } from '../data/quests';
import { LIGHT_ORB, spellFlag } from '../data/spells';
import { GameState } from '../state/GameState';
import { parseSave } from '../systems/save';
import { CHECKPOINTS, findCheckpoint, saveForCheckpoint } from './checkpoints';

describe('developer checkpoints', () => {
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
