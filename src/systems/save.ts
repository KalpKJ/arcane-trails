import type { ClassId } from '../data/classes';
import {
  BASIC_CLOTHES,
  EQUIP_SLOTS,
  isItemId,
  getItem,
  isEquipment,
  type EquipSlot,
} from '../data/items';
import { isMapId, type MapId } from '../data/maps';
import type { QuestProgress } from './QuestLog';

/** Bump when the save format changes incompatibly, and add a migration in parseSave. */
// 2: the class ability is learned rather than started with, so a save has to record it.
// A version 1 save has no such flag and would be locked out of its ability for good.
// 3: split the old accessory slot and make the four clothing layers independent.
export const SAVE_VERSION = 3;
let storageKey = 'arcane-trails:save';

/** A checkpoint or cheat forks the current run until the page is reloaded. */
export function useDevSave(): void {
  if (import.meta.env.DEV) storageKey = 'arcane-trails:dev-save';
}

export interface SaveData {
  version: typeof SAVE_VERSION;
  savedAt: string;
  classId: ClassId;
  level: number;
  xp: number;
  gold: number;
  bag: string[];
  equipped: Record<EquipSlot, string | null>;
  hp: number;
  mana: number;
  quests: Record<string, QuestProgress>;
  openedChests: string[];
  /**
   * Story flags (learned spells, lit crystals, defeated bosses). Optional because saves made
   * before flags existed do not have it.
   */
  flags?: string[];
  /** Health potions carried. Optional for older saves. */
  potions?: number;
  /** Gold left where the player was last defeated, until it is picked up. */
  satchel?: SatchelSave | null;
  fallenWolves?: { x: number; y: number }[];
  /** Limited stock already bought from Elin. Optional for older saves. */
  shelf?: Record<string, number>;
  map: MapId;
  /** Spawn point to place the player at when the save is loaded. */
  spawn: string;
}

export interface SatchelSave {
  map: MapId;
  x: number;
  y: number;
  amount: number;
}

function isSatchel(v: unknown): v is SatchelSave {
  if (!isRecord(v)) return false;
  return isMapId(v.map) && isNumber(v.x) && isNumber(v.y) && isNumber(v.amount) && v.amount > 0;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((s) => typeof s === 'string');

/**
 * Validates untrusted save data (it comes from localStorage and can be edited by hand).
 * Returns null if it is unusable. Unknown item and quest ids are filtered later by the
 * systems that load them, so saves survive content changes.
 */
export function parseSave(raw: unknown): SaveData | null {
  if (!isRecord(raw)) return null;
  if (raw.version === 2) {
    const old = raw.equipped;
    if (!isRecord(old) || !isStringArray(raw.bag)) return null;
    const trinket = old.accessory;
    if (trinket !== null && typeof trinket !== 'string') return null;
    const equipped = {
      weapon: old.weapon,
      armour: old.armour,
      ...BASIC_CLOTHES,
      ring: null as string | null,
      necklace: null as string | null,
    };
    const bag = [...raw.bag];
    if (isItemId(trinket)) {
      const item = getItem(trinket);
      if (isEquipment(item) && (item.slot === 'ring' || item.slot === 'necklace'))
        equipped[item.slot] = trinket;
      else bag.push(trinket);
    }
    return parseSave({ ...raw, version: SAVE_VERSION, equipped, bag });
  }
  if (raw.version !== SAVE_VERSION) return null;
  const { classId, equipped, quests } = raw;

  if (classId !== 'arcanist' && classId !== 'hunter') return null;
  if (!isMapId(raw.map) || typeof raw.spawn !== 'string') return null;
  for (const key of ['level', 'xp', 'gold', 'hp', 'mana'] as const) {
    if (!isNumber(raw[key])) return null;
  }
  if (!isStringArray(raw.bag) || !isStringArray(raw.openedChests)) return null;
  if (raw.flags !== undefined && !isStringArray(raw.flags)) return null;
  if (raw.potions !== undefined && !isNumber(raw.potions)) return null;
  if (raw.satchel !== undefined && raw.satchel !== null && !isSatchel(raw.satchel)) return null;
  if (
    raw.fallenWolves !== undefined &&
    (!Array.isArray(raw.fallenWolves) ||
      raw.fallenWolves.length > 2 ||
      !raw.fallenWolves.every(
        (p) =>
          isRecord(p) &&
          isNumber(p.x) &&
          isNumber(p.y) &&
          p.x >= 0 &&
          p.y >= 0 &&
          p.x <= 640 &&
          p.y <= 416,
      ))
  )
    return null;
  if (
    raw.shelf !== undefined &&
    (!isRecord(raw.shelf) || !Object.values(raw.shelf).every(isNumber))
  )
    return null;
  if (!isRecord(equipped)) return null;
  for (const slot of EQUIP_SLOTS) {
    const value = equipped[slot];
    if (value !== null && typeof value !== 'string') return null;
  }
  if (!isRecord(quests)) return null;
  for (const progress of Object.values(quests)) {
    if (!isRecord(progress) || !isNumber(progress.step) || !isNumber(progress.count)) return null;
  }

  return raw as unknown as SaveData;
}

/** localStorage access, guarded: storage can be unavailable (privacy modes, iframes). */
export const saveStorage = {
  load(): SaveData | null {
    try {
      const text = window.localStorage.getItem(storageKey);
      return text ? parseSave(JSON.parse(text)) : null;
    } catch (error) {
      console.warn('Could not read the save', error);
      return null;
    }
  },

  save(data: SaveData): boolean {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(data));
      return true;
    } catch (error) {
      console.warn('Could not write the save', error);
      return false;
    }
  },

  clear(): void {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Nothing to clear.
    }
  },
};
