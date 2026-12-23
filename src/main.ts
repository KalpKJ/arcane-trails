import '@fontsource/alegreya/latin-700.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/700.css';
import Phaser from 'phaser';
import { GameEvent } from './events';
import { DEBUG, GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from './config';
import { bindAudioSettings } from './systems/audio';
import { settings } from './systems/settings';
import { BramRunScene } from './scenes/BramRunScene';
import { BootScene } from './scenes/BootScene';
import { ClassSelectScene } from './scenes/ClassSelectScene';
import { CutsceneScene } from './scenes/CutsceneScene';
import { CreditsScene } from './scenes/CreditsScene';
import { DialogueScene } from './scenes/DialogueScene';
import { InventoryScene } from './scenes/InventoryScene';
import { PauseScene } from './scenes/PauseScene';
import { SettingsScene } from './scenes/SettingsScene';
import { TitleScene } from './scenes/TitleScene';
import { ShopScene } from './scenes/ShopScene';
import { HudScene } from './scenes/HudScene';
import { WorldScene } from './scenes/WorldScene';

// Settings must load before any scene creates input bindings.
settings.load();

const root = document.getElementById('game')!;
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: root,
  width: GAME_WIDTH * RENDER_SCALE,
  height: GAME_HEIGHT * RENDER_SCALE,
  backgroundColor: '#14121b',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: { debug: DEBUG },
  },
  scene: [
    BootScene,
    TitleScene,
    CutsceneScene,
    ClassSelectScene,
    WorldScene,
    HudScene,
    BramRunScene,
    InventoryScene,
    DialogueScene,
    ShopScene,
    PauseScene,
    SettingsScene,
    CreditsScene,
  ],
});

// Cover the canvas and its letterbox margins. Capture before Phaser so a
// secondary click cannot activate a menu item or advance dialogue either.
function onMouseDown(event: MouseEvent) {
  if (event.button !== 2) return;
  event.preventDefault();
  // Firefox can open its native menu on Shift+right-click without sending
  // contextmenu, blur or the subsequent key releases.
  if (event.shiftKey) game.events.emit(GameEvent.InputInterrupted);
}
function onContextMenu(event: MouseEvent) {
  event.preventDefault();
  if (!event.cancelable) game.events.emit(GameEvent.InputInterrupted);
}
root.addEventListener('mousedown', onMouseDown, true);
root.addEventListener('contextmenu', onContextMenu);
game.events.once(Phaser.Core.Events.DESTROY, () => {
  root.removeEventListener('mousedown', onMouseDown, true);
  root.removeEventListener('contextmenu', onContextMenu);
});

/**
 * Every scene is authored in design units, so each camera zooms by RENDER_SCALE and is centred
 * on the design viewport. A scene that moves its own camera (the world follows the player)
 * keeps doing so - only the zoom matters there.
 */
game.events.once(Phaser.Core.Events.READY, () => {
  // Scene instances only exist once the game has booted. START covers anything drawn during
  // preload (the loading screen); CREATE re-applies it for scenes that rebuild their camera.
  for (const scene of game.scene.scenes) {
    const applyRenderScale = (): void => {
      scene.cameras.main?.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    };
    scene.events.on(Phaser.Scenes.Events.START, applyRenderScale);
    scene.events.on(Phaser.Scenes.Events.CREATE, applyRenderScale);
  }
});

bindAudioSettings(game);

// Development only. Vite strips this branch, and everything it pulls in, from a build.
if (import.meta.env.DEV) {
  // Handy for poking at the game from the browser console.
  (window as unknown as { game: Phaser.Game }).game = game;
  void import('./dev/devMenu').then(({ installDevMenu }) => installDevMenu(game));
}
