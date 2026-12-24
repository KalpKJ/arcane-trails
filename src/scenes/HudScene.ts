import { UI, css } from '../data/visuals';
import { diamond, glyph } from '../ui/glyphs';
import { combatHint } from '../ui/combatHint';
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

/** The drawn ability symbols, by file name under assets/sprites/items. */
export const SLOT_ICON_ART = [
  'arcane-bolt',
  'fireball',
  'arrow',
  'piercing-arrow',
  'light-orb',
  'potion',
] as const;

/**
 * A slot shows the projectile it fires, and a projectile's texture is a few pixels of
 * generated art meant to be seen in flight. These are the drawn symbols that stand in
 * for them in the HUD; anything without one keeps the texture it asked for.
 */
const SLOT_ICONS: Record<string, string> = {
  [TextureKey.ArcaneBolt]: 'icon-arcane-bolt',
  [TextureKey.Fireball]: 'icon-fireball',
  [TextureKey.Arrow]: 'icon-arrow',
  [TextureKey.PiercingArrow]: 'icon-piercing-arrow',
  [TextureKey.LightOrb]: 'icon-light-orb',
  [TextureKey.Potion]: 'icon-potion',
};

const slotIcon = (texture: string): string => SLOT_ICONS[texture] ?? texture;
const HINT_VISIBLE_MS = 10000;

interface SlotView {
  group: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Arc;
  icon: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  shade: Phaser.GameObjects.Graphics;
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
  private wheel!: Phaser.GameObjects.Container;
  private bossBar!: Phaser.GameObjects.Container;
  private bossBarFill!: Phaser.GameObjects.Rectangle;
  private bossName!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private muteIcon!: Phaser.GameObjects.Text;
  private goldText!: Phaser.GameObjects.Text;
  private questName!: Phaser.GameObjects.Text;
  private questObjective!: Phaser.GameObjects.Text;
  private learned = false;
  private nameplate!: Phaser.GameObjects.Container;
  private areaTrim!: Phaser.GameObjects.Graphics;
  private areaTitle!: Phaser.GameObjects.Text;
  private toasts: Phaser.GameObjects.Text[] = [];
  private lastStatusKey = '';

  constructor() {
    super('Hud');
  }

