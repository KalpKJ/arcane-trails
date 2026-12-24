import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import {
  describeBonus,
  describeRemedy,
  getItem,
  isEquipment,
  isRemedy,
  type ItemId,
} from '../data/items';
import { POTION_PRICE, sellPrice, SHOPS, type ShopDef, type ShopId } from '../data/npcs';
import { MAX_POTIONS } from '../systems/Inventory';
import { iconForItem } from '../entities/Pickup';
import type { Player } from '../entities/Player';
import { GameState } from '../state/GameState';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { OUTLINE, TEXT } from '../ui/text';
import type { WorldScene } from './WorldScene';
import { windowPanel } from '../ui/panel';

type Tab = 'buy' | 'sell';

/** 'potion' is the health potion, which is a counter rather than a bag item. */
interface Row {
  id: ItemId | 'potion';
  price: number;
  /** Copies still on the shelf. Undefined means there is always another. */
  left?: number;
}

const LEFT = 16;
const RIGHT = 262;
const LIST_TOP = 52;
const ROW_HEIGHT = 14;
const VISIBLE_ROWS = 11;
const LIST_WIDTH = 230;
const GOOD = '#8fe07a';
const BAD = '#ff7a7a';
const MUTED = '#9a90b0';

/**
 * A shop counter. Tobin sells equipment and buys things back at half price; Elin only sells,
 * and only what she has picked.
 */
export class ShopScene extends Phaser.Scene {
  private controls!: InputMap;
  private player!: Player;
  private world!: WorldScene;
  private state!: GameState;
  private shop!: ShopDef;
  private content!: Phaser.GameObjects.Container;
  private tab: Tab = 'buy';
  private selected = 0;
  private scroll = 0;
  private message = '';
  private messageColour = GOOD;

  constructor() {
    super('Shop');
  }

  create({ shop }: { shop: ShopId }): void {
    this.shop = SHOPS[shop];
    this.state = GameState.get(this.game);
    this.world = this.scene.get('World') as WorldScene;
    this.player = this.world.getPlayer();
    this.controls = new InputMap(this);
    this.tab = 'buy';
    this.selected = 0;
    this.scroll = 0;
    this.message = '';
    this.input.setDefaultCursor('default');

    windowPanel(this, 0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.add.rectangle(RIGHT - 10, 30, 1, GAME_HEIGHT - 56, 0x5a5070).setOrigin(0);
    this.add.text(LEFT, 10, this.shop.title, { ...TEXT.title, ...OUTLINE, color: '#e8c46a' });
    this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT - 14,
        this.shop.general
          ? 'A/D buy or sell   W/S select   Enter buy/sell   Esc leave'
          : 'W/S select   Enter buy   Esc leave',
        {
          ...TEXT.small,
          color: MUTED,
        },
      )
      .setOrigin(0.5, 0);
    this.content = this.add.container(0, 0);
    this.render();
  }

  override update(): void {
    this.controls.update();
    if (this.controls.justPressed('pause') || this.controls.justPressed('inventory')) {
      this.close();
      return;
    }
    if (
      this.shop.general &&
      (this.controls.justPressed('left') || this.controls.justPressed('right'))
    ) {
      this.switchTab(this.tab === 'buy' ? 'sell' : 'buy');
    }
    if (this.controls.justPressed('up')) this.select(this.selected - 1);
    if (this.controls.justPressed('down')) this.select(this.selected + 1);
    if (this.controls.justPressed('confirm') || this.controls.justPressed('interact')) {
      this.trade();
    }
  }

  private rows(): Row[] {
    if (this.tab === 'sell')
      // Story items are never for sale.
      return this.player.inventory.items
        .filter((id) => getItem(id).kind !== 'key')
        .map((id) => ({ id, price: sellPrice(id) }));
    const { quests, shelf } = this.state;
    const stock = this.shop.stock
      .filter(({ after }) => !after || quests.status(after) === 'complete')
      .map(({ id, price, limit }) => ({
        id,
        price,
        left: limit === undefined ? undefined : Math.max(0, limit - (shelf[id] ?? 0)),
      }));
    return this.shop.general ? [{ id: 'potion', price: POTION_PRICE }, ...stock] : stock;
  }

