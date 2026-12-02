import Phaser from 'phaser';
import { MapKey, PIXEL_FONT, SoundKey, TextureKey } from '../assets';
import { classIdFromUrl } from '../data/classes';
import { GAME_HEIGHT, GAME_WIDTH, TILE_SIZE } from '../config';
import { createAnimations } from '../entities/animations';
import { createGeneratedTextures } from './generatedTextures';

const SPRITESHEETS = [
  [TextureKey.Player, 'assets/sprites/player.png'],
  [TextureKey.PlayerArcanist, 'assets/sprites/player-arcanist.png'],
  [TextureKey.PlayerHunter, 'assets/sprites/player-hunter.png'],
  [TextureKey.Chest, 'assets/sprites/chest.png'],
  [TextureKey.Slime, 'assets/sprites/slime.png'],
  [TextureKey.Wolf, 'assets/sprites/wolf.png'],
] as const;

/** Loads every asset, builds animations and generated textures, then starts the game. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.showProgressBar();

    this.load.image(TextureKey.Tiles, 'assets/tilesets/placeholder.png');
    this.load.tilemapTiledJSON(MapKey.TestMeadow, 'assets/maps/test-meadow.tmj');
    for (const [key, path] of SPRITESHEETS) {
      this.load.spritesheet(key, path, { frameWidth: TILE_SIZE, frameHeight: TILE_SIZE });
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
    document.fonts
      .load(`8px "${PIXEL_FONT}"`)
      .catch((error: unknown) => console.warn('Pixel font failed to load', error))
      .finally(() => {
        const classId = classIdFromUrl();
        if (classId) this.scene.start('World', { classId });
        else this.scene.start('ClassSelect');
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
