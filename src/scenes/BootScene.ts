import Phaser from 'phaser';
import { UI_FONT, SoundKey, TextureKey } from '../assets';
import { classIdFromUrl } from '../data/classes';
import { MAP_IDS, mapPath } from '../data/maps';
import { GameState } from '../state/GameState';
import { GAME_HEIGHT, GAME_WIDTH, TILE_SIZE } from '../config';
import { createAnimations } from '../entities/animations';
import { createGeneratedTextures } from './generatedTextures';

/** People (both classes and every villager) use detailed 48x48 frames. */
const CHAR_FRAME = TILE_SIZE * 3;

/** [textureKey, path, frameSize]. Characters are 48x48; props/enemies stay 16x16. */
const SPRITESHEETS: readonly (readonly [string, string, number])[] = [
  [TextureKey.Player, 'assets/sprites/player.png', CHAR_FRAME],
  [TextureKey.PlayerArcanist, 'assets/sprites/player-arcanist.png', CHAR_FRAME],
  [TextureKey.PlayerHunter, 'assets/sprites/player-hunter.png', CHAR_FRAME],
  [TextureKey.NpcGuildmaster, 'assets/sprites/npc-guildmaster.png', CHAR_FRAME],
  [TextureKey.NpcAssistant, 'assets/sprites/npc-assistant.png', CHAR_FRAME],
  [TextureKey.NpcMerchant, 'assets/sprites/npc-merchant.png', CHAR_FRAME],
  [TextureKey.NpcVillager, 'assets/sprites/npc-villager.png', CHAR_FRAME],
  [TextureKey.NpcHerbalist, 'assets/sprites/npc-herbalist.png', CHAR_FRAME],
  // Run cycles (8 frames per direction), same 48px frame as the idle sheets.
  [TextureKey.PlayerArcanistRun, 'assets/sprites/player-arcanist-run.png', CHAR_FRAME],
  [TextureKey.PlayerHunterRun, 'assets/sprites/player-hunter-run.png', CHAR_FRAME],
  [TextureKey.Crystal, 'assets/sprites/crystal.png', TILE_SIZE],
  [TextureKey.Shrine, 'assets/sprites/shrine.png', TILE_SIZE],
  [TextureKey.Chest, 'assets/sprites/chest.png', TILE_SIZE],
  [TextureKey.Slime, 'assets/sprites/slime.png', TILE_SIZE],
  [TextureKey.Wolf, 'assets/sprites/wolf.png', TILE_SIZE],
] as const;

/** Loads every asset, builds animations and generated textures, then starts the game. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.showProgressBar();

    this.load.image(TextureKey.Tiles, 'assets/tilesets/placeholder.png');
    this.load.image(TextureKey.Barrier, 'assets/sprites/barrier.png');
    this.load.spritesheet(TextureKey.MireHeart, 'assets/sprites/mire-heart.png', {
      frameWidth: TILE_SIZE * 2,
      frameHeight: TILE_SIZE * 2,
    });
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
      document.fonts.load(`8px "${UI_FONT}"`),
      document.fonts.load(`700 16px "${UI_FONT}"`),
    ])
      .catch((error: unknown) => console.warn('UI font failed to load', error))
      .finally(() => {
        const classId = classIdFromUrl();
        // ?class=hunter starts a fresh game with that class (handy for testing).
        if (classId) {
          GameState.set(this.game, GameState.newGame(classId));
          this.scene.start('World');
        } else this.scene.start('ClassSelect');
      });
  }

  private showProgressBar(): void {
    const width = 160;
    const x = (GAME_WIDTH - width) / 2;
    const y = GAME_HEIGHT / 2;
    this.add.rectangle(x, y, width, 6, 0x2a2438).setOrigin(0, 0.5);
    const bar = this.add.rectangle(x, y, 0, 6, 0xe8c46a).setOrigin(0, 0.5);
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      bar.width = width * progress;
    });
  }
}