  private switchTab(tab: Tab): void {
    this.tab = tab;
    this.selected = 0;
    this.scroll = 0;
    this.message = '';
    playSfx(this, SoundKey.UiMove, 0.25);
    this.render();
  }

  private select(index: number): void {
    const count = this.rows().length;
    if (count === 0) return;
    const next = Phaser.Math.Wrap(index, 0, count);
    if (next === this.selected) return;
    this.selected = next;
    this.message = '';
    playSfx(this, SoundKey.UiMove, 0.25);
    this.render();
  }

  private trade(): void {
    const row = this.rows()[this.selected];
    if (!row) return;
    const inventory = this.player.inventory;
    if (row.id === 'potion') {
      this.buyPotion(row.price);
      return;
    }
    const item = getItem(row.id);

    if (this.tab === 'buy') {
      if (row.left === 0) {
        this.feedback('None left. She picks more while you are out on the trails.', BAD);
        return;
      }
      if (!inventory.spendGold(row.price)) {
        this.feedback(`You need ${row.price - inventory.gold} more gold`, BAD);
        return;
      }
      inventory.add(row.id);
      if (row.left !== undefined) this.state.shelf[row.id] = (this.state.shelf[row.id] ?? 0) + 1;
      const next = isRemedy(item) ? 'It is in your bag, under Loot.' : 'Press I to equip it.';
      this.feedback(`Bought ${item.name}. ${next}`, GOOD);
    } else {
      if (inventory.count(row.id) <= this.state.quests.promised(row.id)) {
        this.feedback('You have promised these to someone.', BAD);
        return;
      }
      if (!inventory.remove(row.id)) return;
      inventory.addGold(row.price);
      this.feedback(`Sold ${item.name} for ${row.price} gold`, GOOD);
      this.selected = Math.min(this.selected, Math.max(0, this.rows().length - 1));
    }
    playSfx(this, SoundKey.Coin, 0.35);
    this.render();
  }

  private buyPotion(price: number): void {
    const inventory = this.player.inventory;
    if (inventory.potions >= MAX_POTIONS) {
      this.feedback(`You can't carry more than ${MAX_POTIONS} potions`, BAD);
      return;
    }
    if (!inventory.spendGold(price)) {
      this.feedback(`You need ${price - inventory.gold} more gold`, BAD);
      return;
    }
    inventory.addPotions(1);
    playSfx(this, SoundKey.Coin, 0.35);
    this.feedback(`Bought a health potion (${inventory.potions}/${MAX_POTIONS})`, GOOD);
  }

  private feedback(message: string, colour: string): void {
    this.message = message;
    this.messageColour = colour;
    if (colour === BAD) playSfx(this, SoundKey.NoMana, 0.3);
    this.render();
  }

  private close(): void {
    this.scene.stop();
    this.scene.resume('World');
    this.world.saveGame();
  }

  // --- Drawing --------------------------------------------------------------------------------

  private render(): void {
    this.content.removeAll(true);
    const rows = this.rows();
    if (this.selected - this.scroll >= VISIBLE_ROWS) this.scroll = this.selected - VISIBLE_ROWS + 1;
    if (this.selected < this.scroll) this.scroll = this.selected;

    this.text(GAME_WIDTH - LEFT, 14, `${this.player.inventory.gold} gold`, '#ffd75e').setOrigin(
      1,
      0,
    );
    this.drawTab('Buy', 'buy', LEFT);
    if (this.shop.general) this.drawTab('Sell', 'sell', LEFT + 44);

    if (rows.length === 0) this.text(LEFT + 4, LIST_TOP, 'Nothing to sell', MUTED);
    rows.slice(this.scroll, this.scroll + VISIBLE_ROWS).forEach((row, i) => {
      this.drawRow(row, this.scroll + i, LIST_TOP + i * ROW_HEIGHT);
    });

    const row = rows[this.selected];
    if (row) this.drawDetails(row);
    if (this.message) {
      this.text(RIGHT, GAME_HEIGHT - 44, this.message, this.messageColour).setWordWrapWidth(
        GAME_WIDTH - RIGHT - 12,
      );
    }
  }

