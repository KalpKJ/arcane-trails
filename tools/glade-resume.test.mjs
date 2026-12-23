import { expect, it, vi } from 'vitest';
import { findCheckpoint, saveForCheckpoint } from '../src/dev/checkpoints';
import { GladeIncident } from '../src/scenes/world/gladeIncident';
import { GameState } from '../src/state/GameState';
import { parseSave } from '../src/systems/save';

// Only the start of the encounter is under test. No renderer or animation clock is needed.
vi.mock('phaser', () => ({ default: {} }));
vi.mock('../src/entities/animations', () => ({ characterAnim: {} }));

function resumeAmbush(count) {
  const save = saveForCheckpoint(findCheckpoint('wolves-in-ash'), 'hunter');
  save.quests['the-ashen-glade'].count = count;
  save.fallenWolves = [{ x: 256, y: 256 }].slice(0, count);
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
  };
  const scene = {
    add: { image: () => image },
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

// Known release blocker on 60bb5bc. Remove .fails when the resume guard is fixed.
// Keep the assertion about the number of live wolves in the ordinary test above.
it.fails('waits for the remaining wolf after loading a 1/2 save', () => {
  expect(resumeAmbush(1).raises).toBe(0);
});
