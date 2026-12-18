import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { NPCS, type DialogueLine } from '../data/npcs';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { OUTLINE, TEXT } from '../ui/text';
import { keyFor } from '../ui/keys';
import { panel } from '../ui/panel';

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

const BOX_HEIGHT = 84;
const BOX_MARGIN = 10;
const PORTRAIT_SIZE = 54;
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
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x090c1c, 0.18).setOrigin(0);
    const trim = panel(this, left, top, width, BOX_HEIGHT, 1);
    const portraitX = left + 41,
      portraitY = top + BOX_HEIGHT / 2;
    const textLeft = left + 79;
    trim
      .fillStyle(0x192336)
      .fillRect(left + 4, top + 4, 68, BOX_HEIGHT - 8)
      .fillStyle(0x745336)
      .fillRect(left + 72, top + 6, 1, BOX_HEIGHT - 12)
      .fillRect(textLeft, top + 24, width - 92, 1);
    this.add
      .circle(portraitX, portraitY, PORTRAIT_SIZE / 2 + 2, 0x101522)
      .setStrokeStyle(1, 0x946239);
    this.add.circle(portraitX, portraitY, PORTRAIT_SIZE / 2, 0x31334a).setStrokeStyle(1, 0xffd480);
    this.portrait = this.add.image(portraitX, portraitY + 1, data.portrait, 0).setScale(1.4);
    for (const y of [top + 9, top + BOX_HEIGHT - 9])
      this.add.rectangle(portraitX, y, 4, 4, 0xf7cf77).setAngle(45);
    this.speakerName = this.add.text(textLeft, top + 4, data.speaker, {
      ...TEXT.title,
      fontSize: '14px',
      ...OUTLINE,
      color: '#ffdb8c',
    });
    this.body_ = this.add.text(textLeft, top + 29, '', {
      ...TEXT.small,
      fontSize: '10px',
      color: '#fff4db',
      lineSpacing: 2,
      wordWrap: { width: width - 96 },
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
