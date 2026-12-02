import { describe, expect, it } from 'vitest';
import { DEFAULT_BINDINGS } from './bindings';
import { defaultSettings, parseSettings, rebind } from './settings';

describe('rebind', () => {
  it('makes the new key primary and keeps secondary keys', () => {
    const next = rebind(DEFAULT_BINDINGS, 'up', 'T');
    expect(next.up).toEqual(['T', 'UP']);
  });

  it('swaps with an action that already used the key', () => {
    // E is Interact; giving it to Attack moves Attack's old key (J) to Interact.
    const next = rebind(DEFAULT_BINDINGS, 'attack', 'E');
    expect(next.attack).toEqual(['E']);
    expect(next.interact).toEqual(['J']);
  });

  it('only removes the key from an action that has other keys', () => {
    // SHIFT is a secondary dodge key; dodge keeps SPACE.
    const next = rebind(DEFAULT_BINDINGS, 'potion', 'SHIFT');
    expect(next.potion).toEqual(['SHIFT']);
    expect(next.dodge).toEqual(['SPACE']);
  });

  it('does not modify the input', () => {
    rebind(DEFAULT_BINDINGS, 'up', 'T');
    expect(DEFAULT_BINDINGS.up).toEqual(['W', 'UP']);
  });
});

describe('parseSettings', () => {
  it('falls back to defaults for junk', () => {
    expect(parseSettings(null)).toEqual(defaultSettings());
    expect(parseSettings('x')).toEqual(defaultSettings());
  });

  it('clamps volumes and keeps valid fields', () => {
    const parsed = parseSettings({ musicVolume: 3, sfxVolume: -1, muted: true });
    expect(parsed.musicVolume).toBe(1);
    expect(parsed.sfxVolume).toBe(0);
    expect(parsed.muted).toBe(true);
  });

  it('ignores invalid bindings but keeps valid ones', () => {
    const parsed = parseSettings({
      bindings: { attack: ['F'], dodge: ['not a key!'], pause: ['X'] },
    });
    expect(parsed.bindings.attack).toEqual(['F']);
    expect(parsed.bindings.dodge).toEqual(DEFAULT_BINDINGS.dodge);
    // Pause is not remappable.
    expect(parsed.bindings.pause).toEqual(DEFAULT_BINDINGS.pause);
  });
});
