import { brookStrips, elevations } from '../data/willowbrook';
import { REDWASH_ART } from '../data/redwash';
import { hollowStrips } from '../data/hollow';
import { woodStrips } from '../data/woods';
import Phaser from 'phaser';
import { DISPLAY_FONT, UI_FONT, SoundKey, TextureKey } from '../assets';
import { GRID, HERO_CELL, UI } from '../data/visuals';
import { classIdFromUrl } from '../data/classes';
import { EFFECTS } from '../data/effects';
import { ITEMS } from '../data/items';
import { INTERIORS, MAP_IDS, mapPath } from '../data/maps';
import { GameState } from '../state/GameState';
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE, TILE_SIZE } from '../config';
import { createAnimations } from '../entities/animations';
import { createEffects } from '../entities/effects';
import { createGeneratedTextures } from './generatedTextures';
import { SCENERY } from './world/scenery';
import { diamond } from '../ui/glyphs';
import { SLOT_ICON_ART } from '../ui/slotIcons';

/** People (both classes and every villager) use detailed 48x48 frames. */
const CHAR_FRAME = GRID.person;

/** The classes in motion. See HERO_CELL for why these are larger than everybody else. */
const HERO_ACTIONS = [
  [TextureKey.PlayerArcanistWalk, 'assets/sprites/player-arcanist-walk.png', HERO_CELL.size],
  [TextureKey.PlayerHunterWalk, 'assets/sprites/player-hunter-walk.png', HERO_CELL.size],
  [TextureKey.PlayerArcanistRun, 'assets/sprites/player-arcanist-run.png', HERO_CELL.size],
  [TextureKey.PlayerHunterRun, 'assets/sprites/player-hunter-run.png', HERO_CELL.size],
  [TextureKey.PlayerArcanistAttack, 'assets/sprites/player-arcanist-attack.png', HERO_CELL.size],
  [TextureKey.PlayerHunterAttack, 'assets/sprites/player-hunter-attack.png', HERO_CELL.size],
] as const;

/** [textureKey, path, frameSize]. Characters are 48x48, enemies 32x32, props 16x16. */
const SPRITESHEETS: readonly (readonly [string, string, number])[] = [
  [TextureKey.Morning, 'assets/sprites/morning.png', CHAR_FRAME],
  [TextureKey.PlayerPlain, 'assets/sprites/player-plain.png', CHAR_FRAME],
  [TextureKey.Player, 'assets/sprites/player.png', CHAR_FRAME],
  [TextureKey.PlayerArcanist, 'assets/sprites/player-arcanist.png', CHAR_FRAME],
  [TextureKey.PlayerHunter, 'assets/sprites/player-hunter.png', CHAR_FRAME],
  [TextureKey.NpcGuildmaster, 'assets/sprites/npc-guildmaster.png', CHAR_FRAME],
  [TextureKey.NpcAssistant, 'assets/sprites/npc-assistant.png', CHAR_FRAME],
  [TextureKey.NpcMerchant, 'assets/sprites/npc-merchant.png', CHAR_FRAME],
  [TextureKey.NpcVillager, 'assets/sprites/npc-villager.png', CHAR_FRAME],
  [TextureKey.NpcHerbalist, 'assets/sprites/npc-herbalist.png', CHAR_FRAME],
  [TextureKey.NpcChildBoy, 'assets/sprites/npc-child-boy.png', CHAR_FRAME],
  [TextureKey.NpcChildGirl, 'assets/sprites/npc-child-girl.png', CHAR_FRAME],
  [TextureKey.NpcBram, 'assets/sprites/npc-bram.png', CHAR_FRAME],
  [TextureKey.GreyFigureChannel, 'assets/sprites/grey-figure-channel.png', 62],
  [TextureKey.NpcChildBoyRun, 'assets/sprites/npc-child-boy-run.png', CHAR_FRAME],
  [TextureKey.NpcChildGirlRun, 'assets/sprites/npc-child-girl-run.png', CHAR_FRAME],
  ...HERO_ACTIONS,
  [TextureKey.Crystal, 'assets/sprites/crystal.png', TILE_SIZE],
  [TextureKey.Shrine, 'assets/sprites/shrine.png', TILE_SIZE],
  [TextureKey.Chest, 'assets/sprites/chest.png', GRID.chest],
  // Enemies are real art built from the PixelLab exports (tools/build-enemy-sheets.py).
  [TextureKey.Slime, 'assets/sprites/slime.png', TILE_SIZE * 2],
  [TextureKey.Wolf, 'assets/sprites/wolf.png', TILE_SIZE * 2],
  [TextureKey.AshenHowl, 'assets/sprites/rootbound-howl.png', TILE_SIZE * 4],
] as const;

