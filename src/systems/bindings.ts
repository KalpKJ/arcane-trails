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

export const DEFAULT_BINDINGS: KeyBindings = {
  up: ['W', 'UP'],
  down: ['S', 'DOWN'],
  left: ['A', 'LEFT'],
  right: ['D', 'RIGHT'],
  attack: ['J'],
  ability1: ['K'],
  spell1: ['L', 'ONE'],
  potion: ['Q'],
  dodge: ['SPACE', 'SHIFT'],
  interact: ['E'],
  pause: ['ESC', 'P'],
  mute: ['M'],
  inventory: ['I', 'TAB'],
  confirm: ['ENTER'],
};
