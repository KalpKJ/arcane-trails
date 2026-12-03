/**
 * Game actions and their default keys. Kept free of Phaser so settings can be unit tested.
 * Key names are Phaser KeyCodes names (e.g. 'W', 'UP', 'SPACE').
 */
export type Action =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'attack'
  | 'ability1'
  | 'spell1'
  | 'potion'
  | 'dodge'
  | 'interact'
  | 'pause'
  | 'mute'
  | 'inventory'
  | 'confirm';

export type KeyBindings = Record<Action, string[]>;

// Combat keys sit under the left hand on WASD so you can fight while moving: Space to attack
// (thumb), R for the ability, Shift to dodge. The old right-hand keys (J/K) stay as secondaries.
export const DEFAULT_BINDINGS: KeyBindings = {
  up: ['W', 'UP'],
  down: ['S', 'DOWN'],
  left: ['A', 'LEFT'],
  right: ['D', 'RIGHT'],
  attack: ['SPACE', 'J'],
  ability1: ['R', 'K'],
  spell1: ['ONE', 'L'],
  potion: ['Q'],
  dodge: ['SHIFT', 'CTRL'],
  interact: ['E'],
  pause: ['ESC', 'P'],
  mute: ['M'],
  inventory: ['I', 'TAB'],
  confirm: ['ENTER'],
};
