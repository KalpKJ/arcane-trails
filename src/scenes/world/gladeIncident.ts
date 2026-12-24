import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../../assets';
import { GLADE_AFTERMATH_FLAG, GLADE_RISEN_FLAG, type MapVariant } from '../../data/maps';
import type { EnemyId } from '../../data/enemies';
import { CHANNEL_ANIM } from '../../entities/animations';
import type { Boss } from '../../entities/enemies/Boss';
import type { Enemy } from '../../entities/enemies/Enemy';
import type { GameState } from '../../state/GameState';
import type { Vec2 } from '../../utils/vector';

/** What the sequence needs from the world. */
export interface GladeHooks {
  marker(name: string): Vec2;
  spawnEnemy(id: EnemyId, x: number, y: number): void;
  cinematic(active: boolean): void;
  reached(): void;
  /** Something at (x, y) that neither the player nor a shot can pass. */
  shield(x: number, y: number): void;
  burst(x: number, y: number, tints: number[], count: number): void;
  shake(durationMs: number, intensity: number): void;
  sound(key: SoundKey, volume?: number): void;
  reload(spawn: string, fade: number): void;
  save(): void;
}

const CURSE = [0xf480da, 0x9136ad, 0x311934];
/** How many wolves the ambush sends. The last one to fall is the one that gets up. */
const WOLVES = 2;
const ASH = 0xc3c9e6;
/** How long a cut root takes to go out. */
const FADE_MS = 60_000;
type Stage = 'none' | 'charging' | 'ambush' | 'shattering' | 'rising' | 'boss';
/** Feet of the figure in his 62px frame, and the height he holds the spell at. */
const FIGURE_FEET = 52 / 62;
const SPELL = { x: 12, y: -24 };

/**
 * The end of Willowbrook Glade. In the living forest the hooded figure is already charging a
 * spell at the roots. He calls two wolves to buy himself time, and it is only when both are
 * down that he finishes, shatters the roots and goes. The forest dies, and the curse gets the
 * second wolf up again.
 */
