import type { Action } from '../systems/bindings';
import { settings } from '../systems/settings';

const FRIENDLY_NAMES: Record<string, string> = {
  UP: 'Up',
  DOWN: 'Down',
  LEFT: 'Left',
  RIGHT: 'Right',
  SPACE: 'Space',
  SHIFT: 'Shift',
  CTRL: 'Ctrl',
  TAB: 'Tab',
  ESC: 'Esc',
  ENTER: 'Enter',
  ONE: '1',
  TWO: '2',
  THREE: '3',
  FOUR: '4',
};

/** A Phaser key name as players would write it ("SPACE" -> "Space"). */
export function prettyKey(name: string): string {
  return FRIENDLY_NAMES[name] ?? name;
}

/** The main key currently bound to an action, for on-screen hints. */
export function keyFor(action: Action): string {
  const key = settings.get().bindings[action][0];
  return key ? prettyKey(key) : '?';
}
