import Phaser from 'phaser';
import { GameState } from '../state/GameState';
import { PROLOGUE_AUDIO } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { TITLE_MUSIC } from '../data/music';
import { getMusic } from '../systems/music/MusicPlayer';
import { settings } from '../systems/settings';
import { OUTLINE, TEXT } from '../ui/text';
import { loadOpening } from './prologue/art';
import { FILM_SCALE, Prologue } from './prologue/film';
import { ease } from './prologue/pixels';
import { AT, CAPTIONS, type Voice } from './prologue/timeline';

const FRAME = 'prologue-frame';
const FPS = 30;
const FADE_MS = 400;

/** New Game only. The story clock is shared by the animation, captions and sound. */
export class CutsceneScene extends Phaser.Scene {
  private film?: Prologue;
  private frame!: Phaser.Textures.CanvasTexture;
  private lines: Phaser.GameObjects.Text[] = [];
  private elapsed = 0;
  private heard = 0;
  private lastFrame = -1;
  private leaving = false;
  private skipHint!: Phaser.GameObjects.Text;
  private stems: (Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound)[] = [];

  constructor() {
    super('Cutscene');
  }

  preload(): void {
    loadOpening(this);
  }

  create(): void {
    this.elapsed = 0;
    this.heard = 0;
    this.lastFrame = -1;
    this.leaving = false;
    this.input.enabled = true;
    this.input.setDefaultCursor('default');
    this.film = new Prologue(this.textures);
    this.frame = this.textures.createCanvas(
      FRAME,
      GAME_WIDTH * FILM_SCALE,
      GAME_HEIGHT * FILM_SCALE,
    )!;
    this.add
      .image(0, 0, FRAME)
      .setOrigin(0)
      .setScale(1 / FILM_SCALE);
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
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.skip, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.keyDown, this);
      this.input.off(Phaser.Input.Events.POINTER_DOWN, this.skip, this);
      for (const sound of this.stems) sound.destroy();
      this.stems = [];
      this.film = undefined;
      this.textures.remove(FRAME);
    });
  }

  private keyDown(event: KeyboardEvent) {
    if (!event.repeat) this.skip();
  }

  /** The first press only offers to skip, so a stray key does not cost the player the opening. */
  private skip() {
    if (this.skipHint.alpha > 0) {
      this.finish();
      return;
    }
    this.skipHint.setAlpha(1);
    this.tweens.add({ targets: this.skipHint, alpha: 0, delay: 2500, duration: 400 });
  }

  override update(_time: number, delta: number) {
    if (this.leaving) return;
    // Game time, set right by the sound whenever the two part: sound starts a little late and
    // runs on through dropped frames. A blocked or missing sound clock is ignored.
    const next = this.elapsed + delta / 1000;
    const heard = this.stems.find((s) => s.isPlaying)?.seek ?? 0;
    const running = heard !== this.heard;
    this.heard = heard;
    this.elapsed = running && Math.abs(heard - next) > 0.04 ? heard : next;
    if (this.elapsed >= AT.end) {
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
    CAPTIONS.forEach(({ at, until }, i) => {
      this.lines[i].setAlpha(ease(at, at + 0.5, t) * (1 - ease(until - 0.4, until, t)));
    });
  }

  private captions() {
    const colours: Record<Voice, string> = {
      card: '#f4ead2',
      master: '#d9b8ff',
      hero: '#ffd9a0',
      thought: '#e8f4ff',
      memory: '#fff0c4',
    };
    this.lines = CAPTIONS.map(({ voice, text }) =>
      this.add
        .text(GAME_WIDTH / 2, voice === 'card' ? GAME_HEIGHT / 2 : GAME_HEIGHT - 27, text, {
          ...TEXT.title,
          ...OUTLINE,
          fontSize: '13px',
          align: 'center',
          lineSpacing: 3,
          color: colours[voice],
          fontStyle: voice === 'thought' ? 'italic' : 'normal',
        })
        .setOrigin(0.5)
        .setAlpha(0),
    );
    this.skipHint = this.add
      .text(GAME_WIDTH - 8, 9, 'Press again to skip', { ...TEXT.small, color: '#d8c8ad' })
      .setOrigin(1, 0.5)
      .setAlpha(0);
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
