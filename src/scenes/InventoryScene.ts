import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import {
  describeBonus,
  EQUIP_SLOTS,
  getItem,
  type EquipSlot,
  type ItemDef,
  type ItemId,
} from '../data/items';
import { iconForItem } from '../entities/Pickup';
import type { Player } from '../entities/Player';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { computeStats, type Stats } from '../systems/stats';
import { OUTLINE, TEXT } from '../ui/text';
import type { WorldScene } from './WorldScene';
import { panel } from '../ui/panel';

const LEFT = 16;
const RIGHT = 252;
const ROW_HEIGHT = 14;
const EQUIPPED_TOP = 48;
const BAG_TOP = EQUIPPED_TOP + 3 * ROW_HEIGHT + 22;
const BAG_VISIBLE_ROWS = 9;
const LIST_WIDTH = 220;

const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Weapon',
  armour: 'Armour',
  accessory: 'Accessory',
};

type Row =
  { kind: 'equipped'; slot: EquipSlot; item: ItemDef | null } | { kind: 'bag'; id: ItemId };

const GOOD = '#8fe07a';
const BAD = '#ff7a7a';
const MUTED = '#9a90b0';

/** Pause-screen inventory: see equipped gear and the bag, compare stats and equip items. */
export class InventoryScene extends Phaser.Scene {
  private controls!: InputMap;
  private player!: Player;
  private content!: Phaser.GameObjects.Container;
  private selected = 0;
  private bagScroll = 0;
  private message = '';

  constructor() {
    super('Inventory');
  }

  create(): void {
    this.player = (this.scene.get('World') as WorldScene).getPlayer();
    this.controls = new InputMap(this);
    this.selected = 0;
    this.bagScroll = 0;
    this.message = '';
    this.input.setDefaultCursor('default');

    panel(this, 1, 1, GAME_WIDTH - 2, GAME_HEIGHT - 2, 0.97);
    this.add.rectangle(RIGHT - 10, 30, 1, GAME_HEIGHT - 56, 0x5a5070).setOrigin(0);
    this.add.text(LEFT, 10, 'Inventory', { ...TEXT.title, ...OUTLINE, color: '#e8c46a' });
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 14, 'W/S select   Enter or click equip   I/Esc close', {
        ...TEXT.small,
        color: MUTED,
      })
      .setOrigin(0.5, 0);
    this.content = this.add.container(0, 0);

