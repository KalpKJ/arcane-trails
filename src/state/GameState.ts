import type Phaser from 'phaser';
import { CLASSES, RECRUIT_FLAG, type ClassDef, type ClassId } from '../data/classes';
import type { ItemId, StatBonus } from '../data/items';
import { clueFlag } from '../data/clues';
import { RESCUE } from '../data/redRoad';
import { bossFlag } from '../data/enemies';
import { GLADE_RISEN_FLAG, START_MAP, START_SPAWN, type MapId } from '../data/maps';
import { Inventory } from '../systems/Inventory';
import { Progression } from '../systems/progression';
import { QuestLog } from '../systems/QuestLog';
import { SAVE_VERSION, type SatchelSave, type SaveData } from '../systems/save';

const REGISTRY_KEY = 'game-state';

/** A remedy still working. Kept per session, so quitting to the title sleeps it off. */
export interface Tonic {
  name: string;
  bonus: StatBonus;
  leftMs: number;
}

/**
 * Everything about the current playthrough that must survive changing maps and
 * reloading the page. Scenes come and go; this stays.
 */
export class GameState {
  // Only an unfinished first morning carries this flag. Older saves remain dressed.
  get needsOutfit(): boolean {
    return this.map === 'home' && this.flags.has('morning:undressed');
  }
  dress(): void {
    this.flags.delete('morning:undressed');
  }
  /** Not signed on yet: no class, no weapon, and nothing to spend or equip. */
  get isRecruit(): boolean {
    return this.flags.has(RECRUIT_FLAG);
  }
  /** Opened chests, by "mapId/chestName", so they stay open. */
  readonly openedChests: Set<string>;
  /** Story flags: learned spells, lit crystals, opened barriers, defeated bosses. */
  readonly flags: Set<string>;
  /** Health and mana carried between maps. null means "full". */
  hp: number | null = null;
  mana: number | null = null;
  /** Gold dropped on the last defeat, waiting to be picked up. */
  satchel: SatchelSave | null = null;
  /** Session-only. Survives map changes, never written to a save. */
  godMode = false;
  fallenWolves: { x: number; y: number }[] = [];
  /** How many of each limited item have been bought since the shelf was last filled. */
  shelf: Partial<Record<ItemId, number>> = {};
  tonic: Tonic | null = null;

  private constructor(
    readonly classDef: ClassDef,
    readonly progression: Progression,
    readonly inventory: Inventory,
    readonly quests: QuestLog,
    openedChests: Iterable<string>,
    flags: Iterable<string>,
    public map: MapId,
    public spawn: string,
  ) {
    this.openedChests = new Set(openedChests);
    this.flags = new Set(flags);
  }

  static newGame(classId: ClassId): GameState {
    const classDef = CLASSES[classId];
    return new GameState(
      classDef,
      new Progression(),
      new Inventory(classDef),
      new QuestLog(),
      [],
      ['morning:undressed'],
      START_MAP,
      START_SPAWN,
    );
  }

  /** The first morning. The class is a stand-in until `enlist` replaces it. */
  static newRecruit(): GameState {
    const state = GameState.newGame('arcanist');
    state.flags.add(RECRUIT_FLAG);
    return state;
  }

  /** The same playthrough with a class: its kit, full health, and everything done so far. */
  enlist(classId: ClassId): GameState {
    const kit = GameState.newGame(classId).inventory.toJSON();
    const { gold, potions } = this.inventory;
    return GameState.fromSave({
      ...this.toSave(),
      ...kit,
      gold,
      potions,
      classId,
      hp: Number.MAX_SAFE_INTEGER,
      mana: Number.MAX_SAFE_INTEGER,
      flags: [...this.flags].filter((flag) => flag !== RECRUIT_FLAG),
    });
  }

  static fromSave(save: SaveData): GameState {
    const classDef = CLASSES[save.classId];
    // Legacy ambushes counted three kills without tracking bodies. Restart only that objective.
    const quests = { ...save.quests };
    const glade = quests['the-ashen-glade'];
    if (!save.fallenWolves && glade?.step === 1) quests['the-ashen-glade'] = { ...glade, count: 0 };
    // Older builds could raise the Howl at 1/2 and erase the last wolf on victory.
    const flags = new Set(save.flags);
    if (glade?.step === 1 && glade.count === 1 && flags.has(GLADE_RISEN_FLAG)) {
      if (flags.has(bossFlag('ashen-howl'))) {
        // Honour the victory. Rowan still grants the reward through the usual hand-in.
        quests['the-ashen-glade'] = { ...glade, step: 3, count: 0 };
      } else {
        flags.delete(GLADE_RISEN_FLAG);
      }
    }
    // The Red Road was cut from six steps to four. The clue says which side of the stairs it was.
    const road = quests['the-red-road'];
    // Before the rescue the door could be read out of order. Keep completed
    // runs and legacy six-step turn-ins intact. Never skip a pending recovery.
    if (road && !road.complete && road.step <= 3 && !flags.has(RESCUE)) {
      flags.delete(clueFlag('steps-door'));
    }
    if (road && !road.complete && road.step >= 2)
      quests['the-red-road'] = {
        ...road,
        step: flags.has(clueFlag('steps-door')) ? 3 : 2,
        count: 0,
      };
    const state = new GameState(
      classDef,
      Progression.restore(save.level, save.xp),
      Inventory.restore(classDef, save),
      QuestLog.fromJSON(quests),
      save.openedChests,
      flags,
      save.map,
      save.spawn,
    );
    state.hp = save.hp;
    state.mana = save.mana;
    state.fallenWolves = [...(save.fallenWolves ?? [])];
    state.satchel = save.satchel ?? null;
    state.shelf = { ...save.shelf };
    return state;
  }

  toSave(): SaveData {
    return {
      version: SAVE_VERSION,
      savedAt: new Date().toISOString(),
      classId: this.classDef.id,
      level: this.progression.level,
      xp: this.progression.xp,
      ...this.inventory.toJSON(),
      hp: this.hp ?? Number.MAX_SAFE_INTEGER,
      mana: this.mana ?? Number.MAX_SAFE_INTEGER,
      quests: this.quests.toJSON(),
      openedChests: [...this.openedChests],
      flags: [...this.flags],
      fallenWolves: [...this.fallenWolves],
      satchel: this.satchel,
      shelf: { ...this.shelf },
      map: this.map,
      spawn: this.spawn,
    };
  }

  // Stored in the game registry so every scene can reach it.
  static get(game: Phaser.Game): GameState {
    const state = game.registry.get(REGISTRY_KEY) as GameState | undefined;
    if (!state) throw new Error('No game in progress');
    return state;
  }

  static set(game: Phaser.Game, state: GameState): void {
    game.registry.set(REGISTRY_KEY, state);
  }
}
