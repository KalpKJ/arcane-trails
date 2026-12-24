import Phaser from 'phaser';
import { GameState } from '../state/GameState';
import { PROLOGUE_AUDIO } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { TITLE_MUSIC } from '../data/music';
import { getMusic } from '../systems/music/MusicPlayer';
import { settings } from '../systems/settings';
import { OUTLINE, TEXT } from '../ui/text';
import { DURATION, MORNING, Prologue } from './prologue/film';
import { ease, random } from './prologue/pixels';

const FRAME = 'prologue-frame';
const FPS = 30;
const FADE_MS = 400;

/** New Game only. The story clock is shared by the animation, captions and sound. */
export class CutsceneScene extends Phaser.Scene {
  private film?: Prologue;
  private frame!: Phaser.Textures.CanvasTexture;
  private opening!: Phaser.GameObjects.Text;
  private thought!: Phaser.GameObjects.Text;
  private voice!: Phaser.GameObjects.Container;
  private redactionOffset = 0;
  private blocks!: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  private lastFrame = -1;
  private leaving = false;
  private stems: (Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound)[] = [];

  constructor() {
    super('Cutscene');
  }

  create(): void {
    this.elapsed = 0;
    this.lastFrame = -1;
    this.leaving = false;
    this.input.enabled = true;
    this.input.setDefaultCursor('default');
    this.film = new Prologue((key) => this.textures.get(key).getSourceImage() as HTMLImageElement);
    this.frame = this.textures.createCanvas(FRAME, GAME_WIDTH, GAME_HEIGHT)!;
    this.add.image(0, 0, FRAME).setOrigin(0);
    this.captions();
    this.draw(0);
    getMusic(this.game).stop();
    const { musicVolume, sfxVolume } = settings.get();
    for (const [key, volume] of [
      [PROLOGUE_AUDIO.score, musicVolume * 0.38],
      [PROLOGUE_AUDIO.effects, sfxVolume * 0.62],
    ] as const) {
      if (!this.cache.audio.exists(key)) continue;
      const sound = this.sound.add(key, { volume });
      if (
        sound instanceof Phaser.Sound.WebAudioSound ||
        sound instanceof Phaser.Sound.HTML5AudioSound
      ) {
        sound.play();
        this.stems.push(sound);
      }
    }
    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.keyDown, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.finish, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.keyDown, this);
      this.input.off(Phaser.Input.Events.POINTER_DOWN, this.finish, this);
      for (const sound of this.stems) sound.destroy();
      this.stems = [];
      this.film = undefined;
      this.textures.remove(FRAME);
    });
  }

  private keyDown(event: KeyboardEvent) {
    if (!event.repeat) this.finish();
  }

  override update(_time: number, delta: number) {
    if (this.leaving) return;
    const sound = this.stems.find((s) => s.isPlaying && s.seek > 0);
    // The audio clock survives dropped frames. Without sound, use game time.
    const next = this.elapsed + delta / 1000;
    this.elapsed = sound && sound.seek >= this.elapsed ? sound.seek : next;
    if (this.elapsed >= DURATION) {
      this.finish();
      return;
    }
    const index = Math.floor(this.elapsed * FPS);
    if (index !== this.lastFrame) this.draw(index);
  }

  private draw(index: number) {
    const t = index / FPS;
    this.lastFrame = index;
    this.film?.draw(this.frame.context, t);
    this.frame.refresh();
    this.opening.setAlpha(ease(0.1, 0.62, t) * (1 - ease(3.14, 3.8, t)));
    this.voice.setAlpha(ease(11.47, 12.12, t) * (1 - ease(15.44, 16, t)));
    this.thought.setAlpha(ease(19.64, 20.28, t) * (1 - ease(MORNING - 0.44, MORNING, t)));
    if (this.voice.alpha > 0) this.redact(Math.floor(t * 11));
  }

  private captions() {
    const style = {
      ...TEXT.title,
      ...OUTLINE,
      fontSize: '13px',
      align: 'center' as const,
      lineSpacing: 3,
    };
    this.opening = this.add
      .text(240, 123, 'The last night of the world,\nand you are the brightest thing in it.', style)
      .setOrigin(0.5);
    this.thought = this.add
      .text(
        240,
        126,
        '...not me, then. Someone after me.\n\nWhoever you are — don’t let him tell you it’s a job.',
        style,
      )
      .setOrigin(0.5);
    this.voice = this.add.container(240, 213);
    this.blocks = this.add.graphics();
    const words = this.add
      .text(0, 0, 'shall punish you for your grave sin of', style)
      .setOrigin(0.5);
    this.redactionOffset = Math.ceil(words.width / 2);
    const end = this.redactionOffset + 51;
    this.voice.add([
      this.add.rectangle(0, 0, end * 2 + 34, 27, 0x0b0714, 0.82),
      words,
      this.add.text(-end, 0, 'I', style).setOrigin(1, 0.5),
      this.add.text(end, 0, '.', style).setOrigin(0, 0.5),
      this.blocks,
    ]);
    this.add
      .text(GAME_WIDTH - 7, GAME_HEIGHT - 6, 'any key to skip', {
        ...TEXT.small,
        ...OUTLINE,
        color: '#d8c8ad',
      })
      .setOrigin(1);
  }

  // Two fixed-width fields. Neither the font nor the noise can leak a name's length.
  private redact(frame: number) {
    this.blocks.clear();
    const half = this.redactionOffset;
    for (const side of [-1, 1])
      for (let i = 0; i < 21; i++) {
        const x = side * (half + 5 + i * 2);
        const v = random(frame * 81 + side * i);
        this.blocks.fillStyle(0xffddab, 0.46 + v * 0.54).fillRect(x, -5, 2, 10);
        this.blocks.fillStyle(0x320f24, 0.78).fillRect(x, Math.floor(v * 9) - 5, 2, 2);
      }
  }

  private finish() {
    if (this.leaving) return;
    this.leaving = true;
    this.input.enabled = false;
    for (const stem of this.stems) this.tweens.add({ targets: stem, volume: 0, duration: FADE_MS });
    this.cameras.main.fadeOut(FADE_MS, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      getMusic(this.game).play(TITLE_MUSIC);
      // Any existing save is replaced by the first autosave.
      GameState.set(this.game, GameState.newRecruit());
      this.scene.start('World', { wakeUp: true });
    });
  }
}
