import { diamond, glyph } from '../ui/glyphs';
import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../assets';
import { CLASSES } from '../data/classes';
import {
  describeBonus,
  describeRemedy,
  EQUIP_SLOTS,
  getItem,
  isEquipment,
  isRemedy,
  type EquipSlot,
  type ItemDef,
} from '../data/items';
import { iconForItem } from '../entities/Pickup';
import type { Player } from '../entities/Player';
import { playSfx } from '../systems/audio';
import { InputMap, type Action } from '../systems/InputMap';
import type { Stats } from '../systems/stats';
import { BRASS, frame, GOLD, LINE, MUTED, PaperDoll, TEXT_COLOUR } from '../ui/inventoryArt';
import { keyFor } from '../ui/keys';
import {
  groupBag,
  sectionName,
  SECTIONS,
  type Section,
  COLUMNS,
  moveCursor,
  PAGE_SIZE,
  SLOT_COUNT,
  tryOn,
} from '../ui/loadout';
import { OUTLINE, TEXT } from '../ui/text';
import type { WorldScene } from './WorldScene';

const GOOD = '#87e8b5',
  BAD = '#ff9391';
const sockets: Record<EquipSlot, { x: number; y: number; label: string }> = {
  weapon: { x: 165, y: 51, label: 'Weapon' },
  necklace: { x: 165, y: 87, label: 'Necklace' },
  gloves: { x: 165, y: 123, label: 'Gloves' },
  ring: { x: 165, y: 159, label: 'Ring' },
  head: { x: 315, y: 51, label: 'Helm / Hood' },
  armour: { x: 315, y: 87, label: 'Torso' },
  pants: { x: 315, y: 123, label: 'Pants' },
  boots: { x: 315, y: 159, label: 'Boots' },
};
const cell = (i: number) => ({ x: 377 + (i % COLUMNS) * 31, y: 94 + Math.floor(i / COLUMNS) * 31 });
const tabs = ['Gear', 'Loot', 'Quest'];
const slotName = (item: ItemDef) =>
  isEquipment(item)
    ? sockets[item.slot].label
    : item.kind === 'key'
      ? 'Key item'
      : item.kind === 'remedy'
        ? 'Remedy'
        : 'Material';

export class InventoryScene extends Phaser.Scene {
  private controls!: InputMap;
  private player!: Player;
  private model!: PaperDoll;
  private content!: Phaser.GameObjects.Container;
  private art!: Phaser.GameObjects.Graphics;
  private selected = 0;
  private section: Section = 'weapon';
  private lastGear: EquipSlot = 'weapon';
  private groups!: ReturnType<typeof groupBag>;
  private cells: Phaser.GameObjects.Zone[] = [];
  private get bag() {
    return this.groups.get(this.section) ?? [];
  }
  private message = '';

  constructor() {
    super('Inventory');
  }

