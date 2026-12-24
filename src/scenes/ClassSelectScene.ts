import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { ARCANIST, HUNTER, type ClassDef, type ClassId } from '../data/classes';
import { characterAnim } from '../entities/animations';
import { GameState } from '../state/GameState';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { OUTLINE, TEXT } from '../ui/text';
import { panel } from '../ui/panel';
import type { WorldSceneData } from './WorldScene';

const CHOICES: ClassDef[] = [ARCANIST, HUNTER];
const CARD_WIDTH = 176;
const CARD_HEIGHT = 168;
const CARD_GAP = 24;
const CARD_TOP = 62;

interface Card {
  frame: Phaser.GameObjects.Rectangle;
  sprite: Phaser.GameObjects.Sprite;
}

/**
 * Where the player picks their permanent class, at Rowan's desk. Framed as him asking which
 * weapon sits best in their hands, rather than a menu asking them to pick a build.
 */
export class ClassSelectScene extends Phaser.Scene {
  private controls!: InputMap;
  private cards: Card[] = [];
  private selected = 0;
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

    this.add
      .image(0, 0, 'title-forest')
      .setOrigin(0)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setAlpha(0.22);
    this.add
      .text(GAME_WIDTH / 2, 16, '"Which are you most comfortable with?"', {
        ...TEXT.title,
        ...OUTLINE,
        color: '#e8c46a',
      })
      .setOrigin(0.5, 0);
    this.add
      .text(GAME_WIDTH / 2, 40, '- Guildmaster Rowan', TEXT.small)
      .setOrigin(0.5, 0)
      .setAlpha(0.8);

    const totalWidth = CHOICES.length * CARD_WIDTH + (CHOICES.length - 1) * CARD_GAP;
    const left = (GAME_WIDTH - totalWidth) / 2;
    CHOICES.forEach((classDef, i) => {
      this.cards.push(this.createCard(left + i * (CARD_WIDTH + CARD_GAP), classDef, i));
    });

    this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT - 14,
        'Arrows or A/D to choose - Enter or click to sign on - Esc to think about it',
        { ...TEXT.small, color: '#b8b0c8' },
      )
      .setOrigin(0.5, 0);

    this.highlight();
    this.cameras.main.fadeIn(300, 0, 0, 0);
  }

  override update(): void {
    this.controls.update();
    if (this.leaving) return;
    if (this.controls.justPressed('pause')) {
      this.leave();
      return;
    }
    if (this.controls.justPressed('left')) this.select(this.selected - 1);
    if (this.controls.justPressed('right')) this.select(this.selected + 1);
    if (this.controls.justPressed('confirm') || this.controls.justPressed('interact')) {
      this.begin();
    }
  }

  private createCard(x: number, classDef: ClassDef, index: number): Card {
    const centre = x + CARD_WIDTH / 2;
    panel(this, x - 3, CARD_TOP - 3, CARD_WIDTH + 6, CARD_HEIGHT + 6);
    const frame = this.add
      .rectangle(x, CARD_TOP, CARD_WIDTH, CARD_HEIGHT, 0x1d2939, 0.95)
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
      // Named but not given: it is the reward for the trial contract, not starting kit.
      `Later: ${classDef.ability.name}`,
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
      card.frame.setFillStyle(active ? 0x352d48 : 0x1d2939, 0.95);
      card.sprite.play(
        active
          ? characterAnim.walk(classDef.texture, 'down')
          : characterAnim.idle(classDef.texture, 'down'),
        true,
      );
    });
  }

  /** Signs the recruit on and hands them back to Rowan in their new kit. */
  private begin(): void {
    const classDef = CHOICES[this.selected];
    if (!classDef) return;
    this.leave(classDef.id);
  }

  private leave(classId?: ClassId): void {
    if (this.leaving) return;
    this.leaving = true;
    this.input.enabled = false;
    playSfx(this, SoundKey.UiConfirm, 0.4);
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (classId) GameState.set(this.game, GameState.get(this.game).enlist(classId));
      this.scene.start('World', {
        map: 'guild-hall',
        spawn: 'desk',
        enlisted: classId !== undefined,
      } satisfies WorldSceneData);
    });
  }
}
