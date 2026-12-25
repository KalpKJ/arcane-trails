import { UI, css, GRID } from '../data/visuals';
import { panel } from '../ui/panel';
import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { NPCS, type DialogueChoice, type DialogueLine } from '../data/npcs';
import { settings } from '../systems/settings';
import { playSfx } from '../systems/audio';
import { InputMap, type Action } from '../systems/InputMap';
import { TEXT } from '../ui/text';
import { keyFor } from '../ui/keys';

export interface DialogueSceneData {
  voice?: SoundKey;
  speaker: string;
  /** Character sheet shown as a portrait. */
  portrait: string;
  lines: DialogueLine[];
  /** Asked once the last line is out. */
  choice?: DialogueChoice;
  /** Called after the box closes and the world has resumed. False if a choice was declined. */
  onClose: (accepted: boolean) => void;
}

/** One line with the name and face that go with it, after the speakers are resolved. */
interface Spoken {
  speaker: string;
  portrait: string;
  text: string;
}

const BOX_HEIGHT = 74;
const BOX_MARGIN = UI.margin;
/** The bust plate on the left, and how much of the 48px frame counts as head and chest. */
const BUST_PLATE = 56;
const BUST_ROWS = 27;
const BUST_SCALE = 2;
const BUST_WIDTH = BUST_PLATE / BUST_SCALE;
const BUST_X = (GRID.person - BUST_WIDTH) / 2;
const CHARS_PER_SECOND = 45;

/** A dialogue box along the bottom of the screen. Text types out; E, Enter or a click advances. */
export class DialogueScene extends Phaser.Scene {
  private data_!: DialogueSceneData;
  private spoken: Spoken[] = [];
  private controls!: InputMap;
  private body_!: Phaser.GameObjects.Text;
  private more!: Phaser.GameObjects.Text;
  private speakerName!: Phaser.GameObjects.Text;
  private portrait!: Phaser.GameObjects.Image;
  private lineIndex = 0;
  private shownChars = 0;
  private lineStartedAt = 0;
  /** The question still to be answered, and the two answers while they are on screen. */
  private choice: DialogueChoice | null = null;
  private answers: Phaser.GameObjects.Text[] = [];
  private accepting = true;
  private accepted = true;

  constructor() {
    super('Dialogue');
  }

  create(data: DialogueSceneData): void {
    this.data_ = data;
    // A line that names an NPC is said by them, so one conversation can change hands.
    this.spoken = this.cast(data.lines);
    if (data.voice) {
      const voice = this.sound.add(data.voice);
      voice.play({ volume: settings.get().sfxVolume });
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => voice.destroy());
    }
    this.choice = data.choice ?? null;
    this.answers = [];
    this.accepting = true;
    this.accepted = true;
    this.controls = new InputMap(this);
    this.lineIndex = 0;
    this.input.setDefaultCursor('default');

    const top = GAME_HEIGHT - BOX_HEIGHT - BOX_MARGIN;
    const left = BOX_MARGIN;
    const width = GAME_WIDTH - BOX_MARGIN * 2;
    const bustX = left + 8 + BUST_PLATE / 2;
    const textLeft = left + 16 + BUST_PLATE;

    panel(this, left, top, width, BOX_HEIGHT, 1);

    // The speaker's head and chest only. A whole body standing in a circle reads as a
    // figurine; cropping to the top half reads as someone leaning into the conversation.
    this.add
      .rectangle(bustX, top + 8 + BUST_PLATE / 2, BUST_PLATE, BUST_PLATE, UI.inset)
      .setStrokeStyle(1, UI.line);
    this.portrait = this.add
      .image(bustX, top + 9, data.portrait, 0)
      .setOrigin(0.5, 0)
      .setScale(BUST_SCALE);
    this.portrait.setCrop(BUST_X, 0, BUST_WIDTH, BUST_ROWS);

