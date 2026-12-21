import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { NPCS, type DialogueLine } from '../data/npcs';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { OUTLINE, TEXT } from '../ui/text';
import { keyFor } from '../ui/keys';

export interface DialogueSceneData {
  speaker: string;
  /** Character sheet shown as a portrait. */
  portrait: string;
  lines: DialogueLine[];
  /** Called after the box closes and the world has resumed. */
  onClose: () => void;
}

/** One line with the name and face that go with it, after the speakers are resolved. */
interface Spoken {
  speaker: string;
  portrait: string;
  text: string;
}

const BOX_HEIGHT = 74;
const BOX_MARGIN = 8;
/** The bust plate on the left, and how much of the 48px frame counts as head and chest. */
const BUST_PLATE = 56;
const BUST_ROWS = 27;
const BUST_SCALE = 1.7;
const CHARS_PER_SECOND = 45;
const INK = 0x0f1626;
const TRIM = 0xe8c46a;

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

  constructor() {
    super('Dialogue');
  }

  create(data: DialogueSceneData): void {
    this.data_ = data;
    // A line that names an NPC is said by them, so one conversation can change hands.
    this.spoken = data.lines.map((line) =>
      typeof line === 'string'
        ? { speaker: data.speaker, portrait: data.portrait, text: line }
        : { speaker: NPCS[line.npc].name, portrait: NPCS[line.npc].texture, text: line.text },
    );
    this.controls = new InputMap(this);
    this.lineIndex = 0;
    this.input.setDefaultCursor('default');

    const top = GAME_HEIGHT - BOX_HEIGHT - BOX_MARGIN;
    const left = BOX_MARGIN;
    const width = GAME_WIDTH - BOX_MARGIN * 2;
    const bustX = left + 8 + BUST_PLATE / 2;
    const textLeft = left + 16 + BUST_PLATE;

    // A plain box: flat ink, one bright rule inside a dark edge. Nothing carved, nothing
    // brass - the frame should disappear and leave the words and the face.
    const box = this.add.graphics();
    box
      .fillStyle(0x05070e, 0.55)
      .fillRect(left - 1, top - 1, width + 2, BOX_HEIGHT + 2)
      .fillStyle(INK, 0.97)
      .fillRect(left, top, width, BOX_HEIGHT)
      .lineStyle(1, TRIM, 0.85)
      .strokeRect(left + 1.5, top + 1.5, width - 3, BOX_HEIGHT - 3);

    // The speaker's head and chest only. A whole body standing in a circle reads as a
    // figurine; cropping to the top half reads as someone leaning into the conversation.
    this.add
      .rectangle(bustX, top + 8 + BUST_PLATE / 2, BUST_PLATE, BUST_PLATE, 0x1b2740)
      .setStrokeStyle(1, 0x3c4a6b);
    this.portrait = this.add
      .image(bustX, top + 10, data.portrait, 0)
      .setOrigin(0.5, 0)
      .setScale(BUST_SCALE);
    this.portrait.setCrop(0, 0, 48, BUST_ROWS);

    // The name sits on a tab above the box, the way a name plate does.
    this.speakerName = this.add
      .text(textLeft, top - 9, data.speaker, {
        ...TEXT.small,
        fontSize: '10px',
        ...OUTLINE,
        color: '#1a1420',
        backgroundColor: '#e8c46a',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0, 0);
    this.body_ = this.add.text(textLeft, top + 16, '', {
      ...TEXT.small,
      fontSize: '10px',
      color: '#f4eede',
      lineSpacing: 3,
      wordWrap: { width: width - (textLeft - left) - 14 },
    });
    this.more = this.add
      .text(left + width - 13, top + 13, '', { ...TEXT.small, color: '#f6cc85' })
      .setOrigin(1, 0.5);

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
    this.more.setVisible(finished);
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
      this.portrait.setCrop(0, 0, 48, BUST_ROWS);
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
    if (this.lineIndex + 1 < this.spoken.length) {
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
