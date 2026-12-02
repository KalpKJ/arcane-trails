import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { playSfx } from '../systems/audio';
import { DEFAULT_BINDINGS, InputMap, type Action } from '../systems/InputMap';
import {
  ACTION_LABELS,
  defaultSettings,
  rebind,
  REMAPPABLE_ACTIONS,
  settings,
} from '../systems/settings';
import { MenuList, type MenuItem } from '../ui/MenuList';
import { OUTLINE, TEXT } from '../ui/text';

export interface SettingsSceneData {
  /** The scene that opened this one; it is woken (or resumed) on close. */
  returnTo: 'Pause' | 'ClassSelect';
}

/** Keys kept for menus and mute, which can't be assigned to gameplay actions. */
const RESERVED_KEYS = new Set(['ESC', 'ENTER', 'M', 'P']);
const VOLUME_STEP = 0.1;
const MUTED = '#9a90b0';

/** Volume, mute and key remapping. Changes apply and save immediately. */
export class SettingsScene extends Phaser.Scene {
  private controls!: InputMap;
  private menu!: MenuList;
  private returnTo: SettingsSceneData['returnTo'] = 'Pause';
  private prompt!: Phaser.GameObjects.Text;
  /** The action waiting for a new key, if any. */
  private capturing: Action | null = null;

  constructor() {
    super('Settings');
  }

  create(data: SettingsSceneData): void {
    this.returnTo = data.returnTo;
    this.capturing = null;
    this.controls = new InputMap(this);
    this.input.setDefaultCursor('default');

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x14121b, 0.96).setOrigin(0);
    this.add
      .text(GAME_WIDTH / 2, 12, 'Settings', { ...TEXT.title, ...OUTLINE, color: '#e8c46a' })
      .setOrigin(0.5, 0);
    this.prompt = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 14, '', { ...TEXT.small, color: MUTED })
      .setOrigin(0.5, 0);
    this.showHint();

    const items: MenuItem[] = [
      {
        label: () => `Music volume: ${percent(settings.get().musicVolume)}`,
        onAdjust: (d) => settings.update({ musicVolume: step(settings.get().musicVolume, d) }),
      },
      {
        label: () => `Effects volume: ${percent(settings.get().sfxVolume)}`,
        onAdjust: (d) => settings.update({ sfxVolume: step(settings.get().sfxVolume, d) }),
      },
      {
        label: () => `Sound: ${settings.get().muted ? 'off' : 'on'}`,
        onSelect: () => settings.update({ muted: !settings.get().muted }),
        onAdjust: () => settings.update({ muted: !settings.get().muted }),
      },
      ...REMAPPABLE_ACTIONS.map((action): MenuItem => ({
        label: () => `${ACTION_LABELS[action]}: ${this.keyLabel(action)}`,
        onSelect: () => this.startCapture(action),
      })),
      {
        label: () => 'Reset controls to default',
        onSelect: () => settings.update({ bindings: defaultSettings().bindings }),
      },
      { label: () => 'Back', onSelect: () => this.close() },
    ];
    this.menu = new MenuList(this, items, 120, 36, 'left');

    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.onKeyDown, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.onKeyDown, this);
    });
  }

  override update(): void {
    this.controls.update();
    if (this.capturing) return;
    if (this.controls.justPressed('pause')) {
      this.close();
      return;
    }
    this.menu.update(this.controls);
  }

  private keyLabel(action: Action): string {
    const keys = settings.get().bindings[action];
    const changed = keys[0] !== DEFAULT_BINDINGS[action][0];
    return keys.map(prettyKey).join(' / ') + (changed ? ' *' : '');
  }

  private startCapture(action: Action): void {
    this.capturing = action;
    this.menu.enabled = false;
    this.prompt
      .setText(`Press a key for "${ACTION_LABELS[action]}" (Esc to cancel)`)
      .setColor('#ffd75e');
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = this.capturing;
    if (!action) return;
    const name = keyName(event.keyCode);

    if (name === 'ESC') {
      this.endCapture();
      return;
    }
    if (!name || RESERVED_KEYS.has(name)) {
      playSfx(this, SoundKey.NoMana, 0.3);
      this.prompt
        .setText(`${name ?? 'That key'} is reserved. Try another key.`)
        .setColor('#ff7a7a');
      return;
    }
    settings.update({ bindings: rebind(settings.get().bindings, action, name) });
    playSfx(this, SoundKey.UiConfirm, 0.35);
    this.endCapture();
  }

  private endCapture(): void {
    this.capturing = null;
    // Swallow the key press that just happened so it doesn't also act on the menu.
    this.controls.reset();
    this.menu.enabled = true;
    this.menu.refresh();
    this.showHint();
  }

  private showHint(): void {
    this.prompt
      .setText('W/S select   A/D adjust   Enter change key   Esc back   * = changed')
      .setColor(MUTED);
  }

  private close(): void {
    this.scene.stop();
    if (this.returnTo === 'Pause') this.scene.wake('Pause');
    else this.scene.resume('ClassSelect');
  }
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function step(value: number, direction: -1 | 1): number {
  return Math.round(Phaser.Math.Clamp(value + direction * VOLUME_STEP, 0, 1) * 10) / 10;
}

/** The Phaser KeyCodes name for a browser key code, e.g. 32 -> "SPACE". */
function keyName(keyCode: number): string | null {
  const codes = Phaser.Input.Keyboard.KeyCodes as Record<string, number>;
  return Object.keys(codes).find((name) => codes[name] === keyCode) ?? null;
}

/** Friendlier names for display. */
function prettyKey(name: string): string {
  const names: Record<string, string> = {
    UP: 'Up',
    DOWN: 'Down',
    LEFT: 'Left',
    RIGHT: 'Right',
    SPACE: 'Space',
    SHIFT: 'Shift',
    TAB: 'Tab',
    ONE: '1',
  };
  return names[name] ?? name;
}
