import { brookStrips, elevations } from '../data/willowbrook';
import { REDWASH_ART } from '../data/redwash';
import { hollowStrips } from '../data/hollow';
import { woodStrips } from '../data/woods';
import Phaser from 'phaser';
import { PROLOGUE_AUDIO, DISPLAY_FONT, UI_FONT, SoundKey, TextureKey } from '../assets';
import { GRID } from '../data/visuals';
import { classIdFromUrl } from '../data/classes';
import { ITEMS } from '../data/items';
import { INTERIORS, MAP_IDS, mapPath } from '../data/maps';
import { GameState } from '../state/GameState';
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE, TILE_SIZE } from '../config';
import { createAnimations } from '../entities/animations';
import { createGeneratedTextures } from './generatedTextures';
import { SCENERY } from './world/scenery';
import { SLOT_ICON_ART } from '../ui/slotIcons';

/** People (both classes and every villager) use detailed 48x48 frames. */
const CHAR_FRAME = GRID.person;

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
  // Run cycles (8 frames per direction), same 48px frame as the idle sheets.
  [TextureKey.PlayerArcanistRun, 'assets/sprites/player-arcanist-run.png', CHAR_FRAME],
  [TextureKey.PlayerHunterRun, 'assets/sprites/player-hunter-run.png', CHAR_FRAME],
  [TextureKey.PlayerArcanistAttack, 'assets/sprites/player-arcanist-attack.png', CHAR_FRAME],
  [TextureKey.PlayerHunterAttack, 'assets/sprites/player-hunter-attack.png', CHAR_FRAME],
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
    for (const name of ['ground', 'sun', ...Object.values(elevations)])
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
    this.load.image(TextureKey.CutCity, 'assets/cutscene/city-burning.png');
    this.load.image(TextureKey.CutFace, 'assets/cutscene/face.png');
    this.load.image(TextureKey.CutAdventurer, 'assets/cutscene/adventurer.png');
    this.load.image(TextureKey.CutDragon, 'assets/cutscene/dragon.png');
    this.load.image(TextureKey.CutHooded, 'assets/cutscene/hooded-man.png');
    this.load.image(TextureKey.CutBedroom, 'assets/cutscene/bedroom.png');
    this.load.image(TextureKey.CutAsleep, 'assets/cutscene/asleep.png');
    this.load.image(TextureKey.CutYawning, 'assets/cutscene/yawning.png');
    this.load.image(TextureKey.CutSpar, 'assets/cutscene/train-spar.png');
    this.load.image(TextureKey.CutMeditate, 'assets/cutscene/train-meditate.png');
    this.load.image(TextureKey.CutMagic, 'assets/cutscene/train-magic.png');
    for (const key of Object.values(PROLOGUE_AUDIO))
      this.load.audio(key, 'assets/audio/' + key + '.mp3');
    for (const id of ['arcanist', 'hunter'])
      this.load.image('class-' + id, 'assets/class/' + id + '.png');
    this.load.image('title-forest', 'assets/title.webp');
    // Boot starts before main.ts can attach its camera hook, so scale this one here:
    // the loading screen is drawn during preload and would otherwise sit unscaled.
    this.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.showLoadingScreen();

    this.load.image(TextureKey.Tiles, 'assets/tilesets/placeholder.png');
    // Drawn symbols for the ability slots. The 20px cut fits inside the 26px socket, and
    // the projectile textures keep their own small generated art out in the world.
    for (const name of SLOT_ICON_ART) {
      this.load.image(`icon-${name}`, `assets/sprites/items/${name}-small.png`);
    }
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
    // lying on the ground. Items with no art of their own fall back to a generated icon.
    for (const item of Object.values(ITEMS)) {
      if (!item.icon) continue;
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
    createAnimations(this);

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

  /** A themed loading screen: title, a framed progress bar, percentage and a rotating tip. */
  private showLoadingScreen(): void {
    const cx = GAME_WIDTH / 2;
    const font = `"${UI_FONT}", sans-serif`;

    // Warm, slightly-lit backdrop so the bare loader doesn't flash plain black.
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x16121d).setOrigin(0, 0);
    this.add
      .rectangle(cx, 96, 220, 220, 0x37506a)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.12);

    // A small arcane sigil above the title, drawn so we need no loaded texture yet.
    const sigil = this.add.graphics({ x: cx, y: 70 });
    sigil.lineStyle(2, 0xe8c46a, 0.9).strokeCircle(0, 0, 16);
    sigil.lineStyle(1, 0x9fc0ff, 0.8).strokeCircle(0, 0, 10);
    sigil.fillStyle(0xfff2c0, 1).fillCircle(0, 0, 3);
    this.tweens.add({ targets: sigil, angle: 360, duration: 6000, repeat: -1 });

    this.add
      .text(cx, 114, 'Arcane Trails', {
        fontFamily: font,
        fontSize: '24px',
        fontStyle: '700',
        color: '#e8c46a',
        resolution: RENDER_SCALE,
      })
      .setOrigin(0.5)
      .setStroke('#1a1420', 4);
    this.add
      .text(cx, 138, 'An adventure in Willowbrook', {
        fontFamily: font,
        fontSize: '8px',
        color: '#b9aed0',
        resolution: RENDER_SCALE,
      })
      .setOrigin(0.5);

    // Framed progress bar.
    const barWidth = 200;
    const barX = cx - barWidth / 2;
    const barY = 176;
    this.add.rectangle(cx, barY, barWidth + 4, 12, 0x000000, 0.35).setStrokeStyle(1, 0x5a4f73);
    const fill = this.add.rectangle(barX + 1, barY, 0, 8, 0xe8c46a).setOrigin(0, 0.5);

    const percent = this.add
      .text(cx, barY + 18, '0%', {
        fontFamily: font,
        fontSize: '8px',
        color: '#f2ead3',
        resolution: RENDER_SCALE,
      })
      .setOrigin(0.5);

    const tips = [
      'Space attacks, Shift dodges - fight while you move.',
      'Potions are scarce. Save them for the Hollow.',
      'Lumen crystals wake to the Light Orb.',
      'A well-timed dodge slips through a wolf’s leap.',
    ];
    this.add
      .text(cx, GAME_HEIGHT - 24, tips[Math.floor(Math.random() * tips.length)], {
        fontFamily: font,
        fontSize: '8px',
        color: '#8a7fa8',
        align: 'center',
        resolution: RENDER_SCALE,
      })
      .setOrigin(0.5);

    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      fill.width = (barWidth - 2) * progress;
      percent.setText(`${Math.round(progress * 100)}%`);
    });
  }
}
