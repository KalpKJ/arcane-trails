import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { InputMap } from '../systems/InputMap';
import { MenuList } from '../ui/MenuList';
import { TEXT } from '../ui/text';
import type { SettingsSceneData } from './SettingsScene';
import type { WorldScene } from './WorldScene';
import { windowPanel } from '../ui/panel';

/** Pause menu over the paused world: resume, settings, or save and return to the title. */
export class PauseScene extends Phaser.Scene {
  private controls!: InputMap;
  private menu!: MenuList;

  constructor() {
    super('Pause');
  }

  create(): void {
    this.controls = new InputMap(this);
    this.input.setDefaultCursor('default');

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6).setOrigin(0);
    windowPanel(this, 130, 52, 220, 166);
    this.add.rectangle(240, 110, 94, 1, 0x957548);
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, 'Paused', { ...TEXT.title, color: '#ffdf9c' })
      .setOrigin(0.5);

    this.menu = new MenuList(
      this,
      [
        { label: () => 'Resume', onSelect: () => this.resume() },
        { label: () => 'Settings', onSelect: () => this.openSettings() },
        { label: () => 'Save and quit to title', onSelect: () => this.quitToTitle() },
      ],
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 - 12,
    );

    // Returning from the settings screen.
    const onWake = () => {
      this.controls.reset();
      this.input.setDefaultCursor('default');
    };
    this.events.on(Phaser.Scenes.Events.WAKE, onWake);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.WAKE, onWake);
    });
  }

  override update(): void {
    this.controls.update();
    if (this.controls.justPressed('pause')) {
      this.resume();
      return;
    }
    this.menu.update(this.controls);
  }

  private resume(): void {
    this.scene.stop();
    this.scene.resume('World');
  }

  private openSettings(): void {
    const data: SettingsSceneData = { returnTo: 'Pause' };
    this.scene.sleep();
    this.scene.launch('Settings', data);
  }

  private quitToTitle(): void {
    (this.scene.get('World') as WorldScene).saveGame();
    this.scene.stop('World');
    this.scene.stop('Hud');
    this.scene.start('Title');
  }
}