  create() {
    this.player = (this.scene.get('World') as WorldScene).getPlayer();
    this.controls = new InputMap(this);
    this.lastGear = 'weapon';
    this.cells = [];
    this.input.setDefaultCursor('default');
    frame(this);
    this.model = new PaperDoll(this, this.player.classDef.id);
    this.art = this.add.graphics();
    this.content = this.add.container(0, 0);
    this.bindPointer();
    // The developer menu can add items while this scene is paused.
    this.events.on(Phaser.Scenes.Events.RESUME, this.refresh, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.events.off(Phaser.Scenes.Events.RESUME, this.refresh, this),
    );
    this.groups = groupBag(this.player.inventory.items);
    this.showSection(SECTIONS.find((s) => this.groups.has(s)) ?? 'weapon');
  }
  private refresh() {
    this.groups = groupBag(this.player.inventory.items);
    this.showSection(this.section);
  }
  private showSection(section: Section) {
    if (section !== 'material' && section !== 'key') this.lastGear = section;
    this.section = section;
    this.cells.forEach((zone, index) => {
      if (index < this.bag.length) zone.setInteractive();
      else zone.disableInteractive();
    });
    if (this.section === 'material' || this.section === 'key')
      this.selected = this.bag.length ? SLOT_COUNT : -1;
    else this.selected = EQUIP_SLOTS.indexOf(this.section);
    this.message = '';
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
    if (pressed('potion')) this.cycle(-1);
    else if (pressed('ability1') && !this.controls.mouseAimFor('ability1')) this.cycle(1);
    else if (dx || dy)
      this.select(
        this.selected < 0
          ? EQUIP_SLOTS.indexOf(this.lastGear)
          : moveCursor(this.selected, this.bag.length, dx, dy, this.lastGear),
      );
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
      zone(x, y + 4, 54, 35, () => this.select(index));
    });
    for (let i = 0; i < PAGE_SIZE; i++) {
      const { x, y } = cell(i);
      const target = SLOT_COUNT + i;
      this.cells.push(
        zone(x, y, 28, 28, () => {
          if (this.select(target)) this.activate();
        }).on('pointerover', () => this.select(target)),
      );
    }
    zone(456, 20, 20, 20, () => this.close());
    zone(416, 212, 86, 26, () => this.activate());
    tabs.forEach((_, i) =>
      zone(371 + i * 37, 48, 35, 18, () =>
        this.openSection(i === 0 ? this.lastGear : i === 1 ? 'material' : 'key'),
      ),
    );
    for (const dir of [-1, 1]) zone(408 + dir * 46, 68, 18, 18, () => this.cycle(dir));
    this.input.on(
      'wheel',
      (_p: Phaser.Input.Pointer, _objects: unknown[], _x: number, y: number) => {
        if (y) this.cycle(Math.sign(y));
      },
    );
  }
  private cycle(direction: number) {
    const next = Phaser.Math.Wrap(SECTIONS.indexOf(this.section) + direction, 0, SECTIONS.length);
    this.openSection(SECTIONS[next]);
  }
  private openSection(section: Section) {
    playSfx(this, SoundKey.UiMove, 0.2);
    this.showSection(section);
  }
  private select(index: number) {
    if (index < 0 || index >= SLOT_COUNT + this.bag.length) return false;
    if (index === this.selected) return true;
    if (index < SLOT_COUNT) this.openSection(EQUIP_SLOTS[index]);
    else {
      this.selected = index;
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
    if (isRemedy(item)) {
      const refusal = this.player.useRemedy(stack.id);
      if (refusal) {
        playSfx(this, SoundKey.NoMana, 0.3);
        this.message = refusal;
        this.render();
      } else this.refresh();
      return;
    }
    if (!isEquipment(item) || this.player.inventory.equippedIn(item.slot)?.id === stack.id) return;
    const result = this.player.equip(stack.id);
    if (!result.ok) {
      playSfx(this, SoundKey.NoMana, 0.3);
      this.message = result.reason;
      this.render();
      return;
    }
    playSfx(this, SoundKey.UiConfirm, 0.4);
    this.refresh();
    this.model.celebrate();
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
    const item = slot ? inv.equippedIn(slot) : stack ? getItem(stack.id) : null;
    const proposed = tryOn(inv, stack?.id);
    this.model.dress(proposed ?? inv.equippedItems());
    this.header();
    this.stats(proposed ? this.player.statsWith(proposed) : null);
    this.equipment(proposed && item && isEquipment(item) ? item.slot : null);
    this.drawBag();
    if (this.selected < 0) {
      this.label(
        240,
        211,
        this.section === 'key' ? 'No quest items yet.' : 'No materials yet.',
        MUTED,
        0.5,
      );
    } else this.details(item, slot, !!proposed);
    this.hints();
  }

  private header() {
    const { classDef, progression, inventory } = this.player;
    this.label(19, 19, classDef.name, GOLD, 0, 13, true);
    this.label(87, 20, 'Lv. ' + progression.level, TEXT_COLOUR, 0, 9);
    this.label(240, 18, 'Inventory', GOLD, 0.5, 15, true);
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
    const g = this.art;
    const l = x - size / 2,
      t = y - size / 2;
    g.fillStyle(focus ? 0x363044 : linked ? 0x173130 : 0x181b2a)
      .fillRect(l, t, size, size)
      .lineStyle(1, focus ? 0xe8c46a : linked ? 0x87e8b5 : 0x504963)
      .strokeRect(l + 0.5, t + 0.5, size - 1, size - 1);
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
      this.box(x, y, 23, i === this.selected, slot === linked);
      if (item) this.icon(item, x, y, true);
      else diamond(this.art, x, y, 2, 0x736981);
      this.label(
        x,
        y + 16,
        label,
        slot === linked ? GOOD : i === this.selected ? GOLD : MUTED,
        0.5,
      );
      if (this.groups.has(slot)) diamond(this.art, x + 16, y, 1, BRASS);
    });
    if (linked) this.label(240, 162, 'Preview', GOOD, 0.5);
  }

  private drawBag() {
    const active = this.section === 'material' ? 1 : this.section === 'key' ? 2 : 0;
    tabs.forEach((name, i) => {
      const x = 371 + 37 * i;
      this.label(x, 48, name, i === active ? GOLD : MUTED, 0.5, 9);
      if (i === active) this.art.fillStyle(BRASS).fillRect(x - 13, 56, 26, 1);
    });
    this.label(362, 67, '‹', GOLD, 0.5, 14);
    this.label(408, 68, sectionName[this.section], TEXT_COLOUR, 0.5);
    this.label(454, 67, '›', GOLD, 0.5, 14);
    if (!this.bag.length) {
      this.label(408, 119, active === 0 ? 'No spare gear' : 'Nothing here yet', MUTED, 0.5);
      return;
    }
    this.bag.forEach(({ id, count }, index) => {
      const { x, y } = cell(index);
      this.box(x, y, 28, this.selected === SLOT_COUNT + index);
      const item = getItem(id);
      const image = this.icon(item, x, y, true);
      if (isEquipment(item) && !this.player.inventory.canEquip(item).ok) image.setAlpha(0.5);
      if (count > 1) this.label(x + 12, y + 8, String(count), TEXT_COLOUR, 1, 8, false, true);
    });
  }

  private details(item: ItemDef | null, slot: EquipSlot | undefined, preview: boolean) {
    const inv = this.player.inventory;
    if (item) this.icon(item, 35, 212);
    else diamond(this.art, 35, 212, 4, BRASS);
    const usable = item && isEquipment(item) && inv.canEquip(item).ok;
    const kind = item ? slotName(item) : sockets[slot ?? 'weapon'].label;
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
    const description = item?.description ?? 'Select a matching item to equip it here.';
    this.label(199, 197, description, TEXT_COLOUR).setOrigin(0).setWordWrapWidth(166);
    const bonuses =
      item && isEquipment(item)
        ? describeBonus(item.bonus)
            .map((b) => b.replace('mana/focus', this.player.classDef.resource.name))
            .join('   ')
        : item && isRemedy(item)
          ? describeRemedy(item.effect)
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
    const drinkable = item && isRemedy(item);
    if (canSwap) action = 'Compare';
    else if (drinkable) action = 'Use';
    else if (preview) action = 'Equip';
    else if (usable) action = 'Equipped';
    else if (!item) action = 'Empty';
    else if (isEquipment(item)) action = 'Class locked';
    const live = canSwap || preview || drinkable;
    if (live) {
      this.art
        .fillStyle(0x544028)
        .fillRect(374, 201, 84, 22)
        .lineStyle(1, 0xf1ba67)
        .strokeRect(374.5, 201.5, 83, 21);
    }
    this.label(416, 211, action, live ? GOLD : usable ? GOOD : MUTED, 0.5, 10);
  }
  private hints() {
    const hint = (x: number, key: string, name: string) => {
      const keys = this.label(x, 250, key, GOLD);
      this.label(x + keys.width + 5, 250, name, MUTED);
    };
    hint(21, [keyFor('up'), keyFor('left'), keyFor('down'), keyFor('right')].join(' '), 'Select');
    hint(140, keyFor('confirm') + ' / Click', 'Choose');
    hint(259, keyFor('potion') + ' / ' + keyFor('ability1') + ' / Scroll', 'Section');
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
