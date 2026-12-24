import { expect, it, vi } from 'vitest';
import { findCheckpoint, saveForCheckpoint } from '../src/dev/checkpoints';
import { GladeIncident } from '../src/scenes/world/gladeIncident';
import { GameState } from '../src/state/GameState';
import { parseSave } from '../src/systems/save';

// Only the start of the encounter is under test. No renderer or animation clock is needed.
vi.mock('phaser', () => ({ default: { BlendModes: {} } }));
vi.mock('../src/entities/animations', () => ({ characterAnim: {} }));

function resumeAmbush(count, legacy = false) {
  const save = saveForCheckpoint(findCheckpoint('wolves-in-ash'), 'hunter');
  if (count === 2) save.quests['the-ashen-glade'].step = 2;
  else save.quests['the-ashen-glade'].count = count;
  save.fallenWolves = [
    { x: 256, y: 256 },
    { x: 272, y: 256 },
  ].slice(0, count);
  if (legacy) delete save.fallenWolves;
  const state = GameState.fromSave(parseSave(JSON.parse(JSON.stringify(save))));
  const image = {
    setOrigin() {
      return this;
    },
    setDepth() {
      return this;
    },
    setScale() {
      return this;
    },
    setFlipX() {
      return this;
    },
    setAlpha() {
      return this;
    },
    setTint() {
      return this;
    },
    setBlendMode() {
      return this;
    },
  };
  const scene = {
    add: { image: () => image },
    tweens: { add: vi.fn() },
    time: { delayedCall: (_delay, callback) => callback() },
  };
  const hooks = {
    marker: () => ({ x: 320, y: 256 }),
    spawnEnemy: vi.fn(),
    cinematic: vi.fn(),
    reached: vi.fn(),
    burst: vi.fn(),
  };
  const incident = new GladeIncident(
    scene,
    'glade-aftermath',
    state,
    { disableBody: vi.fn() },
    hooks,
  );
  const raise = vi.spyOn(incident, 'raise').mockImplementation(() => {});
  incident.start();

  incident.update();
  return { wolves: hooks.spawnEnemy.mock.calls.length, raises: raise.mock.calls.length };
}

it('waits for the ambush to finish on a fresh visit', () => {
  expect(resumeAmbush(0)).toEqual({ wolves: 2, raises: 0 });
  expect(resumeAmbush(1).wolves).toBe(1);
});

it('waits for the remaining wolf after loading a 1/2 save', () => {
  expect(resumeAmbush(1).raises).toBe(0);
});

it('resumes the rise without respawning wolves even on legacy saves', () => {
  for (const legacy of [false, true])
    expect(resumeAmbush(2, legacy)).toEqual({ wolves: 0, raises: 1 });
});

it.each([false, true])('recovers a premature rise with boss defeated = %s', (dead) => {
  const save = saveForCheckpoint(findCheckpoint('wolves-in-ash'), 'arcanist');
  save.quests['the-ashen-glade'].count = 1;
  save.fallenWolves = [{ x: 256, y: 256 }];
  save.flags.push('glade:risen');
  if (dead) save.flags.push('boss:ashen-howl');
  const state = GameState.fromSave(parseSave(save));
  const restored = GameState.fromSave(parseSave(state.toSave()));
  if (dead) {
    expect(restored.quests.isWaitingOn('the-ashen-glade', 'guildmaster')).toBe(true);
    expect(restored.flags.has('boss:ashen-howl')).toBe(true);
  } else {
    expect(restored.flags.has('glade:risen')).toBe(false);
    expect(restored.quests.progress('the-ashen-glade')).toMatchObject({ step: 1, count: 1 });
  }
});
