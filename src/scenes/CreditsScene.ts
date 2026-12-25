import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CREDITS } from '../data/credits';
import { css, UI } from '../data/visuals';
import { TEXT } from '../ui/text';
import { windowPanel } from '../ui/panel';

const GUTTER = 214;
const LINE = 13;

/** One page of credits, opened from the title screen. Any key or click returns. */
export class CreditsScene extends Phaser.Scene {
  constructor() {
    super('Credits');
  }

  create(): void {
    windowPanel(this, 0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.add
      .text(GAME_WIDTH / 2, 24, 'Credits', { ...TEXT.title, color: css(UI.gold) })
      .setOrigin(0.5, 0);

    let y = 62;
    for (const { heading, lines } of CREDITS) {
      this.add.text(GUTTER, y, heading, { ...TEXT.small, color: css(UI.muted) }).setOrigin(1, 0);
      for (const line of lines) {
        this.add.text(GUTTER + 14, y, line, TEXT.small);
        y += LINE;
      }
      y += 10;
    }

    // Wait a moment so the key that opened the credits doesn't close them.
    this.time.delayedCall(400, () => {
      this.input.keyboard?.once(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, () => this.close());
      this.input.once(Phaser.Input.Events.POINTER_DOWN, () => this.close());
    });
  }

  private close(): void {
    this.scene.stop();
    this.scene.resume('Title');
  }
}
