import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { PlayerStatus, SlotStatus } from '../entities/Player';
import { GameEvent } from '../events';
import { toggleMute } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { OUTLINE, TEXT } from '../ui/text';

const MARGIN = 6;
const BAR_WIDTH = 72;
const HP_BAR_Y = 18;
const HP_BAR_HEIGHT = 6;
const RESOURCE_BAR_Y = 28;
const RESOURCE_BAR_HEIGHT = 4;
const SLOT_SIZE = 22;
const SLOT_GAP = 6;
const HINT_VISIBLE_MS = 10000;

interface SlotView {
  frame: Phaser.GameObjects.Rectangle;
  icon: Phaser.GameObjects.Image;
  shade: Phaser.GameObjects.Rectangle;
  cost: Phaser.GameObjects.Text;
}

/** Overlay drawn on top of the world: bars, ability slots, hints, pause and defeat messages. */
export class HudScene extends Phaser.Scene {
  private controls!: InputMap;
  private className!: Phaser.GameObjects.Text;
  private bars!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private resourceText!: Phaser.GameObjects.Text;
  private basicSlot!: SlotView;
  private abilitySlot!: SlotView;
  private banner!: Phaser.GameObjects.Text;
  private muteIcon!: Phaser.GameObjects.Text;
  private pauseOverlay!: Phaser.GameObjects.Container;
  private lastStatusKey = '';

  constructor() {
    super('Hud');
  }

