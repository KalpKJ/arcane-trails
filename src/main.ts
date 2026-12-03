import '@fontsource/rubik/400.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/700.css';
import Phaser from 'phaser';
import { DEBUG, GAME_HEIGHT, GAME_WIDTH } from './config';
import { bindAudioSettings } from './systems/audio';
import { settings } from './systems/settings';
import { BootScene } from './scenes/BootScene';
import { ClassSelectScene } from './scenes/ClassSelectScene';
import { CreditsScene } from './scenes/CreditsScene';
import { DialogueScene } from './scenes/DialogueScene';
import { InventoryScene } from './scenes/InventoryScene';
import { PauseScene } from './scenes/PauseScene';
import { SettingsScene } from './scenes/SettingsScene';
import { ShopScene } from './scenes/ShopScene';
import { HudScene } from './scenes/HudScene';
import { WorldScene } from './scenes/WorldScene';

// Settings must load before any scene creates input bindings.
settings.load();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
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
    ClassSelectScene,
    WorldScene,
    HudScene,
    InventoryScene,
    DialogueScene,
    ShopScene,
    PauseScene,
    SettingsScene,
    CreditsScene,
  ],
});

bindAudioSettings(game);

// Handy for poking at the game from the browser console during development.
if (import.meta.env.DEV) {
  (window as unknown as { game: Phaser.Game }).game = game;
}