/** Loads every asset, builds animations and generated textures, then starts the game. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    for (const name of ['ground', 'glade', 'sun', ...Object.values(elevations)])
      this.load.image('brook-' + name, 'assets/willowbrook/' + name + '.png');
    for (const [name, [frameWidth, frameHeight]] of Object.entries(brookStrips))
      this.load.spritesheet('brook-' + name, 'assets/willowbrook/' + name + '.png', {
        frameWidth,
        frameHeight,
      });
    this.load.image('wood-ground', 'assets/woods/ground.png');
    for (const [name, [frameWidth, frameHeight]] of Object.entries(woodStrips))
      this.load.spritesheet('wood-' + name, 'assets/woods/' + name + '.png', {
        frameWidth,
        frameHeight,
      });
    this.load.image('hollow-ground', 'assets/hollow/ground.png');
    for (const [name, [frameWidth, frameHeight]] of Object.entries(hollowStrips))
      this.load.spritesheet('hollow-' + name, 'assets/hollow/' + name + '.png', {
        frameWidth,
        frameHeight,
      });
    for (const name of REDWASH_ART)
      this.load.image('redwash-' + name, 'assets/redwash/' + name + '.png');
    for (const key of SCENERY) this.load.image(key, 'assets/sprites/' + key + '.png');
    for (const id of ['arcanist', 'hunter'])
      this.load.image('class-' + id, 'assets/class/' + id + '.png');
    this.load.image('title-forest', 'assets/title.webp');
    // Boot starts before main.ts can attach its camera hook, so scale this one here:
    // the loading screen is drawn during preload and would otherwise sit unscaled.
    this.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.showLoadingScreen();

    this.load.image(TextureKey.Tiles, 'assets/tilesets/placeholder.png');
    for (const [key, { frame }] of Object.entries(EFFECTS))
      this.load.spritesheet(key, `assets/effects/${key}.png`, {
        frameWidth: frame[0],
        frameHeight: frame[1],
      });
    // Drawn symbols for the ability slots. The 20px cut fits inside the 26px socket.
    for (const name of SLOT_ICON_ART) {
      this.load.image(`icon-${name}`, `assets/sprites/items/${name}-small.png`);
    }
    this.load.image('item-potion', 'assets/sprites/items/potion.png');
    for (const id of ['root-living', 'root-living-light', 'root-cut', 'root-spent', 'root-dead'])
      this.load.image(id, 'assets/sprites/' + id + '.png');
    this.load.atlas(
      'inventory-gear',
      'assets/sprites/inventory.png',
      'assets/sprites/inventory.json',
    );
    this.load.image('inventory-arch', 'assets/sprites/inventory-arch.png');
    this.load.image(TextureKey.WolfFallen, 'assets/sprites/wolf-fallen.png');
    // Item artwork, in both the sizes the game draws: 32px in the inventory and 20px
    // lying on the ground.
    for (const item of Object.values(ITEMS)) {
      const file = item.icon.replace(/^item-/, '');
      this.load.image(item.icon, `assets/sprites/items/${file}.png`);
      this.load.image(`${item.icon}-small`, `assets/sprites/items/${file}-small.png`);
    }
    this.load.spritesheet(TextureKey.Thresher, 'assets/sprites/thresher.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet(TextureKey.Rootling, 'assets/sprites/rootling.png', {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet(TextureKey.MireHeart, 'assets/sprites/mire-heart.png', {
      frameWidth: TILE_SIZE * 4,
      frameHeight: TILE_SIZE * 4,
    });
    this.load.spritesheet('waking', 'assets/sprites/waking.png', {
      frameWidth: 64,
      frameHeight: 80,
    });
    this.load.image('room-glade-aftermath', 'assets/maps/glade-aftermath.png');
    this.load.tilemapTiledJSON('glade-aftermath', mapPath('glade-aftermath'));
    this.load.image('room-old-well', 'assets/interiors/old-well.png');
    for (const id of INTERIORS) this.load.image('room-' + id, 'assets/interiors/' + id + '.png');
    this.load.image('counter', 'assets/interiors/desk.png');
    for (const id of MAP_IDS) this.load.tilemapTiledJSON(id, mapPath(id));
    for (const [key, path, frame] of SPRITESHEETS) {
      this.load.spritesheet(key, path, { frameWidth: frame, frameHeight: frame });
    }
    for (const key of Object.values(SoundKey)) {
      // File names match the keys without the "sfx-" prefix.
      this.load.audio(key, `assets/audio/sfx/${key.replace(/^sfx-/, '')}.wav`);
    }
  }

  create(): void {
    createGeneratedTextures(this);
    // Tell the renderer each of these is an ordinary 48px frame whose picture overhangs it. The
    // feet, the collision body and the depth then stay put through every change of pose.
    for (const [key] of HERO_ACTIONS)
      for (const frame of Object.values(
        this.textures.get(key).frames as Record<string, Phaser.Textures.Frame>,
      ))
        if (frame.name !== '__BASE')
          frame.setTrim(
            GRID.person,
            GRID.person,
            -HERO_CELL.left,
            -HERO_CELL.top,
            HERO_CELL.size,
            HERO_CELL.size,
          );
    createAnimations(this);
    createEffects(this);

    // Text drawn before the web font loads would use a fallback font and never update.
    Promise.all([
      document.fonts.load(`700 16px "${DISPLAY_FONT}"`),
      document.fonts.load(`500 8px "${UI_FONT}"`),
      document.fonts.load(`8px "${UI_FONT}"`),
      document.fonts.load(`700 16px "${UI_FONT}"`),
    ])
      .catch((error: unknown) => console.warn('UI font failed to load', error))
      .finally(() => {
        // The developer checkpoint loader handles its own class selection. Starting
        // a fresh game here first would overwrite the player's regular save.
        const checkpoint = import.meta.env.DEV && new URLSearchParams(location.search).has('dev');
        const classId = checkpoint ? null : classIdFromUrl();
        // ?class=hunter starts a fresh game with that class (handy for testing).
        if (classId) {
          const state = GameState.newGame(classId);
          state.dress(); // The developer shortcut skips the opening.
          GameState.set(this.game, state);
          this.scene.start('World');
        } else this.scene.start('Title');
      });
  }

  /** A bar and nothing else: the fonts and art for anything better are what is being loaded. */
  private showLoadingScreen(): void {
    const width = 160;
    const left = (GAME_WIDTH - width) / 2;
    const y = GAME_HEIGHT / 2;
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, UI.ink).setOrigin(0);
    this.add.rectangle(left, y, width, 2, UI.inset).setOrigin(0, 0.5);
    const fill = this.add.rectangle(left, y, 0, 2, UI.gold).setOrigin(0, 0.5);
    const ends = this.add.graphics();
    for (const x of [left - 7, left + width + 7]) diamond(ends, x, y, 2, UI.gold);
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      fill.width = width * progress;
    });
  }
}
