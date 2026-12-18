import Phaser from 'phaser';
import type { ClassId } from '../data/classes';
import { GameState } from '../state/GameState';
import { saveStorage, useDevSave } from '../systems/save';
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
    if (event.repeat || game.scene.isActive('Boot')) return;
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
    (scenes.getScene(DEV_SCENE_KEY) as DevScene).close();
    return;
  }
  // Pause the title or dialogue too, so a menu selection can't also act on the screen below.
  const returnTo = scenes.getScenes(true).map((scene) => scene.scene.key);
  for (const key of returnTo) scenes.pause(key);
  scenes.start(DEV_SCENE_KEY, { returnTo } satisfies DevSceneData);
}

function begin(game: Phaser.Game, checkpoint: Checkpoint): void {
  const classId: ClassId =
    new URLSearchParams(window.location.search).get('class') === 'hunter' ? 'hunter' : 'arcanist';
  const state = GameState.fromSave(saveForCheckpoint(checkpoint, classId));
  GameState.set(game, state);
  useDevSave();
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
