import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CREDITS } from '../data/credits';
import { OUTLINE, TEXT } from '../ui/text';
import { panel } from '../ui/panel';

const SCROLL_SPEED = 18;

/** Scrolling credits, opened from the title screen. Any key or click returns. */
export class CreditsScene extends Phaser.Scene {
  private roll!: Phaser.GameObjects.Container;

  constructor() {
    super('Credits');
  }

  create(): void {
    panel(this, 1, 1, GAME_WIDTH - 2, GAME_HEIGHT - 2, 0.97);

    const parts: Phaser.GameObjects.Text[] = [];
    let y = 0;
    for (const { heading, lines } of CREDITS) {
      parts.push(
        this.add
          .text(0, y, heading, { ...TEXT.small, ...OUTLINE, color: '#e8c46a' })
          .setOrigin(0.5, 0),
      );
      y += 14;
      for (const line of lines) {
        parts.push(this.add.text(0, y, line, TEXT.small).setOrigin(0.5, 0));
        y += 11;
      }
      y += 16;
    }
    this.roll = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT, parts);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 12, 'Press any key to return', {
        ...TEXT.small,
        color: '#9a90b0',
      })
      .setOrigin(0.5, 0);

    // Wait a moment so the key that opened the credits doesn't close them.
    this.time.delayedCall(400, () => {
      this.input.keyboard?.once(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, () => this.close());
      this.input.once(Phaser.Input.Events.POINTER_DOWN, () => this.close());
    });
  }

  override update(_time: number, delta: number): void {
    this.roll.y -= (SCROLL_SPEED * delta) / 1000;
    // Loop once everything has scrolled off the top.
    if (this.roll.y + this.roll.getBounds().height < 0) this.roll.y = GAME_HEIGHT;
  }

  private close(): void {
    this.scene.stop();
    this.scene.resume('Title');
  }
}
