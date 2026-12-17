import Phaser from 'phaser';
import { TextureKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { PlayerStatus, SlotStatus } from '../entities/Player';
import { GameEvent, type BossBar, type QuestTracker } from '../events';
import { toggleMute } from '../systems/audio';
import { InputMap, type Action } from '../systems/InputMap';
import { settings } from '../systems/settings';
import { keyFor } from '../ui/keys';
import { OUTLINE, TEXT } from '../ui/text';
import { panel } from '../ui/panel';

/** Scenes that pause the world themselves and handle Esc on their own. */
const MENU_SCENES = ['Inventory', 'Dialogue', 'Shop', 'Pause', 'Settings'];
const MARGIN = 10;
const BAR_WIDTH = 65;
const HP_BAR_Y = 23;
const HP_BAR_HEIGHT = 6;
const RESOURCE_BAR_Y = 33;
const RESOURCE_BAR_HEIGHT = 4;
const XP_BAR_Y = 41;
const XP_BAR_HEIGHT = 2;
const XP_COLOUR = 0xe8c46a;
const TOAST_TOP = 8;
const TOAST_SPACING = 11;
const TOAST_MS = 2600;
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
  private hint!: Phaser.GameObjects.Text;
  /** Steps still to teach; the first is the one on screen. */
  private opening: { actions: Action[]; text: string }[] = [];
  private hintMode: 'unstarted' | 'opening' | 'done' = 'unstarted';
  private spellSlot!: SlotView;
  private potionSlot!: SlotView;
  private spellSlotParts: Phaser.GameObjects.GameObject[] = [];
  private bossBar!: Phaser.GameObjects.Container;
  private bossBarFill!: Phaser.GameObjects.Rectangle;
  private bossName!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private muteIcon!: Phaser.GameObjects.Text;
  private goldText!: Phaser.GameObjects.Text;
  private questName!: Phaser.GameObjects.Text;
  private questObjective!: Phaser.GameObjects.Text;
  private areaTitle!: Phaser.GameObjects.Text;
  private toasts: Phaser.GameObjects.Text[] = [];
  private lastStatusKey = '';

  constructor() {
    super('Hud');
  }

  create(): void {
    this.controls = new InputMap(this);
    this.lastStatusKey = '';
    this.toasts = [];

    panel(this, 3, 4, 119, 44);
    panel(this, GAME_WIDTH - 68, 4, 65, 21);
    const coin = this.add.graphics();
    coin.fillStyle(0xb47532).fillRect(GAME_WIDTH - 59, 11, 7, 8);
    coin
      .fillStyle(0xffd563)
      .fillRect(GAME_WIDTH - 60, 12, 9, 5)
      .fillRect(GAME_WIDTH - 58, 10, 5, 9);
    coin.fillStyle(0xc1832f).fillRect(GAME_WIDTH - 57, 12, 3, 5);
    coin.fillStyle(0xfff2ba).fillRect(GAME_WIDTH - 58, 12, 2, 3);
    this.className = this.add.text(MARGIN, MARGIN - 1, '', {
      ...TEXT.small,
      color: '#ffdf9c',
      fontStyle: 'bold',
    });
    this.bars = this.add.graphics();
    const valueStyle = { ...TEXT.small, ...OUTLINE };
    this.hpText = this.add.text(MARGIN + BAR_WIDTH + 5, HP_BAR_Y - 2, '', valueStyle);
    this.resourceText = this.add.text(MARGIN + BAR_WIDTH + 5, RESOURCE_BAR_Y - 3, '', valueStyle);

    const slotsY = GAME_HEIGHT - MARGIN - SLOT_SIZE / 2 - 8;
    const centre = GAME_WIDTH / 2;
    this.basicSlot = this.createSlot(centre - (SLOT_SIZE + SLOT_GAP) / 2, slotsY, 'attack');
    this.abilitySlot = this.createSlot(centre + (SLOT_SIZE + SLOT_GAP) / 2, slotsY, 'ability1');
    this.potionSlot = this.createSlot(centre - ((SLOT_SIZE + SLOT_GAP) * 3) / 2, slotsY, 'potion');
    // The utility spell slot only appears once a spell is learned.
    const before = this.children.length;
    this.spellSlot = this.createSlot(centre + ((SLOT_SIZE + SLOT_GAP) * 3) / 2, slotsY, 'spell1');
    this.spellSlotParts = this.children.list.slice(before);
    this.setSpellSlotVisible(false);
    this.createBossBar();

    this.banner = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 24, '', { ...TEXT.title, ...OUTLINE })
      .setOrigin(0.5)
      .setVisible(false);
    this.goldText = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN, '', { ...TEXT.small, ...OUTLINE, color: '#ffd75e' })
      .setOrigin(1, 0);
    this.questName = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN + 28, '', { ...TEXT.small, ...OUTLINE, color: '#ffd75e' })
      .setOrigin(1, 0);
    this.questObjective = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN + 39, '', {
        ...TEXT.small,
        ...OUTLINE,
        align: 'right',
        wordWrap: { width: 140 },
      })
      .setOrigin(1, 0);
    this.areaTitle = this.add
      .text(GAME_WIDTH / 2, 84, '', { ...TEXT.title, ...OUTLINE, color: '#f2ead3' })
      .setOrigin(0.5)
      .setAlpha(0);
    this.muteIcon = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN + 16, 'MUTED', { ...TEXT.small, ...OUTLINE })
      .setOrigin(1, 0)
      .setVisible(this.sound.mute);

    this.createControlsHint();

    const events = this.game.events;
    events.on(GameEvent.PlayerStatus, this.render, this);
    events.on(GameEvent.PlayerDied, this.showDefeated, this);
    events.on(GameEvent.PlayerRespawned, this.hideBanner, this);
    events.on(GameEvent.Toast, this.showToast, this);
    events.on(GameEvent.LevelUp, this.showLevelUp, this);
    events.on(GameEvent.QuestTracker, this.showQuest, this);
    events.on(GameEvent.AreaEntered, this.showArea, this);
    events.on(GameEvent.BossBar, this.showBossBar, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      events.off(GameEvent.BossBar, this.showBossBar, this);
      events.off(GameEvent.PlayerStatus, this.render, this);
      events.off(GameEvent.PlayerDied, this.showDefeated, this);
      events.off(GameEvent.PlayerRespawned, this.hideBanner, this);
      events.off(GameEvent.Toast, this.showToast, this);
      events.off(GameEvent.LevelUp, this.showLevelUp, this);
      events.off(GameEvent.QuestTracker, this.showQuest, this);
      events.off(GameEvent.AreaEntered, this.showArea, this);
    });
  }

  override update(): void {
    this.controls.update();
    if (this.controls.justPressed('pause')) this.openPauseMenu();
    if (this.controls.justPressed('mute')) this.muteIcon.setVisible(toggleMute());
    if (this.hintMode === 'opening') {
      const step = this.opening[0];
      if (step?.actions.some((action) => this.controls.justPressed(action))) {
        this.opening.shift();
        this.showOpeningStep();
      }
    }
  }

  private render(status: PlayerStatus): void {
    // Status arrives every frame; only redraw when something visible changed.
    const key = [
      status.hp,
      status.resource,
      status.basic.cooldown.toFixed(2),
      status.ability.cooldown.toFixed(2),
      status.ability.affordable,
      status.ability.locked,
      status.level,
      status.xpRatio.toFixed(3),
      status.gold,
      status.potions,
      status.spell ? `${status.spell.active}${status.spell.affordable}` : '-',
    ].join('|');
    // The first status says where in the game we are: an empty ability slot means the trial
    // contract has not been turned in, so this is still the opening.
    if (this.hintMode === 'unstarted') {
      if (status.ability.locked) this.beginOpening();
      else this.showFullHint();
    }
    if (key === this.lastStatusKey) return;
    this.lastStatusKey = key;

    this.className.setText(`${status.className}  Lv ${status.level}`);
    this.goldText.setText(`${status.gold} gold`);
    this.bars.clear();
    this.drawBar(HP_BAR_Y, HP_BAR_HEIGHT, status.hp / status.maxHp, healthColour(status));
    this.drawBar(
      RESOURCE_BAR_Y,
      RESOURCE_BAR_HEIGHT,
      status.resource / status.maxResource,
      status.resourceColour,
    );
    this.drawBar(XP_BAR_Y, XP_BAR_HEIGHT, status.xpRatio, XP_COLOUR);
    this.hpText.setText(`${status.hp}/${status.maxHp}`);
    this.resourceText.setText(`${status.resource}`);

    this.renderSlot(this.basicSlot, status.basic);
    this.renderSlot(this.abilitySlot, status.ability);
    this.renderSlot(this.potionSlot, {
      name: 'Health Potion',
      cooldown: 0,
      cost: 0,
      affordable: status.potions > 0,
      texture: TextureKey.Potion,
    });
    // Show how many are left where other slots show their cost.
    this.potionSlot.cost.setText(`x${status.potions}`).setColor('#ff9a9a');
    this.setSpellSlotVisible(Boolean(status.spell));
    if (status.spell) {
      this.renderSlot(this.spellSlot, status.spell);
      // A cyan frame while the Light Orb is out.
      if (status.spell.active) this.spellSlot.frame.setStrokeStyle(1, 0x9fe8ff);
    }
  }

  private setSpellSlotVisible(visible: boolean): void {
    for (const part of this.spellSlotParts) {
      (part as unknown as Phaser.GameObjects.Components.Visible).setVisible(visible);
    }
  }

  private createBossBar(): void {
    const width = 200;
    const y = GAME_HEIGHT - 60;
    this.bossName = this.add
      .text(0, -10, '', { ...TEXT.small, ...OUTLINE, color: '#e8c0ff' })
      .setOrigin(0.5, 0.5);
    const back = this.add.rectangle(0, 0, width + 2, 6, 0x1a1420);
    const empty = this.add.rectangle(0, 0, width, 4, 0x3a3046);
    this.bossBarFill = this.add.rectangle(-width / 2, 0, width, 4, 0xc15cff).setOrigin(0, 0.5);
    this.bossBar = this.add
      .container(GAME_WIDTH / 2, y, [back, empty, this.bossBarFill, this.bossName])
      .setVisible(false);
  }

  private showBossBar(bar: BossBar | null): void {
    this.bossBar.setVisible(bar !== null);
    if (!bar) return;
    this.bossName.setText(bar.name);
    this.bossBarFill.width = Math.max(0, Math.round(200 * bar.ratio));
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
    if (height > 2 && width > 0) this.bars.fillStyle(0xffffff, 0.33).fillRect(MARGIN, y, width, 1);
  }

  /** A slot labelled with the key currently bound to `action` (kept up to date on remap). */
  private createSlot(x: number, y: number, action: Action): SlotView {
    panel(this, x - SLOT_SIZE / 2 - 2, y - SLOT_SIZE / 2 - 2, SLOT_SIZE + 4, SLOT_SIZE + 4);
    const frame = this.add
      .rectangle(x, y, SLOT_SIZE, SLOT_SIZE, 0x182335, 0.9)
      .setStrokeStyle(1, 0x8a7fa8);
    const icon = this.add.image(x, y, '__DEFAULT').setScale(1.5);
    // The shade covers the slot from the top and shrinks as the cooldown runs out.
    const shade = this.add
      .rectangle(x - SLOT_SIZE / 2, y - SLOT_SIZE / 2, SLOT_SIZE, SLOT_SIZE, 0x000000, 0.6)
      .setOrigin(0, 0);
    const label = this.add
      .text(x - SLOT_SIZE / 2 + 1, y + SLOT_SIZE / 2 + 1, keyFor(action), {
        ...TEXT.small,
        ...OUTLINE,
      })
      .setOrigin(0, 0);
    const unsubscribe = settings.subscribe(() => label.setText(keyFor(action)));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);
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
    // An unlearned power is an empty socket: the slot stays on screen so the player can see
    // there is something to fill, but nothing about what goes in it.
    if (slot.locked) {
      view.icon.setVisible(false);
      view.shade.height = 0;
      view.frame.setStrokeStyle(1, 0x4a4360);
      view.cost.setText('');
      return;
    }
    view.icon.setVisible(true);
    view.shade.height = Math.round(SLOT_SIZE * slot.cooldown);
    view.icon.setAlpha(slot.affordable ? 1 : 0.35);
    view.frame.setStrokeStyle(1, slot.cooldown === 0 && slot.affordable ? 0xe8c46a : 0x8a7fa8);
    view.cost.setText(slot.cost > 0 ? String(slot.cost) : '');
  }

  private createControlsHint(): void {
    this.hint = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 68, '', {
        ...TEXT.small,
        ...OUTLINE,
        align: 'center',
        backgroundColor: '#111724df',
        padding: { x: 6, y: 3 },
        lineSpacing: 2,
      })
      .setOrigin(0.5, 1);
  }

  /**
   * The opening lesson, one key at a time. Teach movement and dodge first and
   * nothing else; the combat keys only arrive with the contract that needs them.
   */
  private beginOpening(): void {
    this.hintMode = 'opening';
    this.opening = [
      {
        actions: ['up', 'down', 'left', 'right'],
        text: `${keyFor('up')} ${keyFor('left')} ${keyFor('down')} ${keyFor('right')} to move`,
      },
      { actions: ['dodge'], text: `${keyFor('dodge')} to dodge` },
      {
        actions: ['interact'],
        text: `${keyFor('interact')} to enter doors and talk • Find Rowan in the north hall`,
      },
    ];
    this.showOpeningStep();
  }

  private showOpeningStep(): void {
    const step = this.opening[0];
    if (step) {
      this.hint.setText(step.text).setAlpha(1);
      return;
    }
    this.hintMode = 'done';
    this.tweens.add({ targets: this.hint, alpha: 0, duration: 600 });
  }

  /** Every control, once the player has a contract that needs them. Fades on its own. */
  private showFullHint(): void {
    this.hintMode = 'done';
    this.hint
      .setText(
        `${keyFor('attack')}/Click attack   ${keyFor('ability1')}/Right-click ability   ${keyFor('dodge')} dodge   ${keyFor('potion')} potion\n` +
          `${keyFor('interact')} talk/open   ${keyFor('inventory')} inventory   Esc menu   M mute`,
      )
      .setAlpha(1);
    this.tweens.add({ targets: this.hint, alpha: 0, delay: HINT_VISIBLE_MS, duration: 1000 });
  }

  /** Opens the pause menu. Menus that are already open handle Esc themselves. */
  private openPauseMenu(): void {
    if (MENU_SCENES.some((key) => this.scene.isActive(key) || this.scene.isSleeping(key))) return;
    const world = this.scene.get('World');
    if (!world.scene.isActive() || world.scene.isPaused()) return;
    world.scene.pause();
    this.scene.launch('Pause');
  }

  private showDefeated(): void {
    this.banner.setText('You were defeated').setColor('#f2ead3').setScale(1).setVisible(true);
  }

  private hideBanner(): void {
    this.banner.setVisible(false);
  }

  private showQuest(tracker: QuestTracker | null): void {
    // A contract in hand means the yard is over, whether it was taught or loaded into.
    if (tracker && this.hintMode !== 'done') this.showFullHint();
    this.questName.setText(tracker?.name ?? '');
    this.questObjective.setText(tracker ? `- ${tracker.objective}` : '');
  }

  /** Fades the area's name in and out when entering a map. */
  private showArea(name: string, map: string): void {
    // Keep the reveal and the ladder clear of the opening tutorial.
    this.hint.setVisible(map !== 'old-well');
    this.areaTitle.setY(map === 'old-well' ? 16 : 84);
    this.tweens.killTweensOf(this.areaTitle);
    this.areaTitle.setText(name).setAlpha(0);
    this.tweens.chain({
      targets: this.areaTitle,
      tweens: [
        { alpha: 1, duration: 400 },
        { alpha: 0, delay: 1400, duration: 600 },
      ],
    });
  }

  private showLevelUp(level: number): void {
    const message = `Level ${level}!`;
    this.banner.setText(message).setColor('#ffd75e').setVisible(true).setScale(1.4);
    this.tweens.add({ targets: this.banner, scale: 1, duration: 300, ease: 'Back.Out' });
    this.time.delayedCall(1600, () => {
      if (this.banner.text === message) this.hideBanner();
    });
  }

  /** Short messages stack under each other at the top of the screen and fade out. */
  private showToast(message: string, colour = '#f2ead3'): void {
    const toast = this.add
      .text(GAME_WIDTH / 2, TOAST_TOP + this.toasts.length * TOAST_SPACING, message, {
        ...TEXT.small,
        ...OUTLINE,
        color: colour,
      })
      .setOrigin(0.5, 0);
    this.toasts.push(toast);
    this.tweens.add({
      targets: toast,
      alpha: 0,
      delay: TOAST_MS,
      duration: 400,
      onComplete: () => {
        this.toasts = this.toasts.filter((t) => t !== toast);
        toast.destroy();
        this.toasts.forEach((t, i) => t.setY(TOAST_TOP + i * TOAST_SPACING));
      },
    });
  }
}

function healthColour({ hp, maxHp }: PlayerStatus): number {
  const ratio = hp / maxHp;
  if (ratio > 0.5) return 0x6cc04a;
  if (ratio > 0.25) return 0xe8c46a;
  return 0xd94f4f;
}
