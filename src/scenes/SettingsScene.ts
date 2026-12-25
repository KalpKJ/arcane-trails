import Phaser from 'phaser';
import { SoundKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { css, UI } from '../data/visuals';
import { playSfx } from '../systems/audio';
import { InputMap, type Action } from '../systems/InputMap';
import {
  ACTION_LABELS,
  defaultSettings,
  rebind,
  REMAPPABLE_ACTIONS,
  settings,
} from '../systems/settings';
import { MenuList, type MenuItem } from '../ui/MenuList';
import { prettyKey } from '../ui/keys';
import { OUTLINE, TEXT } from '../ui/text';
import { windowPanel } from '../ui/panel';

export interface SettingsSceneData {
  /** The scene that opened this one; it is woken (or resumed) on close. */
  returnTo: 'Pause' | 'Title';
}

/** Keys kept for menus and mute, which can't be assigned to gameplay actions. */
const RESERVED_KEYS = new Set(['ESC', 'ENTER', 'M', 'P']);
const VOLUME_STEP = 0.1;
const MUTED = css(UI.muted);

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

    windowPanel(this, 0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.add
      .text(GAME_WIDTH / 2, 12, 'Settings', { ...TEXT.title, ...OUTLINE, color: css(UI.gold) })
      .setOrigin(0.5, 0);
    this.prompt = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 14, '', { ...TEXT.small, color: MUTED })
      .setOrigin(0.5, 0);
    this.showHint();

    const items: MenuItem[] = [
      {
        label: () => 'Music',
        value: () => percent(settings.get().musicVolume),
        onAdjust: (d) => settings.update({ musicVolume: step(settings.get().musicVolume, d) }),
      },
      {
        label: () => 'Sound effects',
        value: () => percent(settings.get().sfxVolume),
        onAdjust: (d) => settings.update({ sfxVolume: step(settings.get().sfxVolume, d) }),
      },
      {
        label: () => 'Mute',
        value: () => (settings.get().muted ? 'On' : 'Off'),
        onSelect: () => settings.update({ muted: !settings.get().muted }),
        onAdjust: () => settings.update({ muted: !settings.get().muted }),
      },
      ...REMAPPABLE_ACTIONS.map((action, i): MenuItem => ({
        label: () => ACTION_LABELS[action],
        value: () => settings.get().bindings[action].map(prettyKey).join(' / '),
        onSelect: () => this.startCapture(action),
        gap: i === 0 ? 5 : 0,
      })),
      {
        label: () => 'Reset controls',
        gap: 5,
        onSelect: () => settings.update({ bindings: defaultSettings().bindings }),
      },
    ];
    this.menu = new MenuList(this, items, 150, 35, { align: 'left', rowHeight: 12, width: 180 });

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

  private startCapture(action: Action): void {
    this.capturing = action;
    this.menu.enabled = false;
    this.prompt
      .setText(`Press a key for ${ACTION_LABELS[action].toLowerCase()}. Esc cancels.`)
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
        .setText(`${name ? prettyKey(name) : 'That key'} is taken. Try another.`)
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
    this.prompt.setText('Enter  Change      Esc  Back').setColor(MUTED);
  }

  private close(): void {
    this.scene.stop();
    if (this.returnTo === 'Pause') this.scene.wake('Pause');
    else this.scene.resume('Title');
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
