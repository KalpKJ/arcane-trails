import Phaser from 'phaser';
import { MapKey, TextureKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH, TILE_SIZE } from '../config';
import { createAnimations } from '../entities/animations';

/** Loads every asset, builds animations and small generated textures, then starts the game. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.showProgressBar();

    this.load.image(TextureKey.Tiles, 'assets/tilesets/placeholder.png');
    this.load.tilemapTiledJSON(MapKey.TestMeadow, 'assets/maps/test-meadow.tmj');
    this.load.spritesheet(TextureKey.Player, 'assets/sprites/player.png', {
      frameWidth: TILE_SIZE,
      frameHeight: TILE_SIZE,
    });
    this.load.spritesheet(TextureKey.Wolf, 'assets/sprites/wolf.png', {
      frameWidth: TILE_SIZE,
      frameHeight: TILE_SIZE,
    });
    this.load.spritesheet(TextureKey.Slime, 'assets/sprites/slime.png', {
      frameWidth: TILE_SIZE,
      frameHeight: TILE_SIZE,
    });
  }

  create(): void {
    this.createGeneratedTextures();
    createAnimations(this);
    this.scene.start('World');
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

  /** Tiny effect textures that don't need to be drawn by hand. */
  private createGeneratedTextures(): void {
    const g = this.make.graphics({}, false);

    g.fillStyle(0xffffff).fillRect(0, 0, 2, 2);
    g.generateTexture(TextureKey.Pixel, 2, 2);
    g.clear();

    // A crescent pointing right (+x); rotated to the attack direction at runtime.
    const size = 28;
    const c = size / 2;
    g.lineStyle(3, 0xffffff, 1);
    g.beginPath();
    g.arc(c, c, 10, -1.2, 1.2);
    g.strokePath();
    g.lineStyle(1, 0xcfe8ff, 1);
    g.beginPath();
    g.arc(c, c, 7, -0.9, 0.9);
    g.strokePath();
    g.generateTexture(TextureKey.Slash, size, size);

    g.destroy();
  }
}
