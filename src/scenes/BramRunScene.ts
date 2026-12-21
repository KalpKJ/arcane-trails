import Phaser from 'phaser';
import { SoundKey, TextureKey, TILESET_NAME } from '../assets';
import { characterAnim } from '../entities/animations';
import { playSfx } from '../systems/audio';
import { dressGround } from './world/scenery';
import { landmarks } from './world/village';

// A cutaway over the live guild scene. Loading Willowbrook as the playable map
// here would overwrite the player's checkpoint and move them away from Rowan.
export class BramRunScene extends Phaser.Scene {
  constructor() {
    super('BramRun');
  }
  create({ done }: { done: () => void }) {
    const map = this.make.tilemap({ key: 'willowbrook' });
    const tiles = map.addTilesetImage(TILESET_NAME, TextureKey.Tiles)!;
    const ground = map.createLayer('Ground', tiles)!;
    const walls = map.createLayer('Obstacles', tiles)!;
    const brook = dressGround(this, ground, walls, 'willowbrook');
    landmarks(this, map, walls, 'willowbrook', brook);
    const bram = this.add.sprite(144, 48, TextureKey.NpcBram).setDepth(500);
    const camera = this.cameras.main
      .setBounds(0, 0, map.widthInPixels, map.heightInPixels)
      .startFollow(bram, true, 0.17, 0.17);
    const trail = this.add
      .image(144, 0, TextureKey.LightGlow)
      .setTint(0xff913c)
      .setAlpha(0)
      .setDepth(450);
    for (const delay of [280, 980]) {
      this.time.delayedCall(delay, () => {
        playSfx(this, SoundKey.Explosion, 0.65);
        camera.shake(360, 0.009);
        bram.play(characterAnim.idle(TextureKey.NpcBram, 'up'));
        this.tweens.add({ targets: trail, alpha: 0.75, duration: 100, yoyo: true });
        for (let i = 0; i < 16; i++) {
          const ember = this.add.rectangle(144, 0, 2, 3, 0xffc575).setDepth(510);
          this.tweens.add({
            targets: ember,
            x: 90 + Math.random() * 108,
            y: 35 + Math.random() * 64,
            alpha: 0,
            duration: 750,
          });
        }
      });
    }
    const run = (direction: 'down' | 'right' | 'up') => () => {
      bram.play(characterAnim.walk(TextureKey.NpcBram, direction));
      bram.anims.timeScale = 1.75;
    };
    this.tweens.chain({
      targets: bram,
      tweens: [
        { y: 103, duration: 410, delay: 1600, onStart: run('down') },
        { x: 310, duration: 1110, onStart: run('right') },
        { x: 330, y: 177, duration: 540, onStart: run('down') },
        { x: 456, duration: 820, onStart: run('right') },
        { y: 145, alpha: 0, duration: 280, onStart: run('up') },
      ],
      onComplete: () => {
        this.scene.stop();
        done();
      },
    });
  }
}
