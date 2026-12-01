import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { GameEvent } from '../events';
import { InputMap } from '../systems/InputMap';

const BAR_X = 8;
const BAR_Y = 8;
const BAR_WIDTH = 72;
const BAR_HEIGHT = 6;
const HINT_VISIBLE_MS = 9000;

const TEXT_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: 'monospace',
  fontSize: '8px',
  color: '#f2ead3',
};

/** Overlay drawn on top of the world: health, control hints, pause and defeat messages. */
export class HudScene extends Phaser.Scene {
  private healthBar!: Phaser.GameObjects.Graphics;
  private healthText!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private pauseOverlay!: Phaser.GameObjects.Container;
  private controls!: InputMap;

  constructor() {
    super('Hud');
  }

  create(): void {
    this.controls = new InputMap(this);
    this.healthBar = this.add.graphics();
    this.healthText = this.add.text(BAR_X + BAR_WIDTH + 6, BAR_Y - 2, '', TEXT_STYLE);
    this.drawHealth(1, 1);

    this.banner = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, '', { ...TEXT_STYLE, fontSize: '16px' })
      .setOrigin(0.5)
      .setVisible(false);

    this.createControlsHint();
    this.pauseOverlay = this.createPauseOverlay();

    const events = this.game.events;
    events.on(GameEvent.PlayerHealthChanged, this.drawHealth, this);
    events.on(GameEvent.PlayerDied, this.showDefeated, this);
    events.on(GameEvent.PlayerRespawned, this.hideBanner, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      events.off(GameEvent.PlayerHealthChanged, this.drawHealth, this);
      events.off(GameEvent.PlayerDied, this.showDefeated, this);
      events.off(GameEvent.PlayerRespawned, this.hideBanner, this);
    });
  }

  override update(): void {
    this.controls.update();
    if (this.controls.justPressed('pause')) this.togglePause();
  }

  private drawHealth(current: number, max: number): void {
    const ratio = max > 0 ? current / max : 0;
    const colour = ratio > 0.5 ? 0x6cc04a : ratio > 0.25 ? 0xe8c46a : 0xd94f4f;
    this.healthBar
      .clear()
      .fillStyle(0x1a1420)
      .fillRect(BAR_X - 1, BAR_Y - 1, BAR_WIDTH + 2, BAR_HEIGHT + 2)
      .fillStyle(0x3a3046)
      .fillRect(BAR_X, BAR_Y, BAR_WIDTH, BAR_HEIGHT)
      .fillStyle(colour)
      .fillRect(BAR_X, BAR_Y, Math.round(BAR_WIDTH * ratio), BAR_HEIGHT);
    this.healthText.setText(`${current}/${max}`);
  }

  private createControlsHint(): void {
    const hint = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT - 10,
        'WASD move   J / click attack   Space dodge   Esc pause',
        TEXT_STYLE,
      )
      .setOrigin(0.5, 1)
      .setAlpha(0.85);
    this.tweens.add({ targets: hint, alpha: 0, delay: HINT_VISIBLE_MS, duration: 1000 });
  }

  private createPauseOverlay(): Phaser.GameObjects.Container {
    const shade = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.55).setOrigin(0);
    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 8, 'Paused', { ...TEXT_STYLE, fontSize: '16px' })
      .setOrigin(0.5);
    const help = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 10, 'Press Esc to resume', TEXT_STYLE)
      .setOrigin(0.5);
    return this.add.container(0, 0, [shade, title, help]).setVisible(false).setDepth(10);
  }

  private togglePause(): void {
    const world = this.scene.get('World');
    if (world.scene.isPaused()) {
      world.scene.resume();
      this.pauseOverlay.setVisible(false);
    } else {
      world.scene.pause();
      this.pauseOverlay.setVisible(true);
    }
  }

  private showDefeated(): void {
    this.banner.setText('You were defeated').setVisible(true);
  }

  private hideBanner(): void {
    this.banner.setVisible(false);
  }
}
