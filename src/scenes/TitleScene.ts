import Phaser from 'phaser';
import { loadOpening } from './prologue/art';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CLASSES, RECRUIT_FLAG } from '../data/classes';
import { TITLE_MUSIC } from '../data/music';
import { UI } from '../data/visuals';
import { GameState } from '../state/GameState';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { getMusic } from '../systems/music/MusicPlayer';
import { saveStorage, type SaveData } from '../systems/save';
import { diamond } from '../ui/glyphs';
import { OUTLINE, TEXT } from '../ui/text';
import type { SettingsSceneData } from './SettingsScene';

const MENU_X = 86;
const MENU_TOP = 139;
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
    loadOpening(this);
    this.load.start();
    this.input.setDefaultCursor('default');
    getMusic(this.game).play(TITLE_MUSIC);

    this.createBackdrop();

    for (const [word, y, size] of [
      ['Arcane', 60, 39],
      ['Trails', 89, 32],
    ] as const) {
      this.add
        .text(MENU_X, y, word, {
          ...TEXT.title,
          ...OUTLINE,
          fontSize: size + 'px',
          color: '#ffe6b0',
        })
        .setOrigin(0.5);
    }
    const rule = this.add.graphics();
    rule
      .fillStyle(UI.trim)
      .fillRect(MENU_X - 57, 116, 48, 1)
      .fillRect(MENU_X + 10, 116, 48, 1);
    diamond(rule, MENU_X, 116, 3, UI.gold);

    const save = saveStorage.load();
    if (save) this.items.push({ label: continueLabel(save), onSelect: () => this.continue(save) });
    this.items.push({ label: 'New Game', onSelect: () => this.newGame() });
    this.items.push({ label: 'Settings', onSelect: () => this.openSettings() });
    this.items.push({ label: 'Credits', onSelect: () => this.openCredits() });
    this.items.forEach((item, i) => this.labels.push(this.createLabel(item, i)));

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
    this.add.image(0, 0, 'title-forest').setOrigin(0).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);

    // Offset each firefly's pulse and flight so they never blink in unison.
    for (let i = 0; i < MOTE_COUNT; i++) {
      const x = Phaser.Math.Between(165, GAME_WIDTH);
      const y = Phaser.Math.Between(95, 262);
      const light = this.add.container(x, y, [
        this.add.rectangle(0, 0, 5, 3, 0xffbf4f, 0.16),
        this.add.rectangle(0, 0, 3, 5, 0xffbf4f, 0.16),
        this.add.rectangle(0, 0, 1, 1, 0xfff8c7),
      ]);
      this.tweens.add({
        targets: light,
        x: x + Phaser.Math.Between(-18, 18),
        y: y - 25,
        duration: Phaser.Math.Between(3200, 6900),
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
      this.tweens.add({
        targets: light,
        alpha: { from: 0.1, to: 1 },
        duration: Phaser.Math.Between(800, 2400),
        yoyo: true,
        repeat: -1,
      });
    }

    for (let i = 0; i < 7; i++) {
      const leaf = this.add.rectangle(
        Phaser.Math.Between(215, 470),
        -5,
        1,
        1,
        i % 2 ? 0x8ba752 : 0xc19a49,
      );
      // It tumbles by changing shape: flat, tilted, edge on, tilted.
      const poses = [
        [3, 1],
        [2, 2],
        [1, 2],
        [2, 2],
      ] as const;
      this.tweens.add({
        targets: leaf,
        y: GAME_HEIGHT + 5,
        onUpdate: () => leaf.setScale(...poses[Math.floor(leaf.y / 7 + 9) % 4]!),
        duration: 11500 + i * 460,
        delay: i * 1750,
        repeat: -1,
      });
      this.tweens.add({
        targets: leaf,
        x: leaf.x - 35,
        duration: 1700 + i * 125,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    }
  }

  private createLabel(item: MenuItem, index: number): Phaser.GameObjects.Text {
    const label = this.add
      .text(MENU_X, MENU_TOP + index * MENU_SPACING, item.label, {
        ...TEXT.title,
        fontSize: '11px',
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
      label
        .setText(active ? '◆  ' + this.items[i]?.label + '  ◆' : (this.items[i]?.label ?? ''))
        .setColor(active ? '#ffd75e' : '#e4ebe2');
    });
  }

  private newGame(): void {
    // The prologue plays once, before the player wakes up.
    const start = () => this.leave(() => this.scene.start('Cutscene'));
    if (!this.load.isLoading()) return start();
    // On a slow connection the opening may still be on its way.
    this.labels[this.selected].setText('Loading...');
    this.load.once(Phaser.Loader.Events.COMPLETE, start);
  }

  private continue(save: SaveData): void {
    this.leave(() => {
      GameState.set(this.game, GameState.fromSave(save));
      this.scene.start('World', { wakeUp: false });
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
  if (save.flags?.includes(RECRUIT_FLAG)) return 'Continue - new recruit';
  return `Continue - level ${save.level} ${CLASSES[save.classId].name}`;
}
