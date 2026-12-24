import Phaser from 'phaser';
import { CLASSES, type ClassId } from '../data/classes';
import { ITEMS, type ItemId } from '../data/items';
import { MAP_IDS, type MapId } from '../data/maps';
import { isBoss } from '../entities/enemies/Boss';
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '../config';
import { QUESTS } from '../data/quests';
import { barrierFlag, crystalFlag } from '../scenes/world/DungeonFeatures';
import { LIGHT_ORB, spellFlag } from '../data/spells';
import { GameState } from '../state/GameState';
import { InputMap } from '../systems/InputMap';
import { useDevSave } from '../systems/save';
import { MenuList, type MenuItem } from '../ui/MenuList';
import { panel } from '../ui/panel';
import { OUTLINE, TEXT } from '../ui/text';
import type { WorldScene } from '../scenes/WorldScene';
import { CHECKPOINTS, findCheckpoint, saveForCheckpoint, type Checkpoint } from './checkpoints';

export const DEV_SCENE_KEY = 'Dev';

export interface DevSceneData {
  /** Resume only the scenes paused by the menu. */
  returnTo: string[];
  page?: Page;
  classId?: ClassId;
}

type Page = 'story' | 'warp' | 'cheats';
const PAGES: Page[] = ['story', 'warp', 'cheats'];
const PAGE_NAMES: Record<Page, string> = {
  story: 'Story checkpoints',
  warp: 'Warp',
  cheats: 'Cheats',
};

/** Where to put the player in each map. Not every map has a spawn called "start". */
const WARP_SPAWNS: Partial<Record<MapId, string>> = {
  'whispering-woods': 'from-village',
  'whisperroot-hollow': 'from-woods',
  'ashen-glade': 'from-village',
  home: 'bedside',
};

/**
 * The developer menu: drop into any point of the story, warp anywhere, and cheat.
 *
 * It is added to the game only in development builds (see installDevMenu), so none of this
 * reaches players. Changes go to a separate development save.
 */
export class DevScene extends Phaser.Scene {
  private controls!: InputMap;
  private menu!: MenuList;
  private balanceIndex = -1;
  private note!: Phaser.GameObjects.Text;
  private page: Page = 'story';
  private returnTo: string[] = [];
  private classId: ClassId = 'arcanist';

  constructor() {
    super(DEV_SCENE_KEY);
  }

