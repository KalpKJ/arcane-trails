import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

/** Placeholder scene proving the toolchain works. Replaced by the real loader in phase 1. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'Arcane Trails', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#e8e1c8',
      })
      .setOrigin(0.5);
  }
}
