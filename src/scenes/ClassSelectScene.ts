import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { ARCANIST, HUNTER, type AttackDef, type ClassDef, type ClassId } from '../data/classes';
import { css, UI } from '../data/visuals';
import { GameState } from '../state/GameState';
import { playSfx } from '../systems/audio';
import { InputMap } from '../systems/InputMap';
import { diamond } from '../ui/glyphs';
import { slotIcon } from '../ui/slotIcons';
import { OUTLINE, TEXT } from '../ui/text';
import type { WorldSceneData } from './WorldScene';

/** The painted stage is this much wider than the screen on each side. See build-class-art.py. */
const BLEED = 30;
/** Where the cut between the two scenes meets the top and bottom of the stage. */
const CUT = { top: 284 - BLEED, bottom: 254 - BLEED };
/** How far the cut moves towards the class that is not chosen. */
const LEAN = 24;
const DIM = 0x47506a;
const PIPS = 5;
const SEAM_TOP = 40;

interface Light {
  image: Phaser.GameObjects.Image;
  alpha: number;
  speed: number;
}

interface Side {
  def: ClassDef;
  art: Phaser.GameObjects.Image;
  accent: number;
  /** Everything that moves with the painting, and goes out with it. */
  lights: Light[];
  drift: Phaser.GameObjects.Rectangle[];
  plate: Phaser.GameObjects.Container;
  shy: Phaser.GameObjects.Text;
  /** 0 when the other class is chosen, 1 when this one is. */
  lit: number;
}

/**
 * Where the player picks their permanent class, at Rowan's desk. Framed as him asking which
 * weapon sits best in their hands. Each class has its own half of the stage, and the one being
 * considered takes the light and the room.
 */
export class ClassSelectScene extends Phaser.Scene {
  private controls!: InputMap;
  private sides: Side[] = [];
  private seam!: Phaser.GameObjects.Graphics;
  private shift = { x: 0 };
  private selected = 0;
  private leaving = false;

  constructor() {
    super('ClassSelect');
  }