  create(data: DevSceneData): void {
    this.page = data.page ?? 'story';
    this.returnTo = data.returnTo;
    this.classId = data.classId ?? this.currentClass();
    this.controls = new InputMap(this);
    this.input.setDefaultCursor('default');
    // Added after boot, so this scene misses the camera set-up main.ts does for the rest.
    this.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.72).setOrigin(0);
    panel(this, 16, 10, GAME_WIDTH - 32, GAME_HEIGHT - 20);
    this.add
      .text(GAME_WIDTH / 2, 18, 'Developer menu', { ...TEXT.title, color: '#9fe8ff' })
      .setOrigin(0.5, 0);
    this.note = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 32, '', {
        ...TEXT.small,
        ...OUTLINE,
        color: '#b9aed0',
        align: 'center',
        wordWrap: { width: GAME_WIDTH - 60 },
      })
      .setOrigin(0.5, 0);

    // The story page is a long list; the usual spacing runs off the panel.
    const items = this.items();
    this.balanceIndex = this.page === 'cheats' ? items.length - 2 : -1;
    this.menu = new MenuList(
      this,
      items,
      GAME_WIDTH / 2,
      36,
      'center',
      this.page === 'story' ? 9 : 11,
    );
  }

  override update(): void {
    this.controls.update();
    if (this.controls.justPressed('pause')) {
      this.close();
      return;
    }
    this.menu.update(this.controls);
    this.note.setText(this.noteFor(this.menu.selectedIndex));
  }

  // --- Pages ----------------------------------------------------------------------------------

  private items(): MenuItem[] {
    const switcher: MenuItem = {
      label: () => `Page: ${PAGE_NAMES[this.page]}`,
      onAdjust: (direction) => {
        const next = Phaser.Math.Wrap(PAGES.indexOf(this.page) + direction, 0, PAGES.length);
        this.scene.restart({ ...this.menuState(), page: PAGES[next] } satisfies DevSceneData);
      },
    };
    const back: MenuItem = { label: () => 'Close', onSelect: () => this.close() };
    switch (this.page) {
      case 'story':
        return [switcher, ...this.storyItems(), back];
      case 'warp':
        return [switcher, ...this.warpItems(), back];
      case 'cheats':
        return [
          switcher,
          ...this.cheatItems().map((item) => ({
            ...item,
            onSelect: () => {
              if (!this.hasGame()) return;
              useDevSave();
              item.onSelect?.();
            },
          })),
          {
            label: () => 'Open balance lab',
            onSelect: () => window.open('./balance.html', '_blank', 'noopener'),
          },
          back,
        ];
    }
  }

  private storyItems(): MenuItem[] {
    return [
      {
        label: () => `Class: ${CLASSES[this.classId].name}`,
        onAdjust: () => {
          this.classId = this.classId === 'arcanist' ? 'hunter' : 'arcanist';
        },
      },
      ...CHECKPOINTS.map((checkpoint) => ({
        label: () => checkpoint.name,
        onSelect: () => this.jumpTo(checkpoint),
      })),
    ];
  }

  private warpItems(): MenuItem[] {
    return MAP_IDS.map((id) => ({
      label: () => id,
      onSelect: () => {
        if (!this.hasGame()) return;
        useDevSave();
        (this.scene.get('World') as WorldScene).saveGame();
        this.startWorld(id, WARP_SPAWNS[id] ?? 'start');
      },
    }));
  }

  private cheatItems(): MenuItem[] {
    const world = () => this.scene.get('World') as WorldScene;
    return [
      {
        label: () => `God mode: ${this.state()?.godMode ? 'on' : 'off'}`,
        onSelect: () => {
          const state = this.state();
          if (state) state.godMode = !state.godMode;
        },
      },
      { label: () => 'Heal and refill', onSelect: () => this.healUp() },
      {
        label: () => 'Give 500 gold and full potions',
        onSelect: () => {
          const player = this.player();
          player?.inventory.addGold(500);
          player?.inventory.addPotions(9);
        },
      },
      {
        label: () => 'Give every item',
        onSelect: () => {
          const player = this.player();
          if (!player) return;
          for (const id of Object.keys(ITEMS) as ItemId[]) player.inventory.add(id);
          player.refreshStats();
        },
      },
      { label: () => 'Reach max level', onSelect: () => this.player()?.gainXp(9999) },
      {
        label: () => 'Learn the Light Orb',
        onSelect: () => this.state()?.flags.add(spellFlag(LIGHT_ORB.id)),
      },
      {
        label: () => 'Defeat every enemy here',
        onSelect: () => {
          const scene = world();
          for (const enemy of scene.activeEnemies) {
            enemy.takeHit(scene.time.now, Number.MAX_SAFE_INTEGER, { x: enemy.x, y: enemy.y }, 0);
          }
        },
      },
      {
        label: () => 'Wake the boss here',
        onSelect: () => {
          const scene = world();
          for (const enemy of scene.activeEnemies) {
            if (isBoss(enemy)) enemy.activate(scene.time.now);
          }
          this.close();
        },
      },
      {
        label: () => 'Replay the glade incident',
        onSelect: () => this.jumpTo(findCheckpoint('ambush')!),
      },
      { label: () => 'Clear the Redwash, go to the stairs', onSelect: () => this.clearRedwash() },
    ];
  }

  private noteFor(index: number): string {
    if (this.page === 'story') {
      // Row 0 is the page switcher and row 1 the class, so checkpoints start at 2.
      const checkpoint = CHECKPOINTS[index - 2];
      if (checkpoint) return checkpoint.note;
      return 'Left / right to change page. Checkpoints use a separate test save.';
    }
    if (index === this.balanceIndex)
      return 'Compare combat and progression in a new tab. No save needed.';
    if (!this.hasGame()) return 'Start a game or choose a story checkpoint first.';
    if (this.page === 'warp') return 'Keeps the current playthrough and moves it to this map.';
    return 'Changes use a separate test save. Reload without ?dev to return to normal.';
  }

  // --- Doing things ---------------------------------------------------------------------------

  private jumpTo(checkpoint: Checkpoint): void {
    const state = GameState.fromSave(saveForCheckpoint(checkpoint, this.classId));
    GameState.set(this.game, state);
    useDevSave();
    this.startWorld(checkpoint.map, checkpoint.spawn);
  }

  /** Lamps lit, ward down, clues read, nothing left alive, and only Rowan still to be told. */
  private clearRedwash(): void {
    const start = findCheckpoint('red-road')!;
    const lamps = ['lamp-west', 'lamp-east', 'lamp-north'];
    // Creatures come from the map, so they can only be cleared once it is up.
    const world = this.scene.get('World') as WorldScene;
    world.events.once(Phaser.Scenes.Events.CREATE, () => {
      for (const enemy of [...world.activeEnemies])
        enemy.takeHit(world.time.now, Number.MAX_SAFE_INTEGER, { x: enemy.x, y: enemy.y }, 0);
    });
    this.jumpTo({
      ...start,
      spawn: 'steps',
      active: {
        quest: 'the-red-road',
        step: QUESTS['the-red-road'].objectives.length - 1,
      },
      flags: [
        ...(start.flags ?? []),
        ...lamps.map((lamp) => crystalFlag('redwash/' + lamp)),
        barrierFlag('redwash/steps-ward'),
      ],
    });
  }

  private startWorld(map: MapId, spawn: string): void {
    // A jump can come from a paused inventory, a cutaway or a conversation.
    // Discard their callbacks and let World create a fresh HUD.
    for (const scene of this.game.scene.getScenes(false)) {
      if (scene !== this && (scene.sys.isPaused() || scene.sys.isSleeping())) {
        this.scene.stop(scene.scene.key);
      }
    }
    this.scene.start('World', { map, spawn });
  }

  private healUp(): void {
    const player = this.player();
    if (!player) return;
    player.health.reset();
    player.mana.reset();
  }

  close(): void {
    this.scene.stop();
    for (const key of this.returnTo) this.scene.resume(key);
  }

  private menuState(): DevSceneData {
    return { returnTo: this.returnTo, page: this.page, classId: this.classId };
  }

  private hasGame(): boolean {
    return this.scene.isPaused('World') || this.scene.isActive('World');
  }

  private state(): GameState | null {
    try {
      return GameState.get(this.game);
    } catch {
      return null;
    }
  }

  private player() {
    return this.hasGame() ? (this.scene.get('World') as WorldScene).getPlayer() : null;
  }

  private currentClass(): ClassId {
    return this.state()?.classDef.id ?? 'arcanist';
  }
}