export class GladeIncident {
  private stage: Stage = 'none';
  private bodies: Phaser.GameObjects.Image[] = [];
  private roots!: Vec2;
  private figure?: Phaser.GameObjects.Sprite;
  private crown?: Phaser.GameObjects.Image;
  private orb?: Phaser.GameObjects.Image;
  private light?: Phaser.GameObjects.Image;
  /** 0 to 1: how much of the spell is ready. Rises as the wolves fall. */
  private charge = 0;
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly variant: MapVariant,
    private readonly state: GameState,
    private readonly boss: Boss | null,
    private readonly hooks: GladeHooks,
  ) {}

  get inCombat() {
    return this.stage !== 'none' && this.stage !== 'boss';
  }
  get controlsBoss() {
    return this.variant === 'glade-aftermath' && this.stage !== 'boss';
  }

  // Start after World has installed colliders, the camera and the HUD.
  start() {
    if (this.variant !== 'ashen-glade' && this.variant !== 'glade-aftermath') return;
    this.roots = this.hooks.marker('roots');
    if (this.variant === 'ashen-glade') {
      if (this.state.quests.status('the-ashen-glade') === 'active') this.confront();
      return;
    }
    this.fade();
    const risen = this.state.flags.has(GLADE_RISEN_FLAG);
    const fallen = this.state.fallenWolves;
    // The first kill records a position too, but only the final wolf can rise.
    if (!risen && this.boss && this.state.quests.progress('the-ashen-glade')?.step === 2) {
      // Legacy saves have no corpse coordinates.
      this.layBody(fallen[fallen.length - 1] ?? this.hooks.marker('fallen'));
    }
    if (!this.boss) return;
    if (risen) {
      this.stage = 'boss';
      return;
    }
    this.boss.disableBody(true, true);
    this.hooks.reached();
    // Leave the fade-in clear so the wolves cannot attack under cover of the transition.
    this.hooks.cinematic(true);
    this.scene.time.delayedCall(950, () => {
      this.hooks.cinematic(false);
      this.ambush();
    });
  }

  private root(state: string) {
    // A few rows of every picture are loose earth, which belongs on the ground in front.
    const { x, y } = this.roots;
    return this.scene.add
      .image(x, y + 6, state)
      .setOrigin(0.5, 1)
      .setDepth(y);
  }

  /** What a great root is like when nothing is wrong with it. */
  private blossom() {
    const { x, y } = this.roots;
    for (let i = 0; i < 16; i++) {
      const petal = this.scene.add
        .rectangle(0, 0, 2, 2, [0xf6d9e6, 0xffffff, 0x9ffbe6][i % 3])
        .setDepth(y + 40);
      const from = Phaser.Math.Between(-70, 70);
      this.scene.tweens.add({
        targets: petal,
        x: { from: x + from, to: x + from + Phaser.Math.Between(14, 34) },
        y: { from: y - Phaser.Math.Between(40, 100), to: y + Phaser.Math.Between(4, 26) },
        alpha: { from: 1, to: 0 },
        duration: Phaser.Math.Between(3200, 5600),
        delay: i * 330,
        repeat: -1,
      });
    }
  }

  /**
   * The root after it was broken. The light left in it drains away over the fight, until it is
   * as grey as the one in the Hollow. It is already gone for anyone who comes back later.
   */
  private fade() {
    this.root('root-spent');
    const risen = this.state.flags.has(GLADE_RISEN_FLAG);
    if (risen && !this.boss) return;
    const { x, y } = this.roots;
    const strength = risen ? 0.5 : 1;
    const cut = this.root('root-cut').setAlpha(strength);
    const glow = this.scene.add
      .image(x, y - 46, TextureKey.LightGlow)
      .setTint(0x60ffdb)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.1, 0.7)
      .setAlpha(0.3 * strength)
      .setDepth(y + 1);
    this.scene.tweens.add({
      targets: [cut, glow],
      alpha: 0,
      duration: FADE_MS * strength,
      ease: 'Sine.easeIn',
      onComplete: () => {
        cut.destroy();
        glow.destroy();
      },
    });
  }

  /** The living forest, with the figure at the roots. */
  private confront() {
    const { scene, hooks, roots, state } = this;
    const { x, y } = roots;
    this.stage = 'charging';
    this.crown = this.root('root-living');
    this.light = this.root('root-living-light').setBlendMode(Phaser.BlendModes.ADD);
    this.blossom();
    this.figure = scene.add
      .sprite(x - 40, y + 4, TextureKey.GreyFigureChannel, 0)
      .setOrigin(0.5, FIGURE_FEET)
      .setDepth(y + 4)
      .play(CHANNEL_ANIM);
    this.orb = scene.add
      .image(this.figure.x + SPELL.x, this.figure.y + SPELL.y, TextureKey.LightGlow)
      .setTint(0xd94be8)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(y + 5);
    hooks.shield(this.figure.x, this.figure.y - 10);
    const fallen = state.fallenWolves.length;
    this.charge = 0.25 + 0.35 * fallen;
    hooks.cinematic(true);
    // Both down already: the player left between the last wolf and the spell going off.
    if (fallen >= WOLVES) {
      scene.time.delayedCall(700, () => this.shatter());
      return;
    }
    // Seen it, and came back after a defeat or a reload.
    if ((state.quests.progress('the-ashen-glade')?.step ?? 0) > 0) {
      scene.time.delayedCall(700, () => {
        hooks.cinematic(false);
        this.ambush();
      });
      return;
    }
    const cam = scene.cameras.main.stopFollow();
    cam.pan(x - 14, y + 10, 950, 'Sine.easeInOut');
    scene.time.delayedCall(1300, () => {
      hooks.sound(SoundKey.OrbCast, 0.5);
      hooks.shake(500, 0.003);
    });
    // He hears the player, and throws a hand back without looking round.
    scene.time.delayedCall(2500, () => {
      hooks.sound(SoundKey.SporeBurst, 0.55);
      const from = { x: this.figure!.x, y: this.figure!.y - 18 };
      hooks.burst(from.x, from.y, CURSE, 22);
      cam.pan(320, 236, 800, 'Sine.easeInOut');
      for (let i = 1; i <= WOLVES; i++) this.hurl(from, hooks.marker('wolf-' + i));
    });
    scene.time.delayedCall(3500, () => {
      hooks.reached();
      this.ambush();
      hooks.shake(260, 0.006);
    });
    scene.time.delayedCall(4100, () => hooks.cinematic(false));
  }

  /** A spark of the curse, thrown to where a wolf is about to be. */
  private hurl(from: Vec2, to: Vec2) {
    const spark = this.scene.add
      .image(from.x, from.y, TextureKey.LightGlow)
      .setTint(0xe94acf)
      .setScale(0.14)
      .setDepth(600);
    this.scene.tweens.add({
      targets: spark,
      x: to.x,
      y: to.y,
      duration: 900,
      ease: 'Quad.easeIn',
      onComplete: () => spark.destroy(),
    });
  }

  /** The spell is ready. Nothing the player did stopped it; it only took longer. */
  private shatter() {
    this.stage = 'shattering';
    const { scene, hooks, figure, crown, orb, roots } = this;
    if (!figure || !crown || !orb) return;
    const { x, y } = roots;
    hooks.cinematic(true);
    const cam = scene.cameras.main.stopFollow();
    cam.pan(x - 14, y + 10, 900, 'Sine.easeInOut');
    scene.time.delayedCall(700, () => {
      hooks.sound(SoundKey.OrbCast, 0.6);
      hooks.shake(1100, 0.004);
      scene.tweens.add({ targets: this, charge: 1.5, duration: 1200, ease: 'Quad.easeIn' });
    });
    scene.time.delayedCall(2000, () => {
      figure.stop().setFrame(6);
      hooks.sound(SoundKey.Fireball, 0.6);
      scene.tweens.add({
        targets: orb,
        x,
        y: y - 34,
        duration: 190,
        ease: 'Quad.easeIn',
        onComplete: () => {
          orb.destroy();
          this.orb = undefined;
          this.breakRoots(crown);
        },
      });
    });
    scene.time.delayedCall(3300, () => {
      figure.setFrame(0);
      hooks.sound(SoundKey.BarrierOpen, 0.55);
      hooks.burst(figure.x, figure.y - 18, CURSE, 28);
      scene.tweens.add({ targets: figure, scaleX: 0.05, alpha: 0, duration: 300 });
    });
    scene.time.delayedCall(4000, () => {
      cam.fadeOut(740, 195, 201, 230);
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.state.flags.add(GLADE_AFTERMATH_FLAG);
        hooks.cinematic(false);
        hooks.reload('clearing', ASH);
      });
    });
  }

  private breakRoots(crown: Phaser.GameObjects.Image) {
    const { scene, hooks } = this;
    const { x, y } = this.roots;
    hooks.sound(SoundKey.Explosion, 0.6);
    hooks.shake(620, 0.014);
    hooks.burst(x, y - 24, CURSE, 45);
    scene.cameras.main.flash(290, 255, 197, 221);
    crown.setTexture('root-cut');
    this.light?.destroy();
    this.light = undefined;
    for (let i = 0; i < 24; i++) {
      const chip = scene.add
        .rectangle(x, y - 30, 3 + (i % 5), 6 + (i % 9), i % 3 ? 0x784042 : 0xf98ada)
        .setDepth(450);
      scene.tweens.add({
        targets: chip,
        x: x + Phaser.Math.Between(-88, 88),
        y: y + Phaser.Math.Between(-95, 20),
        angle: 360,
        alpha: 0,
        duration: 550 + i * 14,
        onComplete: () => chip.destroy(),
      });
    }
  }

  private ambush() {
    this.stage = 'ambush';
    if (this.bodies.length) return; // The rise is pending, including on legacy saves.
    for (let i = this.state.fallenWolves.length + 1; i <= WOLVES; i++) {
      const p = this.hooks.marker('wolf-' + i);
      this.hooks.spawnEnemy('wolf', p.x, p.y);
      this.hooks.burst(p.x, p.y, CURSE, 9);
    }
  }

  playerRespawned() {
    if (this.stage === 'ambush') {
      this.boss?.disableBody(true, true);
      this.ambush();
    }
  }

  private layBody(p: Vec2) {
    this.bodies.push(
      this.scene.add
        .image(p.x, p.y, TextureKey.WolfFallen)
        .setOrigin(0.5, 0.8)
        .setScale(0.5)
        .setDepth(p.y - 1)
        .setFlipX(true),
    );
  }

  enemyDefeated(enemy: Enemy) {
    if (this.stage !== 'ambush' || enemy.def.id !== 'wolf') return;
    const position = { x: Math.round(enemy.x), y: Math.round(enemy.y + 9) };
    this.state.fallenWolves.push(position);
    if (this.figure) {
      this.charge += 0.35;
      this.hooks.shake(300, 0.004);
      this.hooks.sound(SoundKey.OrbCast, 0.35);
    }
    // The first one to fall leaves nothing behind. The second is the body that rises,
    // so there is one corpse in the clearing and the player watches that one stand up.
    if (this.state.fallenWolves.length >= WOLVES) this.layBody(position);
  }

  update() {
    // Wait for hitstop to finish before taking control of the camera.
    if (this.stage !== 'ambush' || this.bodies.length !== 1) return;
    if (this.figure) this.shatter();
    else if (this.boss) this.raise(this.boss, this.bodies[0]);
  }

  /** The spell in his hands, swelling with every wolf. Runs through the cutscenes too. */
  pulse(time: number) {
    // The root breathes, slowly. The spell in front of it does not.
    this.light?.setAlpha(0.45 + 0.4 * Math.sin(time / 900));
    if (!this.orb) return;
    const beat = 0.05 * Math.sin(time / 90) + 0.03 * Math.sin(time / 37);
    this.orb.setScale(0.1 + 0.32 * this.charge + beat * this.charge).setAlpha(0.55 + beat * 3);
  }

  private raise(boss: Boss, body: Phaser.GameObjects.Image) {
    this.stage = 'rising';
    const { scene, hooks, roots } = this;
    hooks.cinematic(true);
    const cam = scene.cameras.main.stopFollow();
    const end = { x: body.x, y: body.y - 6 };
    const start = { x: roots.x, y: roots.y - 26 };
    scene.time.delayedCall(650, () => cam.pan(start.x, start.y, 820, 'Sine.easeInOut'));
    scene.time.delayedCall(1550, () => {
      hooks.sound(SoundKey.BarrierOpen, 0.55);
      hooks.burst(start.x, start.y, CURSE, 24);
      const cloud = scene.add
        .image(start.x, start.y, TextureKey.LightGlow)
        .setScale(0.62)
        .setTint(0xbe259d)
        .setAlpha(0.6)
        .setDepth(600);
      const sparks = Array.from({ length: 34 }, (_, i) =>
        scene.add.rectangle(start.x, start.y, (i % 4) + 2, (i % 4) + 2, CURSE[i % 3]).setDepth(601),
      );
      scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 2350,
        onUpdate: (t) => {
          const progress = t.getValue() ?? 0;
          const point = (v: number) => ({
            x: start.x + (end.x - start.x) * v + Math.sin(v * Math.PI * 2) * 22,
            y: start.y + (end.y - start.y) * v - Math.sin(v * Math.PI) * 17,
          });
          const centre = point(Math.min(1, progress * 1.22));
          cam.centerOn(centre.x, centre.y);
          cloud.setPosition(centre.x, centre.y);
          sparks.forEach((s, i) => {
            const at = point(Phaser.Math.Clamp(progress * 1.22 - i / 160, 0, 1));
            const r = (1 - progress) * (9 + (i % 13));
            s.setPosition(
              at.x + Math.cos(i + progress * 18) * r,
              at.y + Math.sin(i + progress * 20) * r,
            );
          });
        },
        onComplete: () => {
          cloud.destroy();
          sparks.forEach((s) => s.destroy());
          this.transform(boss, body);
        },
      });
    });
  }

  private transform(boss: Boss, body: Phaser.GameObjects.Image) {
    const { scene, hooks } = this;
    hooks.sound(SoundKey.Crystal, 0.5);
    hooks.shake(490, 0.006);
    hooks.burst(body.x, body.y, CURSE, 30);
    scene.tweens.add({ targets: body, x: body.x + 2, duration: 55, yoyo: true, repeat: 5 });
    // Animate a visual double so Arcade never scales the boss's collision box.
    const beast = scene.add
      .image(body.x, body.y + 3, TextureKey.AshenHowl, 2)
      .setOrigin(0.5, 1)
      .setDepth(500)
      .setScale(0.5)
      .setAlpha(0);
    scene.tweens.add({ targets: body, alpha: 0, delay: 400, duration: 450 });
    scene.tweens.add({
      targets: beast,
      alpha: 1,
      scale: 1,
      delay: 450,
      duration: 1050,
      ease: 'Sine.easeInOut',
    });
    scene.time.delayedCall(1540, () => {
      body.destroy();
      boss.enableBody(true, beast.x, beast.y - 32, true, true);
      beast.destroy();
      this.state.flags.add(GLADE_RISEN_FLAG);
      this.stage = 'boss';
      hooks.save();
      hooks.cinematic(false);
      boss.activate(scene.time.now);
    });
  }
}
