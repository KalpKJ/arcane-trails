import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { OUTLINE, TEXT } from '../ui/text';

/**
 * The prologue: fifty years before the game, though nothing says so. It plays once, on New
 * Game, between the title and class selection, and hands over to a bedroom in the present.
 *
 * GREY BOX. Every beat is still coloured rectangles with labels on them. That is deliberate:
 * the hard part of a cutscene is timing, not pixels, and timing can only be judged by
 * watching it. When a painting exists, give the beat an `art` key and delete its `boxes` -
 * nothing else has to change. Sizes and prompts are in docs/ART-PIPELINE.md.
 */

/** A stand-in shape, in design-resolution pixels. Replaced wholesale by `Beat.art`. */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  colour: number;
  label?: string;
}

interface Beat {
  /** What this beat is, for whoever swaps the art in. Shown in the corner while grey-boxed. */
  name: string;
  ms: number;
  /** Backdrop wash behind everything, until a painting replaces it. */
  sky: number;
  /**
   * Texture key of the finished painting. Wins over `boxes` once it exists.
   *
   * Author it at EXACTLY 480x270. The scene draws it at the design resolution and the camera
   * then magnifies the whole frame by RENDER_SCALE, so a 480x270 image is upscaled on whole
   * pixels and stays crisp. A larger painting gets squeezed down to 480x270 first, which
   * resamples it and throws the pixel art away.
   */
  art?: string;
  boxes?: Box[];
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
const GROUND_Y = Math.round(GAME_HEIGHT * 0.78);

/** The prologue, beat by beat. Durations are what this file exists to let you tune. */
const BEATS: Beat[] = [
  {
    name: 'cold open',
    ms: 3800,
    sky: 0x05040a,
    line: 'The last night of the world, and you are the brightest thing in it.',
  },
  {
    name: 'the Heartwood, burning',
    ms: 4200,
    sky: 0x120d1c,
    boxes: [
      { x: 0, y: GROUND_Y, w: GAME_WIDTH, h: GAME_HEIGHT - GROUND_Y, colour: 0x1d1a24 },
      { x: 196, y: 54, w: 88, h: GROUND_Y - 54, colour: 0x3d2a26, label: 'HEARTWOOD' },
      { x: 228, y: 96, w: 24, h: GROUND_Y - 110, colour: 0xd4541a, label: 'fire' },
    ],
  },
  {
    name: 'Ashling comes down',
    ms: 3400,
    sky: 0x120d1c,
    shake: 2600,
    boxes: [
      { x: 0, y: GROUND_Y, w: GAME_WIDTH, h: GAME_HEIGHT - GROUND_Y, colour: 0x1d1a24 },
      { x: 196, y: 54, w: 88, h: GROUND_Y - 54, colour: 0x3d2a26 },
      { x: 92, y: 10, w: 296, h: 128, colour: 0x0d0b14, label: 'ASHLING' },
    ],
  },
  {
    name: 'the voice',
    ms: 4600,
    sky: 0x0d0a14,
    line: 'I {} shall punish you for your grave sin of {}.',
    glitch: true,
    boxes: [{ x: 200, y: 70, w: 80, h: 150, colour: 0x08060c, label: 'the Master' }],
  },
  {
    name: 'the vessel, ready',
    ms: 3200,
    sky: 0x1a1020,
    boxes: [
      { x: 180, y: 46, w: 120, h: 190, colour: 0xf0d9a8, label: 'THE VESSEL' },
      { x: 212, y: 96, w: 56, h: 70, colour: 0xffe6b0, label: 'light' },
    ],
  },
  {
    name: 'broken open',
    ms: 5200,
    sky: 0x020205,
    flash: true,
    line: '...not me, then. Someone after me.\n\nWhoever you are - don’t let him tell you it’s a job.',
  },
  {
    name: 'a bedroom, morning',
    ms: 2800,
    sky: 0x6b5a46,
    cut: true,
    boxes: [
      { x: 0, y: 150, w: GAME_WIDTH, h: GAME_HEIGHT - 150, colour: 0x8a6a46, label: 'floor' },
      { x: 150, y: 120, w: 180, h: 70, colour: 0xa8835a, label: 'bed' },
      { x: 330, y: 40, w: 70, h: 70, colour: 0xffe6b0, label: 'window' },
    ],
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
      .text(GAME_WIDTH - 6, GAME_HEIGHT - 6, 'any key to skip', { ...TEXT.small, color: '#6b6589' })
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
      this.stage.add(
        this.add.image(0, 0, beat.art).setOrigin(0).setDisplaySize(GAME_WIDTH, GAME_HEIGHT),
      );
    }
    for (const box of beat.boxes ?? []) {
      this.stage.add(this.add.rectangle(box.x, box.y, box.w, box.h, box.colour).setOrigin(0));
      if (box.label) {
        this.stage.add(
          this.add
            .text(box.x + box.w / 2, box.y + box.h / 2, box.label, {
              ...TEXT.small,
              color: '#00000099',
            })
            .setOrigin(0.5),
        );
      }
    }
    if (beat.line) this.stage.add(this.createLine(beat));

    // A grey-box label, so it is never unclear which beat is on screen while timing it.
    this.stage.add(
      this.add.text(6, 6, `[${this.index + 1}/${BEATS.length}] ${beat.name}`, {
        ...TEXT.small,
        color: '#6b6589',
      }),
    );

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
