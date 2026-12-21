import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../assets';
import { CLASSES } from '../data/classes';
import {
  describeBonus,
  EQUIP_SLOTS,
  getItem,
  isEquipment,
  type EquipSlot,
  type ItemDef,
} from '../data/items';
import { iconForItem } from '../entities/Pickup';
import type { Player } from '../entities/Player';
import { playSfx } from '../systems/audio';
import { InputMap, type Action } from '../systems/InputMap';
import { computeStats, type Stats } from '../systems/stats';
import {
  BRASS,
  diamond,
  frame,
  glyph,
  GOLD,
  LINE,
  MUTED,
  PaperDoll,
  TEXT_COLOUR,
} from '../ui/inventoryArt';
import { keyFor } from '../ui/keys';
import { bagStacks, COLUMNS, moveCursor, PAGE_SIZE, SLOT_COUNT, tryOn } from '../ui/loadout';
import { OUTLINE, TEXT } from '../ui/text';
import type { WorldScene } from './WorldScene';

const GOOD = '#87e8b5',
  BAD = '#ff9391';
const sockets = {
  weapon: { x: 158, y: 102, label: 'Weapon' },
  armour: { x: 321, y: 71, label: 'Armour' },
  accessory: { x: 321, y: 137, label: 'Accessory' },
};
const cell = (i: number) => ({ x: 368 + (i % COLUMNS) * 27, y: 74 + Math.floor(i / COLUMNS) * 27 });
const slotName = (item: ItemDef) =>
  isEquipment(item) ? sockets[item.slot].label : item.kind === 'key' ? 'Key item' : 'Material';

export class InventoryScene extends Phaser.Scene {
  private controls!: InputMap;
  private player!: Player;
  private model!: PaperDoll;
  private content!: Phaser.GameObjects.Container;
  private art!: Phaser.GameObjects.Graphics;
  private selected = 0;
  private page = 0;
  private bag: ReturnType<typeof bagStacks> = [];
  private message = '';

  constructor() {
    super('Inventory');
  }

