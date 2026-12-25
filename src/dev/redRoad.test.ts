import { describe, expect, it } from 'vitest';
import { clueFlag, type ClueId } from '../data/clues';
import { followsVoice, HEARD_GREY, RESCUE } from '../data/redRoad';
import { GameState } from '../state/GameState';
import { parseSave } from '../systems/save';
import { findCheckpoint, saveForCheckpoint } from './checkpoints';

const road = 'the-red-road';
const stairs = clueFlag('steps-door');
const evidence: ClueId[] = ['redwash-stone', 'redwash-contract', 'redwash-cloth'];
const report = { type: 'talk', npcId: 'guildmaster' } as const;
function reload(state: GameState) {
  const save = parseSave(JSON.parse(JSON.stringify(state.toSave())));
  expect(save).not.toBeNull();
  return GameState.fromSave(save!);
}

describe.each(['arcanist', 'hunter'] as const)('Redwash rescue as %s', (hero) => {
  const start = (id: string) => GameState.fromSave(saveForCheckpoint(findCheckpoint(id)!, hero));
  it('requires all three finds regardless of order or repeated reads', () => {
    for (const first of evidence) {
      for (const second of evidence.filter((id) => id !== first)) {
        let state = start('red-road');
        state.quests.notify({ type: 'reach', zone: 'redwash-edge' });
        const read = new Set<ClueId>();
        for (const id of [first, second, first, ...evidence]) {
          read.add(id);
          state.flags.add(clueFlag(id));
          state.quests.notify({ type: 'find', read });
          state = reload(state);
          expect(followsVoice(state.quests)).toBe(read.size === 3);
          expect(state.quests.notify(report)).toEqual([]);
        }
      }
    }
  });

  it('clears a premature door flag from an old save without losing the evidence', () => {
    const old = start('redwash-voice');
    old.flags.add(stairs);
    old.quests.notify({ type: 'find', read: new Set(['steps-door']) });
    const state = reload(old);
    expect(state.flags.has(stairs)).toBe(false);
    expect(followsVoice(state.quests)).toBe(true);
    for (const id of evidence) expect(state.flags.has(clueFlag(id))).toBe(true);
    for (const item of ['old-contract', 'grey-thread', 'cup-rubbing'] as const)
      expect(state.inventory.count(item)).toBe(1);
  });

  it('keeps the voice heard on retry, resumes at the bedside and pays once', () => {
    let state = start('redwash-voice');
    state.flags.add(HEARD_GREY);
    state = reload(state);
    expect(state.flags.has(HEARD_GREY)).toBe(true);
    expect(followsVoice(state.quests)).toBe(true);
    state.flags.add(RESCUE).add(stairs);
    state.map = 'home';
    state.spawn = 'bedside';
    state.hp = 1;
    state.quests.notify({ type: 'find', read: new Set(['steps-door']) });
    state = reload(state);
    expect(state).toMatchObject({ map: 'home', spawn: 'bedside', hp: 1 });
    expect(state.flags.has(RESCUE)).toBe(true);
    expect(followsVoice(state.quests)).toBe(false);
    state.flags.delete(RESCUE);
    expect(state.quests.notify(report)).toEqual([{ questId: road, kind: 'complete' }]);
    state = reload(state);
    expect(state.quests.notify(report)).toEqual([]);
    expect(state.quests.status(road)).toBe('complete');
    expect(state.flags.has(RESCUE)).toBe(false);
    expect(reload(start('done')).quests.status(road)).toBe('complete');
  });
});
