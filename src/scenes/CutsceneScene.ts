import Phaser from 'phaser';
import { GameState } from '../state/GameState';
import { PROLOGUE_AUDIO } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { getMusic } from '../systems/music/MusicPlayer';
import { settings } from '../systems/settings';
import { OUTLINE, TEXT } from '../ui/text';
import { Prologue } from './prologue/film';
import { DURATION, MORNING, BLAST, captionAt } from './prologue/timeline';
import { ease } from './prologue/pixels';

const FRAME = 'prologue-frame';
const FPS = 30;
const FADE_MS = 400;

/** New Game only. The story clock is shared by the animation, captions and sound. */
export class CutsceneScene extends Phaser.Scene {
  private film?: Prologue;
  private frame!: Phaser.Textures.CanvasTexture;
  private caption!: Phaser.GameObjects.Text;
  private backing!: Phaser.GameObjects.Rectangle;
  private skip!: Phaser.GameObjects.Text;
  private elapsed = 0;
  private lastFrame = -1;
  private leaving = false;
  private track?: Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;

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
    this.backing = this.add.rectangle(240, 229, 1, 1, 0x100c19, 0.86);
    this.caption = this.add
      .text(240, 229, '', {
        ...TEXT.title,
        ...OUTLINE,
        fontSize: '14px',
        align: 'center',
        lineSpacing: 2,
      })
      .setOrigin(0.5);
    this.skip = this.add
      .text(GAME_WIDTH - 7, GAME_HEIGHT - 5, 'any key to skip', {
        ...TEXT.small,
        ...OUTLINE,
        color: '#d8c8ad',
      })
      .setOrigin(1);
    this.draw(0);
    getMusic(this.game).stop();
    if (this.cache.audio.exists(PROLOGUE_AUDIO)) {
      const sound = this.sound.add(PROLOGUE_AUDIO, { volume: settings.get().sfxVolume });
      if (
        sound instanceof Phaser.Sound.WebAudioSound ||
        sound instanceof Phaser.Sound.HTML5AudioSound
      ) {
        this.track = sound;
        sound.play();
      }
    }
    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.keyDown, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.finish, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.keyDown, this);
      this.input.off(Phaser.Input.Events.POINTER_DOWN, this.finish, this);
      this.track?.destroy();
      this.track = undefined;
      this.film = undefined;
      this.textures.remove(FRAME);
    });
  }

  private keyDown(event: KeyboardEvent) {
    if (!event.repeat) this.finish();
  }

  override update(_time: number, delta: number) {
    if (this.leaving) return;
    const sound = this.track;
    // The audio clock survives dropped frames. Without sound, use game time.
    const next = this.elapsed + delta / 1000;
    this.elapsed = sound?.isPlaying && sound.seek > 0 ? sound.seek : next;
    if (this.elapsed >= DURATION) {
      this.enterHome();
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
    const cue = captionAt(t);
    this.skip.setVisible(t >= 5 && t < BLAST);
    this.caption.setVisible(!!cue);
    const title = t < 5;
    this.backing.setVisible(!!cue && !title);
    if (!cue) return;
    const [start, end, words] = cue;
    if (this.caption.text !== words) {
      this.caption.setText(words).setY(title ? 135 : 229);
      this.backing.setSize(this.caption.width + 26, this.caption.height + 9);
    }
    this.caption.setAlpha(
      title ? ease(start, start + 0.55, t) * (1 - ease(end - 0.55, end, t)) : 1,
    );
  }

  private enterHome() {
    this.leaving = true;
    GameState.set(this.game, GameState.newRecruit());
    this.scene.start('World', { wakeUp: true, seated: this.elapsed >= MORNING + 3 });
  }

  private finish() {
    if (this.leaving) return;
    this.leaving = true;
    this.input.enabled = false;
    if (this.track) this.tweens.add({ targets: this.track, volume: 0, duration: FADE_MS });
    this.cameras.main.fadeOut(FADE_MS, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.enterHome, this);
  }
}
