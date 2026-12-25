import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { css, UI } from '../data/visuals';
import { playSfx } from '../systems/audio';
import type { InputMap } from '../systems/InputMap';
import { diamond } from './glyphs';
import { OUTLINE, TEXT } from './text';

export interface MenuItem {
  /** Re-read on every redraw, so it can show live values. */
  label: () => string;
  /** The current setting, lined up in a column of its own. Needs a list with a `width`. */
  value?: () => string;
  onSelect?: () => void;
  /** Left/right adjust a value (sliders, toggles). */
  onAdjust?: (direction: -1 | 1) => void;
  /** Extra space above this row, to start a new group. */
  gap?: number;
}

interface MenuLayout {
  align?: 'left' | 'center';
  /** Pixels between rows. Lower it for a list too long to fit at the usual spacing. */
  rowHeight?: number;
  /** How far across the values sit. */
  width?: number;
}

interface Row {
  label: Phaser.GameObjects.Text;
  value: Phaser.GameObjects.Text;
}

const SELECTED = css(UI.gold);
const NORMAL = css(UI.paper);

/**
 * A vertical menu driven by keyboard (W/S, A/D, Enter/E) or mouse (hover to select,
 * click to activate, click the left or right half of an adjustable row to change it).
 */
export class MenuList {
  private readonly rows: Row[] = [];
  private readonly marker: Phaser.GameObjects.Graphics;
  private selected = 0;
  /** Set while another part of the screen (e.g. key capture) owns the keyboard. */
  enabled = true;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly items: MenuItem[],
    x: number,
    y: number,
    { align = 'center', rowHeight = 14, width = 0 }: MenuLayout = {},
  ) {
    this.marker = scene.add.graphics();
    diamond(this.marker, 0, 0, 2, UI.gold);
    let top = y;
    items.forEach((item, index) => {
      top += item.gap ?? 0;
      const style = { ...TEXT.small, ...OUTLINE };
      const label = scene.add.text(x, top, '', style).setOrigin(align === 'center' ? 0.5 : 0, 0);
      const value = scene.add.text(x + width, top, '', style).setOrigin(1, 0);
      for (const part of [label, value]) {
        part.setInteractive({ useHandCursor: true });
        part.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.select(index));
        part.on(
          Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN,
          (_pointer: Phaser.Input.Pointer, localX: number) => {
            if (!this.enabled) return;
            this.select(index);
            if (item.onAdjust) this.adjust(localX < part.width / 2 ? -1 : 1);
            else this.activate();
          },
        );
      }
      this.rows.push({ label, value });
      top += rowHeight;
    });
    this.refresh();
  }

  /** Which row is highlighted, for screens that show detail about it. */
  get selectedIndex(): number {
    return this.selected;
  }

  /** Call once per frame after `controls.update()`. */
  update(controls: InputMap): void {
    if (!this.enabled) return;
    if (controls.justPressed('up')) this.select(this.selected - 1, true);
    if (controls.justPressed('down')) this.select(this.selected + 1, true);
    if (controls.justPressed('left')) this.adjust(-1);
    if (controls.justPressed('right')) this.adjust(1);
    if (controls.justPressed('confirm') || controls.justPressed('interact')) this.activate();
  }

  /** Redraws every label (after a value changed). */
  refresh(): void {
    this.items.forEach((item, index) => {
      const row = this.rows[index];
      if (!row) return;
      const active = index === this.selected;
      const arrows = (text: string) => (active && item.onAdjust ? `<  ${text}  >` : text);
      const colour = active ? SELECTED : NORMAL;
      row.label.setText(item.value ? item.label() : arrows(item.label())).setColor(colour);
      row.value.setText(item.value ? arrows(item.value()) : '').setColor(colour);
      if (!active) return;
      const { left, centerY } = row.label.getBounds();
      this.marker.setPosition(Math.round(left) - 8, Math.round(centerY));
    });
  }

  private select(index: number, wrap = false): void {
    const count = this.items.length;
    const next = wrap ? Phaser.Math.Wrap(index, 0, count) : Phaser.Math.Clamp(index, 0, count - 1);
    if (next === this.selected || !this.enabled) return;
    this.selected = next;
    playSfx(this.scene, SoundKey.UiMove, 0.25);
    this.refresh();
  }

  private adjust(direction: -1 | 1): void {
    const item = this.items[this.selected];
    if (!item?.onAdjust) return;
    item.onAdjust(direction);
    playSfx(this.scene, SoundKey.UiMove, 0.3);
    this.refresh();
  }

  private activate(): void {
    const item = this.items[this.selected];
    if (!item?.onSelect) return;
    playSfx(this.scene, SoundKey.UiConfirm, 0.35);
    item.onSelect();
    this.refresh();
  }
}
