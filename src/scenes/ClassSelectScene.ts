import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { ARCANIST, CLASSES, HUNTER, type ClassDef } from '../data/classes';
import { characterAnim } from '../entities/animations';
import { TITLE_MUSIC } from '../data/music';
import { GameState } from '../state/GameState';
import { getMusic } from '../systems/music/MusicPlayer';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { saveStorage, type SaveData } from '../systems/save';
import type { SettingsSceneData } from './SettingsScene';
import { OUTLINE, TEXT } from '../ui/text';

const CHOICES: ClassDef[] = [ARCANIST, HUNTER];
const CARD_WIDTH = 176;
const CARD_HEIGHT = 168;
const CARD_GAP = 24;
const CARD_TOP = 62;

interface Card {
  frame: Phaser.GameObjects.Rectangle;
  sprite: Phaser.GameObjects.Sprite;
}

/** Title screen where the player picks their permanent class. */
export class ClassSelectScene extends Phaser.Scene {
  private controls!: InputMap;
  private cards: Card[] = [];
  private selected = 0;
  private save: SaveData | null = null;
  private continueKey: Phaser.Input.Keyboard.Key | undefined;
  private settingsKey: Phaser.Input.Keyboard.Key | undefined;
  private creditsKey: Phaser.Input.Keyboard.Key | undefined;
  private leaving = false;

  constructor() {
    super('ClassSelect');
  }

  create(): void {
    this.controls = new InputMap(this);
    this.cards = [];
    this.selected = 0;
    this.leaving = false;
    this.input.enabled = true;
    this.input.setDefaultCursor('default');
    getMusic(this.game).play(TITLE_MUSIC);

    this.add
      .text(GAME_WIDTH / 2, 18, 'Arcane Trails', { ...TEXT.title, ...OUTLINE, color: '#e8c46a' })
      .setOrigin(0.5, 0);
    this.add
      .text(
        GAME_WIDTH / 2,
        40,
        this.hasSave()
          ? 'Choose a class to start a new game (replaces your save).'
          : 'Choose your path. This choice is permanent.',
        TEXT.small,
      )
      .setOrigin(0.5, 0)
      .setAlpha(0.8);

    const totalWidth = CHOICES.length * CARD_WIDTH + (CHOICES.length - 1) * CARD_GAP;
    const left = (GAME_WIDTH - totalWidth) / 2;
    CHOICES.forEach((classDef, i) => {
      this.cards.push(this.createCard(left + i * (CARD_WIDTH + CARD_GAP), classDef, i));
    });

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 14, 'Arrows or A/D to choose - Enter or click to begin', {
        ...TEXT.small,
        color: '#b8b0c8',
      })
      .setOrigin(0.5, 0);

    this.save = saveStorage.load();
    if (this.save) this.createContinueButton(this.save);
    this.createCornerButton(8, 'Settings (O)', 0, () => this.openSettings());
    this.createCornerButton(GAME_WIDTH - 8, 'Credits (R)', 1, () => this.openCredits());
    this.settingsKey = this.input.keyboard?.addKey('O');
    this.creditsKey = this.input.keyboard?.addKey('R');

