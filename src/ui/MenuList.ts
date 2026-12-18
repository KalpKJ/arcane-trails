import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { playSfx } from '../systems/audio';
import type { InputMap } from '../systems/InputMap';
import { OUTLINE, TEXT } from './text';

export interface MenuItem {
  /** Re-read on every redraw, so it can show live values ("Music: 50%"). */
  label: () => string;
  onSelect?: () => void;
  /** Left/right adjust a value (sliders, toggles). */
  onAdjust?: (direction: -1 | 1) => void;
}

const ROW_HEIGHT = 14;
const SELECTED = '#ffd75e';
const NORMAL = '#f2ead3';

/**
 * A vertical menu driven by keyboard (W/S, A/D, Enter/E) or mouse (hover to select,
 * click to activate, click the left or right half of an adjustable row to change it).
 */
export class MenuList {
  private readonly rows: Phaser.GameObjects.Text[] = [];
  private selected = 0;
  /** Set while another part of the screen (e.g. key capture) owns the keyboard. */
  enabled = true;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly items: MenuItem[],
    x: number,
    y: number,
    align: 'left' | 'center' = 'center',
    /** Pixels between rows. Lower it for a list too long to fit at the usual spacing. */
    rowHeight = ROW_HEIGHT,
  ) {
    items.forEach((item, index) => {
      const row = scene.add
        .text(x, y + index * rowHeight, '', { ...TEXT.small, ...OUTLINE })
        .setOrigin(align === 'center' ? 0.5 : 0, 0)
        .setInteractive({ useHandCursor: true });
      row.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => this.select(index));
      row.on(
        Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN,
        (_pointer: Phaser.Input.Pointer, localX: number) => {
          if (!this.enabled) return;
          this.select(index);
          if (item.onAdjust) this.adjust(localX < row.width / 2 ? -1 : 1);
          else this.activate();
        },
      );
      this.rows.push(row);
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
      const active = index === this.selected;
      const label = item.label();
      const text = item.onAdjust && active ? `< ${label} >` : label;
      const row = this.rows[index];
      if (!row) return;
      row.setText(active && !item.onAdjust ? `◆  ${text}` : text);
      row.setColor(active ? SELECTED : NORMAL);
    });
  }

  private select(index: number, wrap = false): void {
    const count = this.items.length;
    const next = wrap ? Phaser.Math.Wrap(index, 0, count) : Phaser.Math.Clamp(index, 0, count - 1);
    if (next === this.selected) return;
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
