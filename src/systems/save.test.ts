import { describe, expect, it } from 'vitest';
import { INTERIORS } from '../data/maps';
import { GameState } from '../state/GameState';
import { parseSave } from './save';

function playedState(): GameState {
  const state = GameState.newGame('hunter');
  state.dress();
  state.progression.addXp(15);
  state.inventory.addGold(42);
  state.inventory.add('longbow');
  state.inventory.equip('longbow');
  state.quests.start('missing-herbalist');
  state.quests.notify({ type: 'reach', zone: 'herbalist-camp' });
  state.openedChests.add('whispering-woods/chest-16-14');
  state.flags.add('spell:light-orb');
  state.map = 'whispering-woods';
  state.spawn = 'from-village';
  state.hp = 20;
  state.satchel = { map: 'whispering-woods', x: 100, y: 200, amount: 7 };
  state.mana = 11;
  return state;
}

describe('save round trip', () => {
  it('starts a new character beside the bed at home', () => {
    expect(GameState.newGame('hunter')).toMatchObject({ map: 'home', spawn: 'bedside' });
  });

  it.each(['hunter', 'arcanist'] as const)('keeps the %s outfit state across reloads', (id) => {
    const state = GameState.newGame(id);
    const resume = () => GameState.fromSave(parseSave(JSON.parse(JSON.stringify(state.toSave())))!);
    expect(resume().needsOutfit).toBe(true);
    state.dress();
    expect(resume().needsOutfit).toBe(false);
  });
  it.each(INTERIORS)('resumes inside %s after entering from the village', (map) => {
    const state = playedState();
    state.map = map;
    state.spawn = 'start';
    const parsed = parseSave(JSON.parse(JSON.stringify(state.toSave())));
    expect(GameState.fromSave(parsed!)).toMatchObject({ map, spawn: 'start' });
  });

  it('restores everything that was saved', () => {
    const original = playedState();
    const json = JSON.parse(JSON.stringify(original.toSave())) as unknown;
    const parsed = parseSave(json);
    expect(parsed).not.toBeNull();

    const restored = GameState.fromSave(parsed!);
    expect(restored.classDef.id).toBe('hunter');
    expect(restored.progression.level).toBe(original.progression.level);
    expect(restored.progression.xp).toBe(original.progression.xp);
    expect(restored.inventory.toJSON()).toEqual(original.inventory.toJSON());
    expect(restored.quests.toJSON()).toEqual(original.quests.toJSON());
    expect([...restored.openedChests]).toEqual([...original.openedChests]);
    expect(restored.map).toBe('whispering-woods');
    expect(restored.spawn).toBe('from-village');
    expect(restored.hp).toBe(20);
    expect([...restored.flags]).toEqual(['spell:light-orb']);
    expect(restored.satchel).toEqual({ map: 'whispering-woods', x: 100, y: 200, amount: 7 });
    expect(restored.inventory.potions).toBe(original.inventory.potions);
  });
});

describe('parseSave', () => {
  const valid = () => JSON.parse(JSON.stringify(playedState().toSave())) as Record<string, unknown>;

  it.each(['copper-ring', 'ember-ring', 'swift-charm', 'barbed-arrowheads', null])(
    'upgrades a three-slot save with %s',
    (accessory) => {
      const old = {
        ...valid(),
        version: 2,
        equipped: { weapon: 'longbow', armour: 'leather-armour', accessory },
      };
      const migrated = parseSave(old)!;
      expect(migrated.version).toBe(3);
      const state = GameState.fromSave(migrated);
      expect(state.inventory.equippedIn('ring')?.id ?? null).toBe(
        accessory?.endsWith('ring') ? accessory : null,
      );
      expect(state.inventory.equippedIn('necklace')?.id ?? null).toBe(
        accessory?.endsWith('ring') ? null : accessory,
      );
      expect(state.inventory.equippedIn('boots')?.id).toBe('walking-boots');
      expect(state.inventory.equippedIn('armour')?.id).toBe('leather-armour');
      expect(state.inventory.items).toEqual(playedState().inventory.items);
      expect(state.toSave().equipped).toEqual(migrated.equipped);
    },
  );
  it('rejects junk and other versions', () => {
    expect(parseSave(null)).toBeNull();
    expect(parseSave('save')).toBeNull();
    expect(parseSave({ ...valid(), version: 99 })).toBeNull();
  });

  it('rejects missing or mistyped fields', () => {
    expect(parseSave({ ...valid(), classId: 'wizard' })).toBeNull();
    expect(parseSave({ ...valid(), gold: '100' })).toBeNull();
    expect(parseSave({ ...valid(), map: 'atlantis' })).toBeNull();
    expect(parseSave({ ...valid(), bag: [1, 2] })).toBeNull();
    expect(
      parseSave({ ...valid(), satchel: { map: 'nowhere', x: 0, y: 0, amount: 5 } }),
    ).toBeNull();
  });

  it('keeps existing bedside saves dressed', () => {
    const save = { ...valid(), map: 'home', spawn: 'bedside', flags: [] };
    expect(GameState.fromSave(parseSave(save)!).needsOutfit).toBe(false);
  });

  it('loads saves from before story flags existed', () => {
    const old = valid();
    delete old.flags;
    const restored = GameState.fromSave(parseSave(old)!);
    expect(restored.flags.size).toBe(0);
  });

  it('keeps unknown items out of the restored inventory', () => {
    const save = parseSave({ ...valid(), bag: ['longbow', 'removed-item'] });
    const restored = GameState.fromSave(save!);
    expect(restored.inventory.items).toEqual(['longbow']);
  });

  it("moves an equipped weapon the class can't use back into the bag", () => {
    const data = valid();
    const save = parseSave({
      ...data,
      equipped: { ...(data.equipped as object), weapon: 'oak-staff' },
    });
    const restored = GameState.fromSave(save!);
    expect(restored.inventory.equippedIn('weapon')).toBeNull();
    expect(restored.inventory.items).toContain('oak-staff');
  });

  it('remembers what has been bought off Elin and rejects nonsense', () => {
    const state = GameState.newGame('hunter');
    state.shelf = { moonleaf: 2 };
    const saved = state.toSave();
    expect(GameState.fromSave(parseSave(saved)!).shelf).toEqual({ moonleaf: 2 });
    expect(parseSave({ ...saved, shelf: { moonleaf: 'two' } })).toBeNull();
    delete saved.shelf;
    expect(GameState.fromSave(parseSave(saved)!).shelf).toEqual({});
  });
});