  private drawTab(label: string, tab: Tab, x: number): void {
    const active = this.tab === tab;
    const text = this.text(x, 32, label, active ? '#ffd75e' : MUTED).setInteractive({
      useHandCursor: true,
    });
    text.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      if (this.tab !== tab) this.switchTab(tab);
    });
    if (active) this.content.add(this.add.rectangle(x, 42, text.width, 1, 0xffd75e).setOrigin(0));
  }

  private drawRow(row: Row, index: number, y: number): void {
    const active = index === this.selected;
    const affordable =
      this.tab === 'sell' || (row.price <= this.player.inventory.gold && row.left !== 0);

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
      .setInteractive({ useHandCursor: true });
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.select(index));
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.select(index);
      this.trade();
    });
    this.content.add(hitArea);

    if (row.id === 'potion') {
      this.content.add(this.add.image(LEFT + 5, y + 4, TextureKey.Potion));
      const carried = this.player.inventory.potions;
      this.text(LEFT + 14, y, `Health Potion (${carried}/${MAX_POTIONS})`, '#f2ead3');
    } else {
      const item = getItem(row.id);
      const icon = iconForItem(item, 'ground');
      this.content.add(
        this.add
          .image(LEFT + 5, y + 4, icon.texture)
          .setDisplaySize(13, 13)
          .setTint(icon.tint),
      );
      const usable = !isEquipment(item) || this.player.inventory.canEquip(item).ok;
      const count =
        row.left === undefined ? '' : row.left ? `  (${row.left} left)` : '  (sold out)';
      this.text(LEFT + 14, y, item.name + count, usable && row.left !== 0 ? '#f2ead3' : MUTED);
    }
    this.text(LEFT + LIST_WIDTH - 8, y, `${row.price}g`, affordable ? '#ffd75e' : BAD).setOrigin(
      1,
      0,
    );
  }

  private drawDetails(row: Row): void {
    let y = 32;
    if (row.id === 'potion') {
      this.text(RIGHT, y, 'Health Potion', '#f2ead3');
      this.text(RIGHT, y + 14, 'Restores 40% of your health.', '#d8d0e8');
      this.text(RIGHT, y + 28, 'Press Q to drink one.', GOOD);
      return;
    }
    const item = getItem(row.id);
    this.text(RIGHT, y, item.name, '#f2ead3');
    y += 14;
    const description = this.text(RIGHT, y, item.description, '#d8d0e8');
    description.setWordWrapWidth(GAME_WIDTH - RIGHT - 12);
    y += description.height + 6;
    const bonuses = isEquipment(item)
      ? describeBonus(item.bonus)
      : isRemedy(item)
        ? describeRemedy(item.effect)
        : [];
    for (const line of bonuses.length > 0 ? bonuses : ['No bonuses']) {
      this.text(RIGHT, y, line, bonuses.length > 0 ? GOOD : MUTED);
      y += 11;
    }
    const check = this.player.inventory.canEquip(item);
    if (isEquipment(item) && !check.ok)
      this.text(RIGHT, y + 4, check.reason, BAD).setWordWrapWidth(GAME_WIDTH - RIGHT - 12);
  }

  private text(x: number, y: number, value: string, color: string): Phaser.GameObjects.Text {
    const text = this.add.text(x, y, value, { ...TEXT.small, color });
    this.content.add(text);
    return text;
  }
}
