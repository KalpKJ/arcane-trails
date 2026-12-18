import { DEFAULT_BINDINGS, type Action, type KeyBindings } from './bindings';

/** Player preferences, kept separately from the save so they survive a new game. */
export interface Settings {
  /** 0..1 */
  musicVolume: number;
  /** 0..1 */
  sfxVolume: number;
  muted: boolean;
  bindings: KeyBindings;
}

/** Actions players can rebind. Menu keys (Esc, Enter) and mute stay fixed so nobody gets locked out. */
export const REMAPPABLE_ACTIONS: readonly Action[] = [
  'up',
  'down',
  'left',
  'right',
  'attack',
  'ability1',
  'spell1',
  'potion',
  'dodge',
  'sprint',
  'interact',
  'inventory',
];

export const ACTION_LABELS: Record<Action, string> = {
  up: 'Move up',
  down: 'Move down',
  left: 'Move left',
  right: 'Move right',
  attack: 'Attack',
  ability1: 'Ability',
  spell1: 'Light Orb',
  potion: 'Drink potion',
  dodge: 'Dodge',
  sprint: 'Sprint',
  interact: 'Interact',
  inventory: 'Inventory',
  pause: 'Pause',
  mute: 'Mute',
  confirm: 'Confirm',
};

const STORAGE_KEY = 'arcane-trails:settings';
/** Before settings existed, mute was stored on its own. */
const LEGACY_MUTE_KEY = 'arcane-trails:muted';

export function defaultSettings(): Settings {
  return {
    musicVolume: 0.5,
    sfxVolume: 0.8,
    muted: false,
    bindings: cloneBindings(DEFAULT_BINDINGS),
  };
}

/**
 * Makes `key` the primary key for `action`. If another remappable action used that key,
 * it is removed there, and that action gets this action's old primary key instead (a swap),
 * so no action is left without a key.
 */
export function rebind(bindings: KeyBindings, action: Action, key: string): KeyBindings {
  const next = cloneBindings(bindings);
  const oldPrimary = next[action][0];
  for (const other of REMAPPABLE_ACTIONS) {
    if (other === action || !next[other].includes(key)) continue;
    next[other] = next[other].filter((k) => k !== key);
    if (next[other].length === 0 && oldPrimary) next[other] = [oldPrimary];
  }
  next[action] = [key, ...next[action].filter((k) => k !== key && k !== oldPrimary)];
  return next;
}

/** Validates untrusted settings (localStorage), falling back to defaults field by field. */
export function parseSettings(raw: unknown): Settings {
  const defaults = defaultSettings();
  if (typeof raw !== 'object' || raw === null) return defaults;
  const data = raw as Record<string, unknown>;
  const volume = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;

  const bindings = cloneBindings(DEFAULT_BINDINGS);
  if (typeof data.bindings === 'object' && data.bindings !== null) {
    const saved = data.bindings as Record<string, unknown>;
    for (const action of REMAPPABLE_ACTIONS) {
      const keys = saved[action];
      if (Array.isArray(keys) && keys.length > 0 && keys.every(isKeyName)) {
        bindings[action] = [...(keys as string[])];
      }
    }
  }

  return {
    musicVolume: volume(data.musicVolume, defaults.musicVolume),
    sfxVolume: volume(data.sfxVolume, defaults.sfxVolume),
    muted: typeof data.muted === 'boolean' ? data.muted : defaults.muted,
    bindings,
  };
}

/** Phaser key names are upper-case letters, digits and underscores (e.g. "SPACE", "NUMPAD_ONE"). */
function isKeyName(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z0-9_]{1,24}$/.test(value);
}

function cloneBindings(bindings: KeyBindings): KeyBindings {
  return Object.fromEntries(
    Object.entries(bindings).map(([action, keys]) => [action, [...keys]]),
  ) as KeyBindings;
}

type Listener = (settings: Settings) => void;

/** The live settings, loaded once at startup. Scenes subscribe to react to changes. */
class SettingsStore {
  private current: Settings = defaultSettings();
  private readonly listeners = new Set<Listener>();

  load(): void {
    try {
      const text = window.localStorage.getItem(STORAGE_KEY);
      this.current = text ? parseSettings(JSON.parse(text)) : defaultSettings();
      if (!text && window.localStorage.getItem(LEGACY_MUTE_KEY) === 'true')
        this.current.muted = true;
    } catch {
      this.current = defaultSettings();
    }
  }

  get(): Readonly<Settings> {
    return this.current;
  }

  update(patch: Partial<Settings>): void {
    this.current = { ...this.current, ...patch };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.current));
    } catch {
      // Settings just won't persist.
    }
    for (const listener of this.listeners) listener(this.current);
  }

  /** Returns an unsubscribe function. */
  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const settings = new SettingsStore();
