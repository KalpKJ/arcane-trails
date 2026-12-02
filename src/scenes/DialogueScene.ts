import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { OUTLINE, TEXT } from '../ui/text';

export interface DialogueSceneData {
  speaker: string;
  /** Character sheet shown as a portrait. */
  portrait: string;
  lines: string[];
  /** Called after the box closes and the world has resumed. */
  onClose: () => void;
}

const BOX_HEIGHT = 64;
const BOX_MARGIN = 8;
const PORTRAIT_SIZE = 48;
const CHARS_PER_SECOND = 45;

/** A dialogue box along the bottom of the screen. Text types out; E, Enter or a click advances. */
export class DialogueScene extends Phaser.Scene {
  private data_!: DialogueSceneData;
  private controls!: InputMap;
  private body_!: Phaser.GameObjects.Text;
  private more!: Phaser.GameObjects.Text;
  private lineIndex = 0;
  private shownChars = 0;
  private lineStartedAt = 0;

  constructor() {
    super('Dialogue');
  }

  create(data: DialogueSceneData): void {
    this.data_ = data;
    this.controls = new InputMap(this);
    this.lineIndex = 0;
    this.input.setDefaultCursor('default');

    const top = GAME_HEIGHT - BOX_HEIGHT - BOX_MARGIN;
    const left = BOX_MARGIN;
    const width = GAME_WIDTH - BOX_MARGIN * 2;
    this.add
      .rectangle(left, top, width, BOX_HEIGHT, 0x1a1420, 0.94)
      .setOrigin(0)
      .setStrokeStyle(1, 0x8a7fa8);

    // Portrait: the speaker's sprite, scaled up, in a frame.
    const portraitX = left + 8 + PORTRAIT_SIZE / 2;
    const portraitY = top + BOX_HEIGHT / 2;
    this.add
      .rectangle(portraitX, portraitY, PORTRAIT_SIZE, PORTRAIT_SIZE, 0x2a2438)
      .setStrokeStyle(1, 0x5a5070);
    this.add.image(portraitX, portraitY + 2, data.portrait, 0).setScale(3);

    const textLeft = left + PORTRAIT_SIZE + 18;
    this.add.text(textLeft, top + 6, data.speaker, { ...TEXT.small, ...OUTLINE, color: '#ffd75e' });
    this.body_ = this.add.text(textLeft, top + 20, '', {
      ...TEXT.small,
      color: '#f2ead3',
      lineSpacing: 3,
      wordWrap: { width: width - PORTRAIT_SIZE - 32 },
    });
    this.more = this.add
      .text(left + width - 8, top + BOX_HEIGHT - 6, 'E', { ...TEXT.small, color: '#8a7fa8' })
      .setOrigin(1, 1);

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.advance, this);
    this.startLine(0);
  }

  override update(time: number): void {
    this.controls.update();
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
    this.more.setVisible(finished && Math.floor(time / 400) % 2 === 0);
  }

  private currentLine(): string {
    return this.data_.lines[this.lineIndex] ?? '';
  }

  private startLine(index: number): void {
    this.lineIndex = index;
    this.shownChars = 0;
    this.lineStartedAt = this.time.now;
    this.body_.setText('');
  }

  /** First press finishes the typing; the next moves to the next line or closes. */
  private advance(): void {
    const line = this.currentLine();
    if (this.shownChars < line.length) {
      this.shownChars = line.length;
      this.lineStartedAt = -Infinity;
      this.body_.setText(line);
      return;
    }
    playSfx(this, SoundKey.UiMove, 0.25);
    if (this.lineIndex + 1 < this.data_.lines.length) {
      this.startLine(this.lineIndex + 1);
      return;
    }
    this.close();
  }

  private close(): void {
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.advance, this);
    const { onClose } = this.data_;
    this.scene.stop();
    this.scene.resume('World');
    onClose();
  }
}
