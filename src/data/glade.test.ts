import { describe, expect, it } from 'vitest';
import { GLADE_AFTERMATH_FLAG, mapVariant } from './maps';
import { MAP_MUSIC } from './music';
import { GameState } from '../state/GameState';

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