    // Start on the first bag item if there is one, since that's what can be equipped.
    if (this.player.inventory.items.length > 0) this.selected = EQUIP_SLOTS.length;
    this.render();
  }

  override update(): void {
    this.controls.update();
    if (this.controls.justPressed('inventory') || this.controls.justPressed('pause')) {
      this.close();
      return;
    }
    if (this.controls.justPressed('up')) this.moveSelection(-1);
    if (this.controls.justPressed('down')) this.moveSelection(1);
    if (
      this.controls.justPressed('confirm') ||
      this.controls.justPressed('interact') ||
      this.controls.justPressed('attack')
    ) {
      this.equipSelected();
    }
  }

  private rows(): Row[] {
    const inventory = this.player.inventory;
    return [
      ...EQUIP_SLOTS.map((slot): Row => ({
        kind: 'equipped',
        slot,
        item: inventory.equippedIn(slot),
      })),
      ...inventory.items.map((id): Row => ({ kind: 'bag', id })),
    ];
  }

  private moveSelection(step: number): void {
    const count = this.rows().length;
    this.select(Phaser.Math.Wrap(this.selected + step, 0, count));
  }

  private select(index: number): void {
    if (index === this.selected) return;
    this.selected = index;
    this.message = '';
    playSfx(this, SoundKey.UiMove, 0.25);
    this.render();
  }

  private equipSelected(): void {
    const row = this.rows()[this.selected];
    if (!row || row.kind !== 'bag') return;
    const result = this.player.equip(row.id);
    if (result.ok) {
      playSfx(this, SoundKey.UiConfirm, 0.35);
      this.message = '';
      // Keep the cursor on the slot that changed so the result is visible.
      this.selected = EQUIP_SLOTS.indexOf(getItem(row.id).slot);
    } else {
      playSfx(this, SoundKey.NoMana, 0.3);
      this.message = result.reason;
    }
    this.render();
  }

  private close(): void {
    this.scene.stop();
    this.scene.resume('World');
    (this.scene.get('World') as WorldScene).saveGame();
  }

  // --- Drawing --------------------------------------------------------------------------------

  private render(): void {
    this.content.removeAll(true);
    const rows = this.rows();
    this.selected = Phaser.Math.Clamp(this.selected, 0, rows.length - 1);
    this.keepSelectionVisible();

    this.text(GAME_WIDTH - LEFT, 14, `${this.player.inventory.gold} gold`, '#ffd75e').setOrigin(
      1,
      0,
    );
    this.text(LEFT, EQUIPPED_TOP - 14, 'Equipped', MUTED);
    this.text(LEFT, BAG_TOP - 14, `Bag (${this.player.inventory.items.length})`, MUTED);

    rows.forEach((row, index) => {
      const y = this.rowY(row, index);
      if (y === null) return;
      this.drawRow(row, index, y);
    });
    if (this.player.inventory.items.length === 0) {
      this.text(LEFT + 4, BAG_TOP, 'Empty - defeat enemies and open chests', MUTED);
    }

    this.drawDetails(rows[this.selected]);
  }

  /** Screen y for a row, or null when a bag row is scrolled out of view. */
  private rowY(row: Row, index: number): number | null {
    if (row.kind === 'equipped') return EQUIPPED_TOP + index * ROW_HEIGHT;
    const bagIndex = index - EQUIP_SLOTS.length - this.bagScroll;
    if (bagIndex < 0 || bagIndex >= BAG_VISIBLE_ROWS) return null;
    return BAG_TOP + bagIndex * ROW_HEIGHT;
  }

  private keepSelectionVisible(): void {
    const bagIndex = this.selected - EQUIP_SLOTS.length;
    if (bagIndex < 0) return;
    if (bagIndex < this.bagScroll) this.bagScroll = bagIndex;
    if (bagIndex >= this.bagScroll + BAG_VISIBLE_ROWS) {
      this.bagScroll = bagIndex - BAG_VISIBLE_ROWS + 1;
    }
  }

  private drawRow(row: Row, index: number, y: number): void {
    const active = index === this.selected;
    const item = row.kind === 'bag' ? getItem(row.id) : row.item;

    const hitArea = this.add
      .rectangle(
        LEFT - 4,
        y - 2,
        LIST_WIDTH,
        ROW_HEIGHT,
        active ? 0x3a3050 : 0x000000,
        active ? 1 : 0.001,
      )
      .setOrigin(0)
      .setInteractive({ useHandCursor: row.kind === 'bag' });
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.select(index));
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.select(index);
      this.equipSelected();
    });
    this.content.add(hitArea);

    let x = LEFT;
    if (row.kind === 'equipped') {
      this.text(x, y, SLOT_LABELS[row.slot], MUTED);
      x += 76;
    }
    if (item) {
      const icon = iconForItem(item);
      this.content.add(this.add.image(x + 5, y + 4, icon.texture).setTint(icon.tint));
      const usable = this.player.inventory.canEquip(item).ok;
      this.text(x + 14, y, item.name, usable ? '#f2ead3' : MUTED);
    } else {
      this.text(x, y, '-', MUTED);
    }
  }

  private drawDetails(row: Row | undefined): void {
    const item = !row ? null : row.kind === 'bag' ? getItem(row.id) : row.item;
    let y = 24;

    if (item) {
      this.text(RIGHT, y, item.name, '#f2ead3');
      y += 12;
      const kind = item.weaponType
        ? `${SLOT_LABELS[item.slot]} (${item.weaponType})`
        : SLOT_LABELS[item.slot];
      this.text(RIGHT, y, kind, MUTED);
      y += 14;
      const description = this.text(RIGHT, y, item.description, '#d8d0e8');
      description.setWordWrapWidth(GAME_WIDTH - RIGHT - 12);
      y += description.height + 6;
      const bonuses = describeBonus(item.bonus);
      for (const line of bonuses.length > 0 ? bonuses : ['No bonuses']) {
        this.text(RIGHT, y, line, bonuses.length > 0 ? GOOD : MUTED);
        y += 11;
      }
      const check = this.player.inventory.canEquip(item);
      if (!check.ok) {
        y += 2;
        this.text(RIGHT, y, check.reason, BAD).setWordWrapWidth(GAME_WIDTH - RIGHT - 12);
        y += 11;
      }
    }

    if (this.message) {
      this.text(RIGHT, y + 4, this.message, BAD).setWordWrapWidth(GAME_WIDTH - RIGHT - 12);
    }

    // Stats, with a preview of what equipping the selected bag item would change.
    const preview = row?.kind === 'bag' ? this.previewStats(row.id) : null;
    this.drawStats(this.player.stats, preview, GAME_HEIGHT - 100);
  }

  private previewStats(id: ItemId): Stats | null {
    const inventory = this.player.inventory;
    if (!inventory.canEquip(id).ok) return null;
    const candidate = getItem(id);
    const equipped = inventory.equippedItems().filter((item) => item.slot !== candidate.slot);
    return computeStats(this.player.classDef, this.player.progression.level, [
      ...equipped,
      candidate,
    ]);
  }

  private drawStats(current: Readonly<Stats>, preview: Stats | null, top: number): void {
    const { classDef, progression } = this.player;
    this.text(RIGHT, top, `${classDef.name} - level ${progression.level}`, MUTED);
    const pct = (n: number) => `${Math.round(n * 100)}%`;
    const lines: [string, (s: Stats) => number, (n: number) => string][] = [
      ['Max HP', (s) => s.maxHp, String],
      [`Max ${classDef.resource.name}`, (s) => s.maxResource, String],
      ['Attack', (s) => s.attack, (n) => `+${n}`],
      ['Defence', (s) => s.defense, String],
      ['Crit', (s) => s.critChance, pct],
      ['Speed', (s) => s.moveSpeed, (n) => String(Math.round(n))],
    ];
    lines.forEach(([label, pick, format], i) => {
      const y = top + 14 + i * 11;
      this.text(RIGHT, y, label, '#d8d0e8');
      const now = pick(current);
      this.text(RIGHT + 96, y, format(now), '#f2ead3');
      if (preview) {
        const next = pick(preview);
        if (Math.abs(next - now) > 1e-6) {
          this.text(RIGHT + 136, y, `> ${format(next)}`, next > now ? GOOD : BAD);
        }
      }
    });
  }

  private text(x: number, y: number, value: string, color: string): Phaser.GameObjects.Text {
    const text = this.add.text(x, y, value, { ...TEXT.small, color });
    this.content.add(text);
    return text;
  }
}