    // The name sits on a tab above the box, the way a name plate does.
    this.speakerName = this.add
      .text(textLeft, top - 9, data.speaker, {
        ...TEXT.small,
        fontSize: UI.body + 'px',
        fontStyle: 'bold',
        color: css(UI.ink),
        backgroundColor: css(UI.gold),
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0, 0);
    this.body_ = this.add.text(textLeft, top + 12, '', {
      ...TEXT.small,
      fontSize: UI.body + 'px',
      color: css(UI.paper),
      lineSpacing: 3,
      wordWrap: { width: width - (textLeft - left) - 14 },
    });
    this.more = this.add
      // Under the text, clear of a full first line.
      .text(left + width - 13, top + BOX_HEIGHT - 11, '', { ...TEXT.small, color: css(UI.gold) })
      .setOrigin(1, 0.5);

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.advance, this);
    this.startLine(0);
  }

  private cast(lines: DialogueLine[]): Spoken[] {
    const { speaker, portrait } = this.data_;
    return lines.map((line) =>
      typeof line === 'string'
        ? { speaker, portrait, text: line }
        : { speaker: NPCS[line.npc].name, portrait: NPCS[line.npc].texture, text: line.text },
    );
  }

  override update(time: number): void {
    this.controls.update();
    if (this.answers.length) {
      if (['left', 'right', 'up', 'down'].some((key) => this.controls.justPressed(key as Action)))
        this.lean(!this.accepting);
      if (this.controls.justPressed('interact') || this.controls.justPressed('confirm'))
        this.answer(this.accepting);
      return;
    }
    if (
      this.controls.justPressed('interact') ||
      this.controls.justPressed('confirm') ||
      this.controls.justPressed('attack')
    ) {
      this.advance();
      return;
    }

    const line = this.currentLine();
    const chars = Math.min(
      line.length,
      Math.floor(((time - this.lineStartedAt) / 1000) * CHARS_PER_SECOND),
    );
    if (chars !== this.shownChars) {
      this.shownChars = chars;
      this.body_.setText(line.slice(0, chars));
    }
    const finished = this.shownChars >= line.length;
    if (finished && this.choice && this.lineIndex === this.spoken.length - 1) this.ask(this.choice);
    else this.more.setVisible(finished);
  }

  private currentLine(): string {
    return this.spoken[this.lineIndex]?.text ?? '';
  }

  private startLine(index: number): void {
    this.lineIndex = index;
    const line = this.spoken[index];
    if (line) {
      this.speakerName.setText(line.speaker);
      this.portrait.setTexture(line.portrait, 0);
      // The hooded figure has a 62px spell sheet with space above the hood.
      const grey = line.portrait === TextureKey.GreyFigureChannel;
      this.portrait
        .setOrigin(0.5, grey ? 8 / 62 : 0)
        .setAlpha(this.data_.voice === SoundKey.GreyCall ? 0.15 : 1);
      this.portrait.setCrop(grey ? 17 : BUST_X, grey ? 8 : 0, BUST_WIDTH, BUST_ROWS);
    }
    const last = index === this.spoken.length - 1;
    this.more
      .setVisible(false)
      .setText(
        index +
          1 +
          ' / ' +
          this.spoken.length +
          '     ' +
          keyFor('interact') +
          (last ? '  Close  ◆' : '  Next  ▸'),
      );
    this.shownChars = 0;
    this.lineStartedAt = this.time.now;
    this.body_.setText('');
    // Wrap once so half-written words never jump to the next row mid-sentence.
    if (line) line.text = this.body_.getWrappedText(line.text).join('\n');
  }

  /** Puts the two answers where the Next label goes. */
  private ask(choice: DialogueChoice): void {
    this.more.setVisible(false);
    const y = GAME_HEIGHT - BOX_MARGIN - 11;
    let right = GAME_WIDTH - BOX_MARGIN - 13;
    this.answers = [choice.decline, choice.accept].map((label, i) => {
      const accept = i === 1;
      const text = this.add
        .text(right, y, '◆ ' + label, { ...TEXT.small, fontSize: UI.body + 'px' })
        .setOrigin(1, 0.5)
        .setInteractive({ useHandCursor: true });
      text.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.lean(accept));
      text.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.answer(accept));
      right -= text.width + 18;
      return text;
    });
    this.lean(true, false);
  }

  private lean(accept: boolean, sound = true): void {
    if (sound && accept !== this.accepting) playSfx(this, SoundKey.UiMove, 0.25);
    this.accepting = accept;
    this.answers.forEach((text, i) => {
      const active = (i === 1) === accept;
      text.setColor(css(active ? UI.gold : UI.muted)).setAlpha(active ? 1 : 0.8);
      text.setText((active ? '◆ ' : '   ') + text.text.replace(/^(◆ | {3})/, ''));
    });
  }

  private answer(accept: boolean): void {
    const choice = this.choice;
    if (!choice) return;
    playSfx(this, SoundKey.UiConfirm, 0.3);
    for (const text of this.answers) text.destroy();
    this.answers = [];
    this.choice = null;
    this.accepted = accept;
    if (accept) {
      this.close();
      return;
    }
    this.spoken = this.cast(choice.declined);
    this.startLine(0);
  }

  /** First press finishes the typing; the next moves to the next line or closes. */
  private advance(): void {
    if (this.answers.length) return;
    const line = this.currentLine();
    if (this.shownChars < line.length) {
      this.shownChars = line.length;
      this.lineStartedAt = -Infinity;
      this.body_.setText(line);
      return;
    }
    playSfx(this, SoundKey.UiMove, 0.25);
    if (this.lineIndex + 1 < this.spoken.length) {
      this.startLine(this.lineIndex + 1);
      return;
    }
    if (this.choice) this.ask(this.choice);
    else this.close();
  }

  private close(): void {
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.advance, this);
    const { onClose } = this.data_;
    this.scene.stop();
    this.scene.resume('World');
    onClose(this.accepted);
  }
}
