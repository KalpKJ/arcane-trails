import { slotIcon } from '../ui/slotIcons';
import { UI, css } from '../data/visuals';
import { diamond, glyph } from '../ui/glyphs';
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
const MARGIN = UI.margin + UI.gap;
const BAR_LEFT = MARGIN + 12;
const BAR_WIDTH = 58;
const HP_BAR_Y = 23;
const HP_BAR_HEIGHT = 6;
const RESOURCE_BAR_Y = 33;
const RESOURCE_BAR_HEIGHT = 4;
const XP_BAR_Y = 41;
const XP_BAR_HEIGHT = 2;
const XP_COLOUR = UI.gold;
const TOAST_TOP = 40;
const TOAST_SPACING = 11;
const TOAST_MS = 2600;
const SLOT_RADIUS = 13;
const MOVE_KEYS: Action[] = ['up', 'left', 'down', 'right'];

const HINT_VISIBLE_MS = 9000;

interface SlotView {
  group: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Arc;
  icon: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  shade: Phaser.GameObjects.Graphics;
  count: Phaser.GameObjects.Text;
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
  /** Set once the fighting keys have been shown. The slots carry their own from then on. */
  private hinted = false;
  private spellSlot!: SlotView;
  private potionSlot!: SlotView;
  private wheel!: Phaser.GameObjects.Container;
  private bossBar!: Phaser.GameObjects.Container;
  private bossBarFill!: Phaser.GameObjects.Rectangle;
  private bossName!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private muteIcon!: Phaser.GameObjects.Text;
  private goldText!: Phaser.GameObjects.Text;
  private questName!: Phaser.GameObjects.Text;
  private questObjective!: Phaser.GameObjects.Text;
  private questPlate!: Phaser.GameObjects.Graphics;
  private quest: QuestTracker | null = null;
  private questFlash?: Phaser.Time.TimerEvent;
  private nameplate!: Phaser.GameObjects.Container;
  private areaTrim!: Phaser.GameObjects.Graphics;
  private areaTitle!: Phaser.GameObjects.Text;
  private regionTitle!: Phaser.GameObjects.Text;
  private toasts: Phaser.GameObjects.Text[] = [];
  private lastStatusKey = '';

  constructor() {
    super('Hud');
  }