  create(): void {
    this.controls = new InputMap(this);
    this.lastStatusKey = '';

    this.className = this.add.text(MARGIN, MARGIN, '', { ...TEXT.small, ...OUTLINE });
    this.bars = this.add.graphics();
    const valueStyle = { ...TEXT.small, ...OUTLINE };
    this.hpText = this.add.text(MARGIN + BAR_WIDTH + 5, HP_BAR_Y - 2, '', valueStyle);
    this.resourceText = this.add.text(MARGIN + BAR_WIDTH + 5, RESOURCE_BAR_Y - 3, '', valueStyle);

    const slotsY = GAME_HEIGHT - MARGIN - SLOT_SIZE / 2 - 8;
    const centre = GAME_WIDTH / 2;
    this.basicSlot = this.createSlot(centre - (SLOT_SIZE + SLOT_GAP) / 2, slotsY, 'J');
    this.abilitySlot = this.createSlot(centre + (SLOT_SIZE + SLOT_GAP) / 2, slotsY, 'K');

    this.banner = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 24, '', { ...TEXT.title, ...OUTLINE })
      .setOrigin(0.5)
      .setVisible(false);
    this.muteIcon = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN, 'MUTED', { ...TEXT.small, ...OUTLINE })
      .setOrigin(1, 0)
      .setVisible(this.sound.mute);

    this.createControlsHint();
    this.pauseOverlay = this.createPauseOverlay();

    const events = this.game.events;
    events.on(GameEvent.PlayerStatus, this.render, this);
    events.on(GameEvent.PlayerDied, this.showDefeated, this);
    events.on(GameEvent.PlayerRespawned, this.hideBanner, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      events.off(GameEvent.PlayerStatus, this.render, this);
      events.off(GameEvent.PlayerDied, this.showDefeated, this);
      events.off(GameEvent.PlayerRespawned, this.hideBanner, this);
    });
  }

  override update(): void {
    this.controls.update();
    if (this.controls.justPressed('pause')) this.togglePause();
    if (this.controls.justPressed('mute')) this.muteIcon.setVisible(toggleMute(this.game));
  }

  private render(status: PlayerStatus): void {
    // Status arrives every frame; only redraw when something visible changed.
    const key = [
      status.hp,
      status.resource,
      status.basic.cooldown.toFixed(2),
      status.ability.cooldown.toFixed(2),
      status.ability.affordable,
    ].join('|');
    if (key === this.lastStatusKey) return;
    this.lastStatusKey = key;

    this.className.setText(status.className);
    this.bars.clear();
    this.drawBar(HP_BAR_Y, HP_BAR_HEIGHT, status.hp / status.maxHp, healthColour(status));
    this.drawBar(
      RESOURCE_BAR_Y,
      RESOURCE_BAR_HEIGHT,
      status.resource / status.maxResource,
      status.resourceColour,
    );
    this.hpText.setText(`${status.hp}/${status.maxHp}`);
    this.resourceText.setText(`${status.resource}`);

    this.renderSlot(this.basicSlot, status.basic);
    this.renderSlot(this.abilitySlot, status.ability);
  }

  private drawBar(y: number, height: number, ratio: number, colour: number): void {
    const width = Math.round(BAR_WIDTH * Phaser.Math.Clamp(ratio, 0, 1));
    this.bars
      .fillStyle(0x1a1420)
      .fillRect(MARGIN - 1, y - 1, BAR_WIDTH + 2, height + 2)
      .fillStyle(0x3a3046)
      .fillRect(MARGIN, y, BAR_WIDTH, height)
      .fillStyle(colour)
      .fillRect(MARGIN, y, width, height);
  }

  private createSlot(x: number, y: number, keyLabel: string): SlotView {
    const frame = this.add
      .rectangle(x, y, SLOT_SIZE, SLOT_SIZE, 0x2a2438, 0.9)
      .setStrokeStyle(1, 0x8a7fa8);
    const icon = this.add.image(x, y, '__DEFAULT').setScale(1.5);
    // The shade covers the slot from the top and shrinks as the cooldown runs out.
    const shade = this.add
      .rectangle(x - SLOT_SIZE / 2, y - SLOT_SIZE / 2, SLOT_SIZE, SLOT_SIZE, 0x000000, 0.6)
      .setOrigin(0, 0);
    this.add
      .text(x - SLOT_SIZE / 2 + 1, y + SLOT_SIZE / 2 + 1, keyLabel, { ...TEXT.small, ...OUTLINE })
      .setOrigin(0, 0);
    const cost = this.add
      .text(x + SLOT_SIZE / 2, y + SLOT_SIZE / 2 + 1, '', {
        ...TEXT.small,
        ...OUTLINE,
        color: '#9fc0ff',
      })
      .setOrigin(1, 0);
    return { frame, icon, shade, cost };
  }

  private renderSlot(view: SlotView, slot: SlotStatus): void {
    if (view.icon.texture.key !== slot.texture) view.icon.setTexture(slot.texture);
    view.shade.height = Math.round(SLOT_SIZE * slot.cooldown);
    view.icon.setAlpha(slot.affordable ? 1 : 0.35);
    view.frame.setStrokeStyle(1, slot.cooldown === 0 && slot.affordable ? 0xe8c46a : 0x8a7fa8);
    view.cost.setText(slot.cost > 0 ? String(slot.cost) : '');
  }

  private createControlsHint(): void {
    const hint = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT - 44,
        'Click shoot   Right-click ability\nSpace dodge   Esc pause   M mute',
        { ...TEXT.small, ...OUTLINE, align: 'center', lineSpacing: 2 },
      )
      .setOrigin(0.5, 1);
    this.tweens.add({ targets: hint, alpha: 0, delay: HINT_VISIBLE_MS, duration: 1000 });
  }

  private createPauseOverlay(): Phaser.GameObjects.Container {
    const shade = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.55).setOrigin(0);
    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 8, 'Paused', { ...TEXT.title, ...OUTLINE })
      .setOrigin(0.5);
    const help = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 10, 'Press Esc to resume', TEXT.small)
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

function healthColour({ hp, maxHp }: PlayerStatus): number {
  const ratio = hp / maxHp;
  if (ratio > 0.5) return 0x6cc04a;
  if (ratio > 0.25) return 0xe8c46a;
  return 0xd94f4f;
}