    // Coming back from the settings or credits screen.
    const onResume = () => {
      this.controls.reset();
      this.input.setDefaultCursor('default');
    };
    this.events.on(Phaser.Scenes.Events.RESUME, onResume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, onResume);
    });

    this.highlight();
    this.cameras.main.fadeIn(300, 0, 0, 0);
  }

  override update(): void {
    this.controls.update();
    if (this.save && this.continueKey?.isDown) {
      this.continueGame();
      return;
    }
    if (this.settingsKey && Phaser.Input.Keyboard.JustDown(this.settingsKey)) this.openSettings();
    if (this.creditsKey && Phaser.Input.Keyboard.JustDown(this.creditsKey)) this.openCredits();
    if (this.controls.justPressed('left')) this.select(this.selected - 1);
    if (this.controls.justPressed('right')) this.select(this.selected + 1);
    if (this.controls.justPressed('confirm') || this.controls.justPressed('interact')) {
      this.begin();
    }
  }

  private createCard(x: number, classDef: ClassDef, index: number): Card {
    const centre = x + CARD_WIDTH / 2;
    const frame = this.add
      .rectangle(x, CARD_TOP, CARD_WIDTH, CARD_HEIGHT, 0x2a2438, 0.95)
      .setOrigin(0)
      .setStrokeStyle(1, 0x5a5070)
      .setInteractive({ useHandCursor: true });
    frame.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.select(index));
    frame.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.select(index);
      this.begin();
    });

    const sprite = this.add
      .sprite(centre, CARD_TOP + 30, classDef.texture)
      .setScale(1.5)
      .play(characterAnim.idle(classDef.texture, 'down'));

    const colour = `#${classDef.resource.colour.toString(16).padStart(6, '0')}`;
    this.add
      .text(centre, CARD_TOP + 60, classDef.name, { ...TEXT.title, ...OUTLINE })
      .setOrigin(0.5, 0);
    this.add
      .text(centre, CARD_TOP + 82, classDef.tagline, {
        ...TEXT.small,
        align: 'center',
        wordWrap: { width: CARD_WIDTH - 16 },
        color: '#d8d0e8',
      })
      .setOrigin(0.5, 0);

    const lines = [
      `HP ${classDef.maxHp}   ${classDef.resource.name} ${classDef.resource.max}`,
      `Click: ${classDef.basic.name}`,
      `Right-click: ${classDef.ability.name}`,
    ];
    lines.forEach((line, i) => {
      this.add
        .text(centre, CARD_TOP + 116 + i * 12, line, {
          ...TEXT.small,
          color: i === 0 ? colour : '#f2ead3',
        })
        .setOrigin(0.5, 0);
    });

    return { frame, sprite };
  }

  private select(index: number): void {
    const wrapped = Phaser.Math.Wrap(index, 0, CHOICES.length);
    if (wrapped === this.selected) return;
    this.selected = wrapped;
    playSfx(this, SoundKey.UiMove, 0.3);
    this.highlight();
  }

  private highlight(): void {
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      const classDef = CHOICES[i];
      if (!classDef) return;
      card.frame.setStrokeStyle(active ? 2 : 1, active ? 0xe8c46a : 0x5a5070);
      card.frame.setFillStyle(active ? 0x352d48 : 0x2a2438, 0.95);
      card.sprite.play(
        active
          ? characterAnim.walk(classDef.texture, 'down')
          : characterAnim.idle(classDef.texture, 'down'),
        true,
      );
    });
  }

  /** Starts a new game. Any existing save is replaced by the first autosave. */
  private hasSave(): boolean {
    return saveStorage.load() !== null;
  }

  private begin(): void {
    const classDef = CHOICES[this.selected];
    if (!classDef) return;
    this.enterWorld(() => GameState.newGame(classDef.id));
  }

  private continueGame(): void {
    const save = this.save;
    if (!save) return;
    this.enterWorld(() => GameState.fromSave(save));
  }

  private enterWorld(createState: () => GameState): void {
    if (this.leaving) return;
    this.leaving = true;
    this.input.enabled = false;
    playSfx(this, SoundKey.UiConfirm, 0.4);
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      GameState.set(this.game, createState());
      this.scene.start('World');
    });
  }

  private createContinueButton(save: SaveData): void {
    const name = CLASSES[save.classId].name;
    const button = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 32, `Continue: level ${save.level} ${name}  (C)`, {
        ...TEXT.small,
        ...OUTLINE,
        color: '#ffd75e',
        backgroundColor: '#2a2438',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5, 0)
      .setInteractive({ useHandCursor: true });
    button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.continueGame());
    this.continueKey = this.input.keyboard?.addKey('C');
  }

  private createCornerButton(x: number, label: string, originX: number, onClick: () => void): void {
    this.add
      .text(x, 6, label, { ...TEXT.small, color: '#b8b0c8' })
      .setOrigin(originX, 0)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, onClick);
  }

  private openSettings(): void {
    if (this.leaving) return;
    const data: SettingsSceneData = { returnTo: 'ClassSelect' };
    this.scene.pause();
    this.scene.launch('Settings', data);
  }

  private openCredits(): void {
    if (this.leaving) return;
    this.scene.pause();
    this.scene.launch('Credits');
  }
}