  create() {
    this.player = (this.scene.get('World') as WorldScene).getPlayer();
    this.controls = new InputMap(this);
    this.selected = this.page = 0;
    this.message = '';
    this.bag = bagStacks(this.player.inventory.items);
    this.input.setDefaultCursor('default');
    frame(this);
    this.model = new PaperDoll(this, this.player.classDef.id);
    this.art = this.add.graphics();
    this.content = this.add.container(0, 0);
    this.bindPointer();
    // The developer menu can add gear while this scene is paused.
    const refresh = () => {
      this.bag = bagStacks(this.player.inventory.items);
      this.page = Math.min(this.page, this.pages - 1);
      this.selected = Math.min(this.selected, SLOT_COUNT + this.bag.length - 1);
      this.render();
    };
    this.events.on(Phaser.Scenes.Events.RESUME, refresh);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.events.off(Phaser.Scenes.Events.RESUME, refresh),
    );
    this.render();
  }

  override update() {
    this.controls.update();
    const pressed = (action: Action) => this.controls.justPressed(action);
    if (pressed('inventory') || pressed('pause')) {
      this.close();
      return;
    }
    const dx = Number(pressed('right')) - Number(pressed('left'));
    const dy = Number(pressed('down')) - Number(pressed('up'));
    if (dx || dy) this.select(moveCursor(this.selected, this.bag.length, dx, dy));
    // Pointer clicks act only on their own hit target, never the last highlighted item.
    if (
      pressed('confirm') ||
      pressed('interact') ||
      (pressed('attack') && !this.controls.mouseAimFor('attack'))
    )
      this.activate();
  }

  private bindPointer() {
    const zone = (x: number, y: number, w: number, h: number, click: () => void) => {
      const area = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
      area.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.leftButtonDown()) click();
      });
      return area;
    };
    EQUIP_SLOTS.forEach((slot, index) => {
      const { x, y } = sockets[slot];
      zone(x, y, 38, 40, () => {
        this.select(index);
        this.activate();
      }).on('pointerover', () => this.select(index));
    });
    for (let i = 0; i < PAGE_SIZE; i++) {
      const { x, y } = cell(i);
      const target = () => SLOT_COUNT + this.page * PAGE_SIZE + i;
      zone(x, y, 25, 25, () => {
        if (this.select(target())) this.activate();
      }).on('pointerover', () => this.select(target()));
    }
    zone(456, 20, 20, 20, () => this.close());
    zone(416, 212, 86, 26, () => this.activate());
    for (const dir of [-1, 1]) zone(438 + dir * 18, 48, 14, 16, () => this.changePage(dir));
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _objects: unknown[], _x: number, y: number) =>
      this.changePage(Math.sign(y)),
    );
  }

  private get pages() {
    return Math.max(1, Math.ceil(this.bag.length / PAGE_SIZE));
  }
  private changePage(dir: number) {
    if (this.pages > 1)
      this.select(SLOT_COUNT + Phaser.Math.Wrap(this.page + dir, 0, this.pages) * PAGE_SIZE);
  }

  private select(index: number) {
    if (index < 0 || index >= SLOT_COUNT + this.bag.length) return false;
    if (this.selected !== index) {
      this.selected = index;
      if (index >= SLOT_COUNT) this.page = Math.floor((index - SLOT_COUNT) / PAGE_SIZE);
      this.message = '';
      playSfx(this, SoundKey.UiMove, 0.2);
      this.render();
    }
    return true;
  }

  private replacement(slot: EquipSlot) {
    const inv = this.player.inventory;
    return this.bag.findIndex(({ id }) => {
      const item = getItem(id);
      return (
        isEquipment(item) &&
        item.slot === slot &&
        inv.canEquip(item).ok &&
        inv.equippedIn(slot)?.id !== id
      );
    });
  }

  private activate() {
    const slot = EQUIP_SLOTS[this.selected];
    if (slot) {
      const index = this.replacement(slot);
      if (index >= 0) this.select(SLOT_COUNT + index);
      return;
    }
    const stack = this.bag[this.selected - SLOT_COUNT];
    if (!stack) return;
    const item = getItem(stack.id);
    if (!isEquipment(item) || this.player.inventory.equippedIn(item.slot)?.id === stack.id) return;
    const result = this.player.equip(stack.id);
    if (!result.ok) {
      playSfx(this, SoundKey.NoMana, 0.3);
      this.message = result.reason;
    } else {
      this.bag = bagStacks(this.player.inventory.items);
      this.page = Math.min(this.page, this.pages - 1);
      this.selected = EQUIP_SLOTS.indexOf(item.slot);
      this.message = '';
      playSfx(this, SoundKey.UiConfirm, 0.4);
    }
    this.render();
    if (result.ok) this.model.celebrate();
  }

  private close() {
    (this.scene.get('World') as WorldScene).saveGame();
    this.scene.stop();
    this.scene.resume('World');
  }

  private render() {
    this.content.removeAll(true);
    this.art.clear();
    const inv = this.player.inventory;
    const slot = EQUIP_SLOTS[this.selected];
    const stack = this.bag[this.selected - SLOT_COUNT];
    const item = slot ? inv.equippedIn(slot) : getItem(stack.id);
    const proposed = tryOn(inv, stack?.id);
    this.model.dress(proposed ?? inv.equippedItems());
    this.header();
    this.stats(
      proposed ? computeStats(this.player.classDef, this.player.progression.level, proposed) : null,
    );
    this.equipment(proposed && item && isEquipment(item) ? item.slot : null);
    this.drawBag();
    this.details(item, slot, !!proposed);
  }

  private header() {
    const { classDef, progression, inventory } = this.player;
    this.label(19, 19, classDef.name, GOLD, 0, 13, true);
    this.label(87, 20, 'Lv. ' + progression.level, TEXT_COLOUR, 0, 9);
    this.label(240, 18, 'Inventory', GOLD, 0.5, 17, true);
    this.content.add(this.add.image(362, 20, TextureKey.Coin).setDisplaySize(13, 13));
    this.label(372, 20, String(inventory.gold), GOLD);
    this.content.add(this.add.image(418, 19, 'icon-potion').setDisplaySize(15, 15));
    this.label(429, 20, String(inventory.potions), TEXT_COLOUR);
    this.art.lineStyle(1, BRASS).strokeRect(448.5, 12.5, 15, 15);
    this.label(456, 19, '×', GOLD, 0.5, 13);
  }

  private stats(preview: Stats | null) {
    const { health, mana, progression: p, classDef, stats } = this.player;
    const delta = (y: number, n: number, unit = '') => {
      if (n) this.label(123, y, (n > 0 ? '+' : '') + n + unit, n > 0 ? GOOD : BAD, 1);
    };
    const bar = (
      y: number,
      name: string,
      icon: 'heart' | 'star' | 'drop',
      colour: number,
      ratio: number,
      value: string,
      change = 0,
    ) => {
      glyph(this.art, icon, 19, y - 4, colour);
      this.label(33, y, name);
      this.label(change ? 103 : 123, y, value, TEXT_COLOUR, 1);
      delta(y, change);
      this.art
        .fillStyle(0x070912)
        .fillRect(19, y + 8, 105, 7)
        .fillStyle(0x333249)
        .fillRect(20, y + 9, 103, 5);
      const width = Math.round(103 * ratio);
      if (width)
        this.art
          .fillStyle(colour)
          .fillRect(20, y + 9, width, 5)
          .fillStyle(0xffffff, 0.33)
          .fillRect(20, y + 9, width, 1)
          .fillStyle(0x000000, 0.2)
          .fillRect(20, y + 13, width, 1);
    };
    bar(
      48,
      'Health',
      'heart',
      0xe55064,
      health.ratio,
      health.current + ' / ' + health.max,
      preview ? preview.maxHp - stats.maxHp : 0,
    );
    bar(
      71,
      classDef.resource.name,
      'drop',
      classDef.resource.colour,
      mana.ratio,
      mana.current + ' / ' + mana.max,
      preview ? preview.maxResource - stats.maxResource : 0,
    );
    bar(94, 'XP', 'star', 0xe8ae51, p.ratio, p.isMaxLevel ? 'MAX' : p.xp + ' / ' + p.xpToNext);
    this.art.fillStyle(LINE).fillRect(19, 116, 105, 1);
    const lines = [
      ['Attack', 'attack', 'blade', 0xffbc71],
      ['Defence', 'defense', 'shield', 0x91cdef],
      ['Critical', 'critChance', 'crit', 0xf08c9f],
      ['Speed', 'moveSpeed', 'speed', 0x83dfb8],
    ] as const;
    lines.forEach(([label, key, icon, tint], i) => {
      const y = 126 + 15 * i,
        pct = key === 'critChance';
      const read = (s: Stats) => Math.round(s[key] * (pct ? 100 : 1));
      const change = preview ? read(preview) - read(stats) : 0;
      glyph(this.art, icon, 19, y - 4, tint);
      this.label(34, y, label, MUTED);
      this.label(change ? 96 : 123, y, read(stats) + (pct ? '%' : ''), TEXT_COLOUR, 1);
      delta(y, change, pct ? '%' : '');
    });
  }

  private box(x: number, y: number, size: number, focus: boolean, linked = false) {
    const g = this.art,
      edge = focus ? 0xffcf72 : linked ? 0x87e8b5 : 0x514962;
    const l = x - size / 2,
      t = y - size / 2;
    g.fillStyle(0x080813)
      .fillRect(l - 1, t - 1, size + 2, size + 3)
      .fillStyle(edge)
      .fillRect(l, t, size, size)
      .fillStyle(focus ? 0x503751 : linked ? 0x184044 : 0x232038)
      .fillRect(l + 1, t + 1, size - 2, size - 2)
      .fillStyle(0x000000, 0.23)
      .fillRect(l + 2, t + 2, size - 4, 2);
    if (focus || linked || size > 30)
      for (const sx of [-1, 1])
        for (const sy of [-1, 1]) {
          const cx = x + (sx * size) / 2,
            cy = y + (sy * size) / 2;
          g.fillStyle(focus ? 0xffebaa : linked ? 0x9fe9c9 : BRASS)
            .fillRect(cx - (sx > 0 ? 4 : 1), cy - 1, 5, 2)
            .fillRect(cx - 1, cy - (sy > 0 ? 4 : 1), 2, 5);
        }
  }
  private icon(item: ItemDef, x: number, y: number, small = false) {
    const { texture, tint } = iconForItem(item, small ? 'ground' : 'full');
    const image = this.add.image(x, y, texture).setTint(tint);
    this.content.add(image);
    return image;
  }

  private equipment(linked: EquipSlot | null) {
    EQUIP_SLOTS.forEach((slot, i) => {
      const { x, y, label } = sockets[slot];
      const item = this.player.inventory.equippedIn(slot);
      this.box(x, y, 36, i === this.selected, slot === linked);
      if (item) this.icon(item, x, y);
      else {
        this.art.lineStyle(2, 0x726789).strokeCircle(x, y + 3, 6);
        diamond(this.art, x, y - 5, 3, 0x9687b3);
      }
      this.label(
        x,
        y + 26,
        label,
        slot === linked ? GOOD : i === this.selected ? GOLD : TEXT_COLOUR,
        0.5,
        8,
        false,
        true,
      );
    });
    if (linked) {
      this.art.fillStyle(0x111424, 0.96).fillRect(216, 169, 48, 13);
      this.label(240, 175, 'Preview', GOOD, 0.5);
    }
  }

  private drawBag() {
    this.label(356, 48, 'Bag', GOLD, 0, 13, true);
    this.label(381, 49, String(this.player.inventory.items.length), MUTED);
    if (this.pages > 1) {
      this.label(420, 48, '‹', GOLD, 0.5, 14);
      this.label(438, 49, this.page + 1 + ' / ' + this.pages, TEXT_COLOUR, 0.5);
      this.label(456, 48, '›', GOLD, 0.5, 14);
    }
    for (let i = 0; i < PAGE_SIZE; i++) {
      const index = this.page * PAGE_SIZE + i;
      const { x, y } = cell(i);
      const stack = this.bag[index];
      this.box(x, y, 24, this.selected === SLOT_COUNT + index);
      if (!stack) {
        diamond(this.art, x, y, 1, 0x383450);
        continue;
      }
      const item = getItem(stack.id);
      const image = this.icon(item, x, y, true);
      if (isEquipment(item) && !this.player.inventory.canEquip(item).ok) image.setAlpha(0.47);
      if (stack.count > 1)
        this.label(x + 11, y + 7, String(stack.count), TEXT_COLOUR, 1, 8, false, true);
    }
  }

  private details(item: ItemDef | null, slot: EquipSlot | undefined, preview: boolean) {
    const inv = this.player.inventory;
    if (item) this.icon(item, 35, 212);
    else diamond(this.art, 35, 212, 4, BRASS);
    const usable = item && isEquipment(item) && inv.canEquip(item).ok;
    const kind = item ? slotName(item) : sockets[slot ?? 'accessory'].label;
    const compatible =
      item && isEquipment(item)
        ? (item.forClass ??
          (item.weaponType === 'bow' ? 'hunter' : item.weaponType === 'staff' ? 'arcanist' : null))
        : null;
    const type = kind + (compatible ? '  ·  ' + CLASSES[compatible].name : '');
    const canSwap = slot && this.replacement(slot) >= 0;
    const title = this.label(57, 204, item?.name ?? 'Empty slot', GOLD, 0, 12, true);
    if (title.width > 126) title.setScale(126 / title.width);
    this.label(57, 220, type, MUTED);
    this.art.fillStyle(LINE).fillRect(188, 196, 1, 32);
    const description = item?.description ?? 'Equip a ring, charm or other accessory here.';
    this.label(199, 197, description, TEXT_COLOUR).setOrigin(0).setWordWrapWidth(166);
    const bonuses =
      item && isEquipment(item)
        ? describeBonus(item.bonus)
            .map((b) => b.replace('mana/focus', this.player.classDef.resource.name))
            .join('   ')
        : '';
    const fallback = !item
      ? ''
      : isEquipment(item)
        ? 'No bonuses'
        : item.kind === 'key'
          ? 'Story item'
          : 'Loot';
    this.label(
      199,
      225,
      this.message || bonuses || fallback,
      this.message ? BAD : bonuses ? GOOD : MUTED,
    );
    let action = kind;
    if (canSwap) action = 'Compare';
    else if (preview) action = 'Equip';
    else if (usable) action = 'Equipped';
    else if (!item) action = 'Empty';
    else if (isEquipment(item)) action = 'Class locked';
    if (canSwap || preview) {
      this.art
        .fillStyle(0x544028)
        .fillRect(374, 201, 84, 22)
        .lineStyle(1, 0xf1ba67)
        .strokeRect(374.5, 201.5, 83, 21);
    }
    this.label(416, 211, action, canSwap || preview ? GOLD : usable ? GOOD : MUTED, 0.5, 10);
    const hint = (x: number, key: string, name: string) => {
      const keys = this.label(x, 250, key, GOLD);
      this.label(x + keys.width + 5, 250, name, MUTED);
    };
    hint(21, [keyFor('up'), keyFor('left'), keyFor('down'), keyFor('right')].join(' '), 'Select');
    hint(140, keyFor('confirm') + ' / Click', 'Choose');
    if (this.pages > 1) hint(279, 'Scroll', 'Bag page');
    else if (this.bag.length) hint(279, 'Hover', 'Inspect');
    else this.label(255, 250, 'Find gear in chests', MUTED);
    hint(386, keyFor('inventory') + ' / ' + keyFor('pause'), 'Close');
  }
  private label(
    x: number,
    y: number,
    value: string,
    colour = TEXT_COLOUR,
    anchor = 0,
    size = 8,
    title = false,
    outline = false,
  ) {
    const text = this.add
      .text(x, y, value, {
        ...(title ? TEXT.title : TEXT.small),
        ...(outline ? OUTLINE : {}),
        fontSize: size + 'px',
        color: colour,
      })
      .setOrigin(anchor, 0.5);
    this.content.add(text);
    return text;
  }
}
