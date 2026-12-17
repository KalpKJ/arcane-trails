import Phaser from 'phaser';
import { TextureKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { OUTLINE, TEXT } from '../ui/text';

/**
 * The prologue: fifty years before the game, though nothing says so. It plays once, on New
 * Game, between the title and class selection, and hands over to a bedroom in the present.
 */
interface Beat {
  ms: number;
  sky: number;
  /** Opaque 480 × 270 painting, drawn at native size. */
  art?: string;
  /** The words on screen. Blank beats are allowed and are often the strongest. */
  line?: string;
  /**
   * Render `line`'s {} placeholders as censor blocks. The blocks keep a FIXED width and
   * re-randomise their glyphs, so the player cannot count the characters: a mystery whose
   * name has a known length does not stay one for long (docs/WORLD.md §7).
   */
  glitch?: boolean;
  /** Arrive with no fade. The jump to the present only lands if it is abrupt. */
  cut?: boolean;
  shake?: number;
  /** Blow the screen white on entry. */
  flash?: boolean;
}

const FADE_MS = 450;
const GLITCH_CELLS = 7;
const GLITCH_GLYPHS = '█▓▒░▚▞▛▜';

/** The prologue, beat by beat. Durations are what this file exists to let you tune. */
const BEATS: Beat[] = [
  {
    ms: 3800,
    sky: 0x05040a,
    line: 'The last night of the world, and you are the brightest thing in it.',
  },
  {
    ms: 4200,
    sky: 0x120d1c,
    art: TextureKey.CutHeartwood,
  },
  {
    ms: 3400,
    sky: 0x120d1c,
    shake: 2600,
    art: TextureKey.CutAshling,
  },
  {
    ms: 4600,
    sky: 0x0d0a14,
    line: 'I {} shall punish you for your grave sin of {}.',
    glitch: true,
    art: TextureKey.CutMaster,
  },
  {
    ms: 3200,
    sky: 0x1a1020,
    art: TextureKey.CutVessel,
  },
  {
    ms: 5200,
    sky: 0x020205,
    flash: true,
    line: '...not me, then. Someone after me.\n\nWhoever you are - don’t let him tell you it’s a job.',
  },
  {
    ms: 2800,
    sky: 0x6b5a46,
    cut: true,
    art: TextureKey.CutBedroom,
  },
];

export class CutsceneScene extends Phaser.Scene {
  private index = 0;
  private stage!: Phaser.GameObjects.Container;
  private timer?: Phaser.Time.TimerEvent;
  private glitchTimer?: Phaser.Time.TimerEvent;
  private leaving = false;

  constructor() {
    super('Cutscene');
  }

  create(): void {
    this.index = 0;
    this.leaving = false;
    this.input.enabled = true;
    this.input.setDefaultCursor('default');
    this.stage = this.add.container(0, 0);

    this.add
      .text(GAME_WIDTH - 6, GAME_HEIGHT - 6, 'any key to skip', {
        ...TEXT.small,
        ...OUTLINE,
        color: '#d8c8ad',
      })
      .setOrigin(1, 1)
      .setDepth(10);

    // Any key or click leaves. People replay games, and a prologue you cannot escape is a
    // reason not to.
    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.finish, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.finish, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.timer?.remove();
      this.glitchTimer?.remove();
      this.input.keyboard?.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.finish, this);
    });

    this.cameras.main.fadeIn(FADE_MS, 0, 0, 0);
    this.playBeat();
  }

  private playBeat(): void {
    const beat = BEATS[this.index];
    if (!beat) {
      this.finish();
      return;
    }
    this.glitchTimer?.remove();
    this.stage.removeAll(true);
    this.cameras.main.setBackgroundColor(beat.sky);

    if (beat.art) {
      this.stage.add(this.add.image(0, 0, beat.art).setOrigin(0));
    }
    if (beat.line) this.stage.add(this.createLine(beat));

    // A hard cut arrives at full strength; everything else eases in.
    this.stage.setAlpha(beat.cut ? 1 : 0);
    if (!beat.cut) this.tweens.add({ targets: this.stage, alpha: 1, duration: FADE_MS });
    if (beat.flash) this.cameras.main.flash(260, 255, 255, 255);
    if (beat.shake) this.cameras.main.shake(beat.shake, 0.006);

    this.timer = this.time.delayedCall(beat.ms, () => {
      this.index += 1;
      this.playBeat();
    });
  }

  private createLine(beat: Beat): Phaser.GameObjects.Text {
    const style = {
      ...TEXT.small,
      ...OUTLINE,
      align: 'center' as const,
      lineSpacing: 4,
      wordWrap: { width: GAME_WIDTH - 80 },
    };
    const text = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 52, '', style)
      .setOrigin(0.5, 1)
      .setDepth(5);
    const line = beat.line ?? '';
    if (!beat.glitch) {
      text.setText(line);
      return text;
    }
    const scramble = (): void => {
      let out = '';
      let rest = line;
      while (rest.includes('{}')) {
        const at = rest.indexOf('{}');
        out += rest.slice(0, at);
        for (let i = 0; i < GLITCH_CELLS; i++) {
          out += GLITCH_GLYPHS[Phaser.Math.Between(0, GLITCH_GLYPHS.length - 1)];
        }
        rest = rest.slice(at + 2);
      }
      text.setText(out + rest);
    };
    scramble();
    this.glitchTimer = this.time.addEvent({ delay: 90, loop: true, callback: scramble });
    return text;
  }

  private finish(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.input.enabled = false;
    this.timer?.remove();
    this.glitchTimer?.remove();
    this.cameras.main.fadeOut(FADE_MS, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('ClassSelect');
    });
  }
}