  create(): void {
    this.controls = new InputMap(this);
    this.learned = false;
    this.lastStatusKey = '';
    this.toasts = [];

    panel(this, UI.gap, UI.gap, 122, 45);
    panel(this, GAME_WIDTH - 69, UI.gap, 65, 21);
    const coin = this.add.graphics();
    coin.fillStyle(0xb47532).fillRect(GAME_WIDTH - 59, 11, 7, 8);
    coin
      .fillStyle(0xffd563)
      .fillRect(GAME_WIDTH - 60, 12, 9, 5)
      .fillRect(GAME_WIDTH - 58, 10, 5, 9);
    coin.fillStyle(0xc1832f).fillRect(GAME_WIDTH - 57, 12, 3, 5);
    coin.fillStyle(0xfff2ba).fillRect(GAME_WIDTH - 58, 12, 2, 3);
    this.className = this.add.text(MARGIN, 6, '', {
      ...TEXT.title,
      fontSize: '12px',
      color: css(UI.gold),
    });
    this.bars = this.add.graphics();
    const valueStyle = { ...TEXT.small, ...OUTLINE };
    this.hpText = this.add.text(BAR_LEFT + BAR_WIDTH + 5, HP_BAR_Y - 2, '', valueStyle);
    this.resourceText = this.add.text(BAR_LEFT + BAR_WIDTH + 5, RESOURCE_BAR_Y - 3, '', valueStyle);

    this.hintMode = 'unstarted';
    this.wheel = this.add.container(GAME_WIDTH - 49, GAME_HEIGHT - 53);
    const ring = this.add.circle(0, 0, 29, UI.ink, 0.76).setStrokeStyle(1, UI.trim);
    const compass = this.add
      .rectangle(0, 0, 7, 7, 0x52382b)
      .setStrokeStyle(1, 0xffdb88)
      .setAngle(45);
    this.wheel.add([ring, compass, this.add.circle(0, 0, 1.5, 0xffedc0)]);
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
    this.questName = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN + 28, '', {
        ...TEXT.small,
        ...OUTLINE,
        color: css(UI.gold),
      })
      .setOrigin(1, 0);
    this.questObjective = this.add
      .text(GAME_WIDTH - MARGIN, MARGIN + 39, '', {
        ...TEXT.small,
        ...OUTLINE,
        align: 'right',
        wordWrap: { width: 140 },
      })
      .setOrigin(1, 0);
    this.areaTrim = this.add.graphics();
    this.areaTitle = this.add.text(0, -1, '', { ...TEXT.title, fontSize: '14px' }).setOrigin(0.5);
    this.nameplate = this.add
      .container(GAME_WIDTH / 2, 20, [this.areaTrim, this.areaTitle])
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
    this.wheel.setAlpha(this.scene.isActive('Dialogue') ? 0 : 1);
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
    ].join('|');
    const newlyLearned = !this.learned && !status.ability.locked;
    this.learned = !status.ability.locked;
    if (newlyLearned) this.showFullHint();
    // The first status says where in the game we are: a locked ability slot means the trial
    // contract has not been turned in, so this is still the opening.
    if (this.hintMode === 'unstarted' && !status.recruit) {
      if (status.ability.locked) this.beginOpening(this.lastStatusKey !== '');
      else this.showFullHint();
    }
    if (key === this.lastStatusKey) return;
    this.lastStatusKey = key;

    this.className.setText(`${status.className}  Lv ${status.level}`);
    this.goldText.setText(`${status.gold} gold`);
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
      this.hint
        .setText(
          `${keyFor('up')} ${keyFor('left')} ${keyFor('down')} ${keyFor('right')}  Walk to the wardrobe to get dressed`,
        )
        .setAlpha(1);
      return;
    }
    if (status.recruit) {
      this.hint
        .setText(`${keyFor('interact')} to enter doors and talk  •  Rowan is in the big hall`)
        .setAlpha(1);
      return;
    }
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

  /** A slot labelled with the key currently bound to `action` (kept up to date on remap). */
  private createSlot(x: number, y: number, action: Action): SlotView {
    const group = this.add.container(x, y);
    this.wheel.add(group);
    const rim = this.add.circle(0, 0, SLOT_RADIUS + 2, 0x100f1d).setStrokeStyle(1, UI.trim);
    const frame = this.add.circle(0, 0, SLOT_RADIUS, UI.inset).setStrokeStyle(1, UI.gold);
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
    const cost = this.add
      .text(13, 6, '', { ...TEXT.small, ...OUTLINE, color: '#bfe7ff' })
      .setOrigin(1, 0.5);
    group.add([rim, frame, icon, shade, label, cost]);
    return { group, frame, icon, shade, cost, label };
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
      view.cost.setText('');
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
    view.cost.setText(slot.cost > 0 ? String(slot.cost) : '');
  }

  private createControlsHint(): void {
    this.hint = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 9, '', {
        ...TEXT.small,
        ...OUTLINE,
        align: 'center',
        backgroundColor: css(UI.ink) + 'ea',
        padding: { x: 6, y: 3 },
        lineSpacing: 2,
      })
      .setOrigin(0.5, 1);
  }

  /**
   * The opening lesson, one key at a time. Teach movement and dodge first and
   * nothing else; the combat keys only arrive with the contract that needs them.
   */
  private beginOpening(alreadyMoved: boolean): void {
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
    if (alreadyMoved) this.opening.shift();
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
    this.tweens.killTweensOf(this.hint);
    this.hint.setText(combatHint(this.learned)).setAlpha(1);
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
    this.tweens.killTweensOf(this.nameplate);
    this.areaTitle.setText(name);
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
        { alpha: 0, delay: 1400, duration: 600 },
      ],
    });
  }

  private showLevelUp(level: number): void {
    const message = `Level ${level}!`;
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