  create(): void {
    this.controls = new InputMap(this);
    this.hinted = false;
    this.quest = null;
    this.lastStatusKey = '';
    this.toasts = [];

    panel(this, UI.gap, UI.gap, 122, 45);
    panel(this, GAME_WIDTH - 52, UI.gap, 48, 21);
    const coin = this.add.graphics();
    coin.fillStyle(0xb47532).fillRect(GAME_WIDTH - 44, 11, 7, 8);
    coin
      .fillStyle(0xffd563)
      .fillRect(GAME_WIDTH - 45, 12, 9, 5)
      .fillRect(GAME_WIDTH - 43, 10, 5, 9);
    coin.fillStyle(0xc1832f).fillRect(GAME_WIDTH - 42, 12, 3, 5);
    coin.fillStyle(0xfff2ba).fillRect(GAME_WIDTH - 43, 12, 2, 3);
    this.className = this.add.text(MARGIN, 6, '', {
      ...TEXT.title,
      fontSize: '12px',
      color: css(UI.gold),
    });
    this.bars = this.add.graphics();
    const valueStyle = { ...TEXT.small, ...OUTLINE };
    this.hpText = this.add.text(BAR_LEFT + BAR_WIDTH + 5, HP_BAR_Y - 2, '', valueStyle);
    this.resourceText = this.add.text(BAR_LEFT + BAR_WIDTH + 5, RESOURCE_BAR_Y - 3, '', valueStyle);

    this.wheel = this.add.container(GAME_WIDTH - 49, GAME_HEIGHT - 53);
    const ring = this.disc(29, UI.ink, 0.76).setStrokeStyle(1, UI.trim);
    const compass = this.add
      .rectangle(0, 0, 7, 7, 0x52382b)
      .setStrokeStyle(1, 0xffdb88)
      .setAngle(45);
    this.wheel.add([ring, compass, this.disc(1.5, 0xffedc0)]);
    this.basicSlot = this.createSlot(0, 26, 'attack');
    this.potionSlot = this.createSlot(-29, 0, 'potion');
    this.abilitySlot = this.createSlot(29, 0, 'ability1');
    this.spellSlot = this.createSlot(0, -28, 'spell1');
    this.spellSlot.group.setVisible(false);
    this.wheel.setVisible(false);
    this.createBossBar();

    this.banner = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 24, '', { ...TEXT.title, ...OUTLINE })
      .setOrigin(0.5)
      .setVisible(false);
    this.goldText = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN - 2, '', { ...TEXT.small, ...OUTLINE, color: css(UI.gold) })
      .setOrigin(1, 0);
    this.questPlate = this.add.graphics();
    this.questName = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN + 28, '', {
        ...TEXT.small,
        color: css(UI.gold),
      })
      .setOrigin(1, 0);
    this.questObjective = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN + 39, '', {
        ...TEXT.small,
        align: 'right',
        wordWrap: { width: 140 },
      })
      .setOrigin(1, 0);
    this.areaTrim = this.add.graphics();
    this.areaTitle = this.add.text(0, -1, '', { ...TEXT.title, fontSize: '14px' }).setOrigin(0.5);
    this.regionTitle = this.add
      .text(0, 19, '', { ...TEXT.small, ...OUTLINE, color: css(UI.gold) })
      .setOrigin(0.5);
    this.nameplate = this.add
      .container(GAME_WIDTH / 2, 20, [this.areaTrim, this.areaTitle, this.regionTitle])
      .setAlpha(0);
    this.muteIcon = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN + 16, 'Muted', { ...TEXT.small, ...OUTLINE })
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
    this.wheel.setAlpha(this.scene.isActive('Dialogue') ? 0 : 1);
    this.controls.update();
    if (this.controls.justPressed('pause')) this.openPauseMenu();
    if (this.controls.justPressed('mute')) this.muteIcon.setVisible(toggleMute());
  }

  private render(status: PlayerStatus): void {
    // Status arrives every frame; only redraw when something visible changed.
    const key = [
      status.needsOutfit,
      status.recruit,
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
      this.quest?.name,
      this.quest?.objective,
    ].join('|');
    if (key === this.lastStatusKey) return;
    this.lastStatusKey = key;

    this.className.setText(`${status.className}  Lv ${status.level}`);
    this.goldText.setText(`${status.gold}`);
    this.bars.clear();
    glyph(this.bars, 'heart', MARGIN, HP_BAR_Y - 1, healthColour(status));
    glyph(this.bars, 'drop', MARGIN, RESOURCE_BAR_Y - 2, status.resourceColour);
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

    this.wheel.setVisible(!status.recruit);
    if (status.needsOutfit) {
      this.hint.setText(MOVE_KEYS.map(keyFor).join(' ') + '  Move').setAlpha(1);
      this.drawQuest('', 'Get dressed at the wardrobe');
      return;
    }
    if (status.recruit) {
      this.hint.setAlpha(0);
      this.drawQuest('', 'Find Rowan in the guild hall');
      return;
    }
    this.drawQuest(this.quest?.name ?? '', this.quest?.objective ?? '');
    if (this.quest && status.ability.locked) this.showFightingKeys();
    this.renderSlot(this.basicSlot, status.basic);
    this.renderSlot(this.abilitySlot, status.ability);
    this.renderSlot(this.potionSlot, {
      name: 'Health Potion',
      cooldown: 0,
      cost: 0,
      affordable: status.potions > 0,
      texture: TextureKey.Potion,
    });
    this.potionSlot.count.setText(`${status.potions}`);
    this.spellSlot.group.setVisible(Boolean(status.spell));
    if (status.spell) {
      this.renderSlot(this.spellSlot, status.spell);
      // A cyan frame while the Light Orb is out.
      if (status.spell.active) this.spellSlot.frame.setStrokeStyle(1, 0x9fe8ff);
    }
  }

  private createBossBar(): void {
    const width = 200;
    // Reuse the area title's space so the bar never covers the lower hunt lanes.
    const y = 21;
    this.bossName = this.add
      .text(0, -10, '', { ...TEXT.small, ...OUTLINE, color: '#e8c0ff' })
      .setOrigin(0.5, 0.5);
    const back = this.add.rectangle(0, -5, width + 10, 24, UI.ink, 0.94).setStrokeStyle(1, UI.trim);
    const caps = this.add.graphics();
    for (const side of [-1, 1]) diamond(caps, side * (width / 2 - 6), -10, 2, UI.gold);
    const empty = this.add.rectangle(0, 0, width, 4, 0x3a3046);
    this.bossBarFill = this.add.rectangle(-width / 2, 0, width, 4, 0xc15cff).setOrigin(0, 0.5);
    this.bossBar = this.add
      .container(GAME_WIDTH / 2, y, [back, caps, empty, this.bossBarFill, this.bossName])
      .setVisible(false);
  }

  private showBossBar(bar: BossBar | null): void {
    this.nameplate.setVisible(bar === null);
    this.bossBar.setVisible(bar !== null);
    if (!bar) return;
    this.bossName.setText(bar.name);
    this.bossBarFill.width = Math.max(0, Math.round(200 * bar.ratio));
  }

  private drawBar(y: number, height: number, ratio: number, colour: number): void {
    const width = Math.round(BAR_WIDTH * Phaser.Math.Clamp(ratio, 0, 1));
    this.bars
      .fillStyle(0x1a1420)
      .fillRect(BAR_LEFT - 1, y - 1, BAR_WIDTH + 2, height + 2)
      .fillStyle(0x3a3046)
      .fillRect(BAR_LEFT, y, BAR_WIDTH, height)
      .fillStyle(colour)
      .fillRect(BAR_LEFT, y, width, height);
    if (height > 2 && width > 0)
      this.bars.fillStyle(0xffffff, 0.33).fillRect(BAR_LEFT, y, width, 1);
  }

  /** Phaser gives a circle 100 sides. At this size 48 look the same and draw faster. */
  private disc(radius: number, colour: number, alpha = 1): Phaser.GameObjects.Arc {
    const disc = this.add.circle(0, 0, radius, colour, alpha);
    disc.iterations = 1 / 48;
    return disc;
  }

  /** A slot labelled with the key currently bound to `action` (kept up to date on remap). */
  private createSlot(x: number, y: number, action: Action): SlotView {
    const group = this.add.container(x, y);
    this.wheel.add(group);
    const rim = this.disc(SLOT_RADIUS + 2, 0x100f1d).setStrokeStyle(1, UI.trim);
    const frame = this.disc(SLOT_RADIUS, UI.inset).setStrokeStyle(1, UI.gold);
    const icon = this.add.image(0, -1, '__DEFAULT');
    const shade = this.add.graphics();
    const label = this.add
      .text(0, 16, keyFor(action), {
        ...TEXT.small,
        ...OUTLINE,
        color: css(UI.paper),
        backgroundColor: css(UI.ink),
        padding: { x: 2, y: 0 },
      })
      .setOrigin(0.5);
    const unsubscribe = settings.subscribe(() => label.setText(keyFor(action)));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);
    const count = this.add.text(8, 5, '', { ...TEXT.small, ...OUTLINE }).setOrigin(0.5);
    group.add([rim, frame, icon, shade, label, count]);
    return { group, frame, icon, shade, count, label };
  }

  private renderSlot(view: SlotView, slot: SlotStatus): void {
    const icon = slotIcon(slot.texture);
    if (view.icon.texture.key !== icon) view.icon.setTexture(icon);
    // The socket reserves its position. Show a key only when pressing it does something.
    view.label.setVisible(!slot.locked);
    if (slot.locked) {
      view.icon.setVisible(false);
      view.shade
        .clear()
        .fillStyle(UI.trim)
        .fillRect(-3, -6, 6, 6)
        .fillStyle(UI.inset)
        .fillRect(-2, -5, 4, 5)
        .fillStyle(UI.gold)
        .fillRect(-5, -1, 10, 7)
        .fillStyle(UI.ink)
        .fillRect(-1, 1, 2, 3);
      view.frame.setStrokeStyle(1, 0x4a4360);
      return;
    }
    view.icon.setVisible(true);
    view.shade.clear();
    if (slot.cooldown > 0) {
      const start = -Math.PI / 2;
      view.shade
        .fillStyle(0x060719, 0.72)
        .beginPath()
        .moveTo(0, 0)
        .arc(0, 0, SLOT_RADIUS - 1, start, start + slot.cooldown * Math.PI * 2, false)
        .closePath()
        .fillPath();
    }
    view.icon.setAlpha(slot.affordable ? 1 : 0.35);
    view.frame.setStrokeStyle(1, slot.cooldown === 0 && slot.affordable ? UI.gold : 0x8a7fa8);
  }

  private createControlsHint(): void {
    this.hint = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 9, '', {
        ...TEXT.small,
        ...OUTLINE,
        align: 'center',
        backgroundColor: css(UI.ink) + 'ea',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setAlpha(0);
  }

  /** Attack, dodge and bag, once, when the first job makes them useful. */
  private showFightingKeys(): void {
    if (this.hinted) return;
    this.hinted = true;
    this.hint
      .setText(
        `${keyFor('attack')}  Attack     ${keyFor('dodge')}  Dodge     ${keyFor('inventory')}  Bag`,
      )
      .setAlpha(1);
    this.tweens.add({ targets: this.hint, alpha: 0, delay: HINT_VISIBLE_MS, duration: 1000 });
  }

  /** Opens the pause menu. Menus that are already open handle Esc themselves. */
  private openPauseMenu(): void {
    if (!this.scene.isVisible()) return;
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

  /** A change shows in gold for a moment, so nothing else has to announce it. */
  private showQuest(tracker: QuestTracker | null): void {
    if (tracker && this.quest?.objective !== tracker.objective) {
      this.questObjective.setColor(css(UI.gold));
      this.questFlash?.remove();
      this.questFlash = this.time.delayedCall(1600, () => this.questObjective.setColor('#f2ead3'));
    }
    this.quest = tracker;
  }

  private drawQuest(name: string, objective: string): void {
    this.questName.setText(name);
    this.questObjective.setText(objective).setY(MARGIN + (name ? 39 : 28));
    this.questPlate.clear();
    if (!objective) return;
    const width = Math.ceil(Math.max(this.questName.width, this.questObjective.width)) + 10;
    const top = MARGIN + 25;
    const height = this.questObjective.y + Math.ceil(this.questObjective.height) + 3 - top;
    this.questPlate
      .fillStyle(UI.ink, 0.72)
      .fillRect(GAME_WIDTH - MARGIN + 5 - width, top, width, height);
  }

  /** Fades the area's name in and out when entering a map. */
  private showArea(name: string, map: string, region: string | null = null): void {
    // Keep the reveal and the ladder clear of the opening tutorial.
    this.hint.setVisible(map !== 'old-well');
    this.tweens.killTweensOf(this.nameplate);
    this.areaTitle.setText(name);
    this.regionTitle.setText(region ?? '').setVisible(region !== null);
    const r = Math.ceil(this.areaTitle.width / 2) + 16;
    const g = this.areaTrim.clear();
    g.fillStyle(UI.ink, 0.92)
      .fillRect(-r, -11, r * 2, 22)
      .fillStyle(UI.trim)
      .fillRect(-r + 4, -11, 2 * r - 8, 1)
      .fillRect(-r + 4, 10, 2 * r - 8, 1);
    for (const side of [-1, 1]) diamond(g, side * (r - 7), 0, 2, UI.gold);
    this.nameplate.setAlpha(0);
    this.tweens.chain({
      targets: this.nameplate,
      tweens: [
        { alpha: 1, duration: 400 },
        { alpha: 0, delay: region ? 3200 : 1400, duration: 600 },
      ],
    });
  }

  private showLevelUp(level: number): void {
    const message = `Level ${level}`;
    this.banner.setText(message).setColor(css(UI.gold)).setVisible(true).setScale(1.4);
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
  if (ratio > 0.5) return 0xe55064;
  if (ratio > 0.25) return UI.gold;
  return 0xd94f4f;
}
