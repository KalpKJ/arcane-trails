import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../../assets';
import { GLADE_AFTERMATH_FLAG, GLADE_RISEN_FLAG, type MapVariant } from '../../data/maps';
import type { EnemyId } from '../../data/enemies';
import { characterAnim } from '../../entities/animations';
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
type Stage = 'none' | 'cutting' | 'ambush' | 'rising' | 'boss';

export class GladeIncident {
  private stage: Stage = 'none';
  private bodies: Phaser.GameObjects.Image[] = [];
  private roots!: Vec2;
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly variant: MapVariant,
    private readonly state: GameState,
    private readonly boss: Boss | null,
    private readonly hooks: GladeHooks,
  ) {}

  get inCombat() {
    return this.stage === 'ambush' || this.stage === 'rising';
  }
  get controlsBoss() {
    return this.variant === 'glade-aftermath' && this.stage !== 'boss';
  }

  // Start after World has installed colliders, the camera and the HUD.
  start() {
    if (this.variant !== 'ashen-glade' && this.variant !== 'glade-aftermath') return;
    this.roots = this.hooks.marker('roots');
    if (this.variant === 'ashen-glade') {
      if (this.state.quests.status('the-ashen-glade') === 'active') this.shatter();
      return;
    }
    this.scene.add
      .image(this.roots.x, this.roots.y, 'root-stump')
      .setOrigin(0.5, 1)
      .setDepth(this.roots.y);
    const risen = this.state.flags.has(GLADE_RISEN_FLAG);
    const fallen = this.state.fallenWolves;
    // Saves from the original three-wolf encounter have no corpse coordinates.
    if (
      !risen &&
      this.boss &&
      !fallen.length &&
      this.state.quests.progress('the-ashen-glade')?.step === 2
    ) {
      fallen.push({ ...this.hooks.marker('fallen') });
    }
    // Only the last wolf down is left lying there, and it is the one that gets up, so
    // once it has there is nothing on the ground at all.
    if (!risen && fallen.length) this.layBody(fallen[fallen.length - 1]);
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

  private shatter() {
    this.stage = 'cutting';
    const {
      scene,
      hooks,
      roots: { x, y },
    } = this;
    hooks.cinematic(true);
    const cam = scene.cameras.main.stopFollow();
    cam.pan(x, y, 950, 'Sine.easeInOut');
    const crown = scene.add.image(x, y, 'root-crown').setOrigin(0.5, 1).setDepth(y);
    const figure = scene.add
      .sprite(x - 32, y - 10, TextureKey.GreyFigure, 3)
      .setFlipX(true)
      .setDepth(y + 10);
    const glow = scene.add
      .image(x, y - 32, TextureKey.LightGlow)
      .setTint(0x60ffdb)
      .setAlpha(0.23)
      .setDepth(y + 1);
    for (const [index, delay] of [1200, 2080, 2960].entries()) {
      scene.time.delayedCall(delay, () => {
        figure.play(characterAnim.attack(TextureKey.GreyFigure, 'left'));
        scene.time.delayedCall(218, () => {
          const final = index === 2;
          hooks.shake(final ? 530 : 180, final ? 0.013 : 0.004);
          hooks.sound(final ? SoundKey.Explosion : SoundKey.Slam, 0.55);
          hooks.burst(x - 8, y - 24, final ? CURSE : [0xffbe87, 0x96ffeb], final ? 45 : 17);
          if (!final) {
            scene.tweens.add({ targets: crown, angle: 3, duration: 55, yoyo: true, repeat: 1 });
            glow.setTint(index ? 0xff4ba9 : 0xf2af62);
            return;
          }
          cam.flash(290, 255, 197, 221);
          crown.setTexture('root-stump');
          glow.setTint(0xe94acf);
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
            });
          }
        });
      });
    }
    scene.time.delayedCall(4140, () => {
      hooks.sound(SoundKey.BarrierOpen, 0.55);
      hooks.burst(figure.x, figure.y, CURSE, 28);
      scene.tweens.add({ targets: figure, scaleX: 0.05, alpha: 0, duration: 300 });
    });
    scene.time.delayedCall(4650, () => {
      cam.fadeOut(740, 195, 201, 230);
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.state.flags.add(GLADE_AFTERMATH_FLAG);
        hooks.cinematic(false);
        hooks.reload('clearing', ASH);
      });
    });
  }

  private ambush() {
    this.stage = 'ambush';
    // Count the kills, not the bodies: only one of the two ever leaves one.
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
    // The first one to fall leaves nothing behind. The second is the body that rises,
    // so there is one corpse in the clearing and the player watches that one stand up.
    if (this.state.fallenWolves.length >= WOLVES) this.layBody(position);
  }

  update() {
    // Wait for hitstop to finish before taking control of the camera.
    if (this.stage === 'ambush' && this.bodies.length === 1 && this.boss)
      this.raise(this.boss, this.bodies[0]);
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
