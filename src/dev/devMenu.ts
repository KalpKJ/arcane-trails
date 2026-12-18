import Phaser from 'phaser';
import type { ClassId } from '../data/classes';
import { GameState } from '../state/GameState';
import { saveStorage } from '../systems/save';
import { CHECKPOINTS, findCheckpoint, saveForCheckpoint, type Checkpoint } from './checkpoints';
import { DEV_SCENE_KEY, DevScene, type DevSceneData } from './DevScene';

/**
 * Wires up the developer menu. Called only from the `import.meta.env.DEV` branch in main.ts,
 * which Vite removes from a production build along with everything this module imports.
 *
 * F9 (or the backtick key) opens it from anywhere. `?dev=<checkpoint>` boots straight into a
 * point in the story, which is the one that saves real time: reload the page and you are back
 * in the boss fight instead of back in the bedroom.
 */
export function installDevMenu(game: Phaser.Game): void {
  game.scene.add(DEV_SCENE_KEY, DevScene, false);

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'F9' && event.code !== 'Backquote') return;
    event.preventDefault();
    toggle(game);
  });

  const requested = new URLSearchParams(window.location.search).get('dev');
  if (requested === null) return;
  if (requested === '') {
    whenPlayable(game, () => toggle(game));
    return;
  }
  const checkpoint = findCheckpoint(requested);
  if (!checkpoint) {
    console.warn(
      `?dev=${requested} is not a checkpoint. Try one of: ` +
        CHECKPOINTS.map((entry) => entry.id).join(', '),
    );
    return;
  }
  whenPlayable(game, () => begin(game, checkpoint));
}

function toggle(game: Phaser.Game): void {
  const scenes = game.scene;
  if (scenes.isActive(DEV_SCENE_KEY)) {
    scenes.stop(DEV_SCENE_KEY);
    if (scenes.isPaused('World')) scenes.resume('World');
    return;
  }
  const inWorld = scenes.isActive('World');
  if (inWorld) scenes.pause('World');
  scenes.start(DEV_SCENE_KEY, { returnTo: inWorld ? 'World' : null } satisfies DevSceneData);
}

function begin(game: Phaser.Game, checkpoint: Checkpoint): void {
  const classId: ClassId =
    new URLSearchParams(window.location.search).get('class') === 'hunter' ? 'hunter' : 'arcanist';
  const state = GameState.fromSave(saveForCheckpoint(checkpoint, classId));
  GameState.set(game, state);
  saveStorage.save(state.toSave());
  game.scene.stop('Title');
  game.scene.stop('World');
  game.scene.start('World', { map: checkpoint.map, spawn: checkpoint.spawn });
}

/** Runs `action` once Boot has handed over to whatever it starts. */
function whenPlayable(game: Phaser.Game, action: () => void): void {
  const check = (): void => {
    if (game.scene.isActive('Title') || game.scene.isActive('World')) {
      action();
      return;
    }
    game.events.once(Phaser.Core.Events.POST_STEP, check);
  };
  game.events.once(Phaser.Core.Events.POST_STEP, check);
}
