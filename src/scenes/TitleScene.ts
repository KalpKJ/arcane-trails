import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CLASSES } from '../data/classes';
import { TITLE_MUSIC } from '../data/music';
import { GameState } from '../state/GameState';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { getMusic } from '../systems/music/MusicPlayer';
import { saveStorage, type SaveData } from '../systems/save';
import { OUTLINE, TEXT } from '../ui/text';
import type { SettingsSceneData } from './SettingsScene';

const MENU_TOP = 150;
const MENU_SPACING = 20;
const MOTE_COUNT = 16;

interface MenuItem {
  label: string;
  onSelect: () => void;
}

/**
 * The first screen. Class selection used to stand in for it, which opened the game on a
 * mechanical choice before the player knew anything about where they were.
 */
export class TitleScene extends Phaser.Scene {
  private controls!: InputMap;
  private items: MenuItem[] = [];
  private labels: Phaser.GameObjects.Text[] = [];
  private selected = 0;
  private leaving = false;

  constructor() {
    super('Title');
  }

  create(): void {
    this.controls = new InputMap(this);
    this.items = [];
    this.labels = [];
    this.selected = 0;
    this.leaving = false;
    this.input.enabled = true;
    this.input.setDefaultCursor('default');
    getMusic(this.game).play(TITLE_MUSIC);

    this.createBackdrop();

    this.add
      .text(GAME_WIDTH / 2, 56, 'Arcane Trails', {
        ...TEXT.title,
        ...OUTLINE,
        color: '#e8c46a',
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 78, 'The lights along the trails are going out.', {
        ...TEXT.small,
        ...OUTLINE,
        color: '#b8b0c8',
      })
      .setOrigin(0.5);

    const save = saveStorage.load();
    if (save) this.items.push({ label: continueLabel(save), onSelect: () => this.continue(save) });
    this.items.push({ label: 'New Game', onSelect: () => this.newGame() });
    this.items.push({ label: 'Settings', onSelect: () => this.openSettings() });
    this.items.push({ label: 'Credits', onSelect: () => this.openCredits() });
    this.items.forEach((item, i) => this.labels.push(this.createLabel(item, i)));

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 14, 'W/S or arrows to choose - Enter to confirm', {
        ...TEXT.small,
        color: '#8a7fa8',
      })
      .setOrigin(0.5, 0);

    // Coming back from settings or credits, which pause this scene rather than stopping it.
    const onResume = (): void => {
      this.controls.reset();
      this.input.setDefaultCursor('default');
    };
    this.events.on(Phaser.Scenes.Events.RESUME, onResume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, onResume);
    });

    this.highlight();
    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  override update(): void {
    this.controls.update();
    if (this.leaving) return;
    if (this.controls.justPressed('up')) this.select(this.selected - 1);
    if (this.controls.justPressed('down')) this.select(this.selected + 1);
    if (this.controls.justPressed('confirm') || this.controls.justPressed('interact')) {
      this.items[this.selected]?.onSelect();
    }
  }

  /** Lumen motes drifting up out of the dark, so the menu sits in the world's weather. */
  private createBackdrop(): void {
    this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0d0b14)
      .setOrigin(0)
      .setInteractive()
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.select(this.selected));

    for (let i = 0; i < MOTE_COUNT; i++) {
      const mote = this.add
        .rectangle(Phaser.Math.Between(0, GAME_WIDTH), 0, 1, 1, 0xffe6b0)
        .setAlpha(0);
      const drift = (delay: number): void => {
        mote.setPosition(Phaser.Math.Between(0, GAME_WIDTH), GAME_HEIGHT + 2);
        this.tweens.add({
          targets: mote,
          y: Phaser.Math.Between(-2, GAME_HEIGHT / 3),
          alpha: { from: 0, to: Phaser.Math.FloatBetween(0.25, 0.7) },
          duration: Phaser.Math.Between(6000, 13000),
          delay,
          ease: 'Sine.easeOut',
          onComplete: () => drift(0),
        });
      };
      drift(Phaser.Math.Between(0, 6000));
    }
  }

  private createLabel(item: MenuItem, index: number): Phaser.GameObjects.Text {
    const label = this.add
      .text(GAME_WIDTH / 2, MENU_TOP + index * MENU_SPACING, item.label, {
        ...TEXT.small,
        ...OUTLINE,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    label.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.select(index));
    label.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.select(index);
      item.onSelect();
    });
    return label;
  }

  private select(index: number): void {
    const wrapped = Phaser.Math.Wrap(index, 0, this.items.length);
    if (wrapped === this.selected) return;
    this.selected = wrapped;
    playSfx(this, SoundKey.UiMove, 0.3);
    this.highlight();
  }

  private highlight(): void {
    this.labels.forEach((label, i) => {
      const active = i === this.selected;
      label.setColor(active ? '#ffd75e' : '#d8d0e8').setScale(active ? 1 : 0.95);
    });
  }

  private newGame(): void {
    this.leave(() => this.scene.start('ClassSelect'));
  }

  private continue(save: SaveData): void {
    this.leave(() => {
      GameState.set(this.game, GameState.fromSave(save));
      this.scene.start('World');
    });
  }

  private leave(go: () => void): void {
    if (this.leaving) return;
    this.leaving = true;
    this.input.enabled = false;
    playSfx(this, SoundKey.UiConfirm, 0.4);
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, go);
  }

  private openSettings(): void {
    if (this.leaving) return;
    const data: SettingsSceneData = { returnTo: 'Title' };
    this.scene.pause();
    this.scene.launch('Settings', data);
  }

  private openCredits(): void {
    if (this.leaving) return;
    this.scene.pause();
    this.scene.launch('Credits');
  }
}

function continueLabel(save: SaveData): string {
  return `Continue - level ${save.level} ${CLASSES[save.classId].name}`;
}