  create(): void {
    this.controls = new InputMap(this);
    this.selected = 0;
    this.leaving = false;
    this.shift.x = 0;
    this.input.enabled = true;
    this.input.setDefaultCursor('pointer');

    this.sides = [
      this.side(ARCANIST, 0x8fc4ff, [
        // The crystal, then the two rows of candles.
        [190, 60, 0.42, 0xa8f0ff, 0.5, 1.1],
        [51, 158, 0.3, 0xffb765, 0.3, 5.3],
        [227, 188, 0.34, 0xffb765, 0.3, 4.1],
      ]),
      this.side(HUNTER, 0xd3dd7e, [
        // Low sun through the trees behind them.
        [393, 58, 0.95, 0xffd36b, 0.3, 0.7],
        [406, 120, 0.7, 0xffc05a, 0.18, 0.5],
      ]),
    ];
    this.shade();
    this.seam = this.add.graphics().setDepth(20);
    for (const side of this.sides) side.plate.setDepth(30);
    this.heading();

    // Whichever side of the cut the pointer is on.
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) =>
      this.select(this.under(p)),
    );
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      this.select(this.under(p));
      this.begin();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.removeAllListeners());

    this.arrange(0);
    this.cameras.main.fadeIn(500, 0, 0, 0);
  }

  override update(time: number): void {
    this.controls.update();
    this.breathe(time);
    if (this.leaving) return;
    if (this.controls.justPressed('pause')) {
      this.leave();
      return;
    }
    if (this.controls.justPressed('left')) this.select(0);
    if (this.controls.justPressed('right')) this.select(1);
    if (this.controls.justPressed('confirm') || this.controls.justPressed('interact')) {
      this.begin();
    }
  }

  // --- Building the stage -----------------------------------------------------------------------

  private side(
    def: ClassDef,
    accent: number,
    lights: [x: number, y: number, scale: number, tint: number, alpha: number, speed: number][],
  ): Side {
    const left = def === ARCANIST;
    const art = this.add
      .image(-BLEED, 0, 'class-' + def.id)
      .setOrigin(0)
      .setDepth(left ? 1 : 0);
    const random = new Phaser.Math.RandomDataGenerator([def.id]);
    return {
      def,
      accent,
      art,
      lit: 0,
      lights: lights.map(([x, y, scale, tint, alpha, speed]) => ({
        image: this.add
          .image(x - BLEED, y, TextureKey.LightGlow)
          .setData('x', x - BLEED)
          .setScale(scale)
          .setTint(tint)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(5),
        alpha,
        speed,
      })),
      drift: Array.from({ length: 18 }, () =>
        this.add
          .rectangle(0, 0, 2, left ? 2 : 1, left ? 0xa8f0ff : random.pick([0xffd36b, 0xc98a3a]))
          .setDepth(6)
          .setData({
            x: left ? random.between(6, 236) : random.between(262, 474),
            y: random.between(0, GAME_HEIGHT),
            speed: random.realInRange(5, 13),
            sway: random.realInRange(4, 14),
            phase: random.realInRange(0, 6),
          }),
      ),
      plate: this.plate(def, accent, left),
      shy: this.add
        .text(left ? 22 : GAME_WIDTH - 22, GAME_HEIGHT - 42, def.name, {
          ...TEXT.title,
          fontSize: '15px',
        })
        .setOrigin(left ? 0 : 1, 0.5)
        .setDepth(30),
    };
  }

  /** The name, what they are like, how they compare, and the two attacks. */
  private plate(def: ClassDef, accent: number, left: boolean): Phaser.GameObjects.Container {
    const at = (x: number) => (left ? x : -x);
    const origin = left ? 0 : 1;
    const g = this.add.graphics();
    const name = this.add
      .text(0, 0, def.name, { ...TEXT.title, fontSize: '32px', color: css(UI.paper) })
      .setOrigin(origin, 0.5)
      .setShadow(0, 2, '#000000', 5, false, true);
    g.fillStyle(accent, 0.9).fillRect(left ? 0 : -112, 19, 112, 1);
    diamond(g, at(118), 19, 2, accent);
    const parts: Phaser.GameObjects.GameObject[] = [
      g,
      name,
      this.add
        .text(0, 26, def.tagline, {
          ...TEXT.small,
          ...OUTLINE,
          fontSize: '9px',
          color: '#e6e0d2',
          align: left ? 'left' : 'right',
          wordWrap: { width: 214 },
        })
        .setOrigin(origin, 0),
    ];
    const rows: [string, (c: ClassDef) => number][] = [
      ['Strength', (c) => c.basic.projectile.power],
      ['Pace', (c) => 1000 / c.basic.cooldownMs + c.moveSpeed / 30],
      ['Reach', (c) => c.basic.projectile.range],
    ];
    rows.forEach(([label, read], i) => {
      const y = 58 + i * 11;
      // Against the stronger of the two, so a full row means the best there is.
      const best = Math.max(read(ARCANIST), read(HUNTER));
      const filled = Math.max(1, Math.round((read(def) / best) ** 1.6 * PIPS));
      parts.push(
        this.add
          .text(0, y, label, { ...TEXT.small, ...OUTLINE, color: css(UI.muted) })
          .setOrigin(origin, 0.5),
      );
      for (let k = 0; k < PIPS; k++) {
        const x = at(48 + k * 9);
        diamond(g, x, y, 3, 0x0b0d16);
        diamond(g, x, y, 2, k < filled ? accent : 0x3b3f52);
      }
    });
    const attack = (x: number, def: AttackDef, note: string, locked: boolean) => {
      g.fillStyle(UI.ink, 0.92)
        .fillCircle(at(x), 69, 12)
        .lineStyle(1, locked ? UI.trim : accent)
        .strokeCircle(at(x), 69, 12);
      parts.push(
        this.add.image(at(x), 69, slotIcon(def.projectile.texture)).setAlpha(locked ? 0.55 : 1),
        this.add.text(at(x), 84, def.name, { ...TEXT.small, ...OUTLINE }).setOrigin(0.5, 0),
        this.add
          .text(at(x), 93, note, {
            ...TEXT.small,
            ...OUTLINE,
            fontSize: '7px',
            color: css(UI.muted),
          })
          .setOrigin(0.5, 0),
      );
    };
    attack(122, def.basic, 'yours already', false);
    attack(186, def.ability, 'Rowan teaches it', true);
    return this.add.container(left ? 22 : GAME_WIDTH - 22, 150, parts);
  }

  /** Darkness at the head and foot of the stage, for the writing to sit on. */
  private shade(): void {
    const key = 'class-shade';
    if (!this.textures.exists(key)) {
      const canvas = this.textures.createCanvas(key, 4, GAME_HEIGHT);
      if (canvas) {
        const fill = canvas.context.createLinearGradient(0, 0, 0, GAME_HEIGHT);
        for (const [stop, alpha] of [
          [0, 0.86],
          [0.17, 0],
          [0.42, 0],
          [0.66, 0.72],
          [1, 0.95],
        ])
          fill.addColorStop(stop, `rgba(7,8,16,${alpha})`);
        canvas.context.fillStyle = fill;
        canvas.context.fillRect(0, 0, 4, GAME_HEIGHT);
        canvas.refresh();
      }
    }
    this.add.image(0, 0, key).setOrigin(0).setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(10);
  }

  private heading(): void {
    this.add
      .text(GAME_WIDTH / 2, 17, '“Which are you most comfortable with?”', {
        ...TEXT.title,
        fontSize: '17px',
        color: css(UI.gold),
      })
      .setOrigin(0.5)
      .setShadow(0, 1, '#000000', 4, false, true)
      .setDepth(31);
    this.add
      .text(GAME_WIDTH / 2, 31, 'Guildmaster Rowan', { ...TEXT.small, color: css(UI.muted) })
      .setOrigin(0.5)
      .setDepth(31);
    this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT - 9,
        'A / D  Choose      Enter  Sign on      Esc  Not yet',
        {
          ...TEXT.small,
          ...OUTLINE,
          color: css(UI.muted),
        },
      )
      .setOrigin(0.5)
      .setDepth(31);
  }

  // --- Choosing -------------------------------------------------------------------------------

  private under(pointer: Phaser.Input.Pointer): number {
    const { x, y } = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const cut = CUT.top + ((CUT.bottom - CUT.top) * y) / GAME_HEIGHT + this.shift.x;
    return x < cut ? 0 : 1;
  }

  private select(index: number): void {
    if (this.leaving || index === this.selected) return;
    this.selected = index;
    playSfx(this, SoundKey.UiMove, 0.3);
    this.arrange(260);
  }

  private arrange(duration: number): void {
    this.tweens.killTweensOf([this.shift, ...this.sides]);
    this.tweens.add({
      targets: this.shift,
      x: this.selected === 0 ? LEAN : -LEAN + 6,
      duration,
      ease: 'Cubic.easeOut',
    });
    this.sides.forEach((side, i) =>
      this.tweens.add({
        targets: side,
        lit: i === this.selected ? 1 : 0,
        duration,
        ease: 'Cubic.easeOut',
      }),
    );
  }

  /** One pass a frame over everything that lives on the stage. */
  private breathe(time: number): void {
    const t = time / 1000,
      slide = this.shift.x;
    const dim = Phaser.Display.Color.IntegerToColor(DIM),
      full = Phaser.Display.Color.IntegerToColor(0xffffff);
    for (const [i, side] of this.sides.entries()) {
      const { lit, art, lights, drift, plate, shy } = side;
      const mixed = Phaser.Display.Color.Interpolate.ColorWithColor(dim, full, 100, lit * 100);
      art.setX(-BLEED + slide).setTint(Phaser.Display.Color.GetColor(mixed.r, mixed.g, mixed.b));
      for (const { image, alpha, speed } of lights)
        image
          .setX((image.getData('x') as number) + slide)
          .setAlpha(
            alpha * (0.2 + 0.8 * lit) * (0.82 + 0.18 * Math.sin(t * speed + Math.sin(t * 2.7))),
          );
      for (const mote of drift) {
        const { x, y, speed, sway, phase } = mote.data.values as Record<string, number>;
        // Magic rises. Leaves do not.
        const fall = i === 0 ? -1 : 1;
        mote
          .setPosition(
            Math.round(x + slide + Math.sin(t * 0.8 + phase) * sway),
            Math.round(Phaser.Math.Wrap(y + fall * speed * t, 0, GAME_HEIGHT)),
          )
          .setAlpha((0.15 + 0.65 * lit) * (0.6 + 0.4 * Math.sin(t * 2 + phase)));
      }
      plate
        .setAlpha(lit)
        .setX((i === 0 ? 22 : GAME_WIDTH - 22) + (i === 0 ? -1 : 1) * 14 * (1 - lit));
      shy.setAlpha(0.6 * (1 - lit));
    }
    const chosen = this.sides[this.selected];
    this.seam.clear();
    for (const [width, colour, alpha] of [
      [7, chosen.accent, 0.1],
      [3, 0x07080f, 0.9],
      [1, UI.gold, 0.95],
    ])
      this.seam.lineStyle(width, colour, alpha).lineBetween(
        // It starts under Rowan's question rather than striking it out.
        CUT.top + slide + ((CUT.bottom - CUT.top) * SEAM_TOP) / GAME_HEIGHT,
        SEAM_TOP,
        CUT.bottom + slide,
        GAME_HEIGHT + 2,
      );
  }

  /** Signs the recruit on and hands them back to Rowan in their new kit. */
  private begin(): void {
    const { def, accent } = this.sides[this.selected];
    if (this.leaving) return;
    this.cameras.main.flash(260, (accent >> 16) & 0xff, (accent >> 8) & 0xff, accent & 0xff);
    this.tweens.add({
      targets: this.shift,
      x: this.selected === 0 ? BLEED : -BLEED,
      duration: 500,
      ease: 'Cubic.easeOut',
    });
    this.leave(def.id);
  }

  private leave(classId?: ClassId): void {
    if (this.leaving) return;
    this.leaving = true;
    this.input.enabled = false;
    playSfx(this, classId ? SoundKey.LevelUp : SoundKey.UiConfirm, 0.4);
    this.time.delayedCall(classId ? 320 : 0, () => this.cameras.main.fadeOut(420, 0, 0, 0));
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (classId) GameState.set(this.game, GameState.get(this.game).enlist(classId));
      this.scene.start('World', {
        map: 'guild-hall',
        spawn: 'desk',
        enlisted: classId !== undefined,
      } satisfies WorldSceneData);
    });
  }
}
