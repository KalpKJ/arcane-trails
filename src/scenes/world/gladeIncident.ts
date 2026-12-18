import type Phaser from 'phaser';
import { SoundKey, TextureKey } from '../../assets';
import { GAME_HEIGHT, GAME_WIDTH, OVERLAY_ORIGIN } from '../../config';
import { GLADE_AFTERMATH_FLAG, type MapVariant } from '../../data/maps';
import type { EnemyId } from '../../data/enemies';
import { characterAnim } from '../../entities/animations';
import type { Boss } from '../../entities/enemies/Boss';
import type { Enemy } from '../../entities/enemies/Enemy';
import type { GameState } from '../../state/GameState';
import type { Vec2 } from '../../utils/vector';

/** Set once the body has got up, so dying to the boss does not replay the whole rising. */
export const GLADE_RISEN_FLAG = 'glade:risen';

/** What the sequence needs from the world. */
export interface GladeHooks {
  /** Named points and zones from the map's object layer. */
  marker(name: string): Vec2;
  /** A scripted enemy: it counts towards the quest and never respawns. */
  spawnEnemy(id: EnemyId, x: number, y: number): void;
  freeze(durationMs: number): void;
  burst(x: number, y: number, tints: number[], count: number): void;
  shake(durationMs: number, intensity: number): void;
  sound(key: SoundKey, volume?: number): void;
  toast(text: string, colour?: string): void;
  /** Restart the World scene on this same map, fading in from `fade`. */
  reload(spawn: string, fade: number): void;
  save(): void;
}

type Stage = 'none' | 'waiting' | 'ambush' | 'leaving' | 'rising' | 'body-waiting';

/** The colour the wood drains to, and fades back in from on the other side. */
const ASH = 0xc3c9e6;
const ASH_TINTS = [0xc3c9e6, 0xe4e2db, 0x9a9088];
const CYAN_TINTS = [0x9fe8ff, 0xc2bcce, 0x2a2438];
/** He is still cutting for at least this long, however fast the wolves go down. */
const MIN_CUT_MS = 9000;
const CHOP_INTERVAL_MS = 940;
const LEAVE_MS = 2400;
const DRAIN_MS = 1600;
const RISE_MS = 2400;
const AMBUSH_WOLVES = 3;

/**
 * The incident that turns Willowbrook Glade into the Ashen Glade, from the ambush at the top
 * of the trail to the thing that gets up out of it.
 *
 * It owns the whole sequence so WorldScene does not have to know any of it: the scene hands
 * over the map's markers and a handful of world verbs, and asks this three questions - has a
 * zone been entered, has an enemy died, and what should happen this frame.
 */
export class GladeIncident {
  private stage: Stage = 'none';
  private cutter?: Phaser.GameObjects.Sprite;
  private body?: Phaser.GameObjects.Image;
  private wolvesLeft = AMBUSH_WOLVES;
  private cutUntil = 0;
  private nextChop = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    variant: MapVariant,
    private readonly state: GameState,
    private readonly boss: Boss | null,
    private readonly hooks: GladeHooks,
  ) {
    const sent = state.quests.status('the-ashen-glade') === 'active';
    if (variant === 'ashen-glade' && sent && !state.flags.has(GLADE_AFTERMATH_FLAG)) {
      this.stage = 'waiting';
      return;
    }
    if (variant === 'glade-aftermath' && boss && !state.flags.has(GLADE_RISEN_FLAG)) {
      // The body is all there is to see until the player walks up to it.
      this.body = this.layBody();
      boss.setVisible(false);
      boss.body.enable = false;
      this.stage = 'body-waiting';
    }
  }

  /**
   * Called when the player walks into a zone. Returns true when the sequence has taken the
   * zone over, so the scene leaves the boss alone and lets the body get up on its own cue.
   */
  zoneEntered(name: string, time: number): boolean {
    if (name === 'glade-clearing' && this.stage === 'waiting') {
      this.beginAmbush(time);
      return true;
    }
    if (name === 'boss-arena' && this.stage === 'body-waiting') {
      this.raiseTheBody(time);
      return true;
    }
    return false;
  }

  /**
   * The player was defeated, and the scene has reset the area around them: summoned enemies
   * are gone and every zone can be entered again. The ambush has to be put back with them,
   * or the wolves it was waiting on no longer exist and the figure never finishes cutting.
   */
  playerRespawned(): void {
    if (this.stage === 'ambush') {
      this.cutter?.destroy();
      this.cutter = undefined;
      this.wolvesLeft = AMBUSH_WOLVES;
      this.stage = 'waiting';
      return;
    }
    // Enemy.respawn brings every enemy back visible, including the one still playing dead.
    if (this.stage === 'body-waiting' && this.boss) {
      this.boss.setVisible(false);
      this.boss.body.enable = false;
    }
  }

  enemyDefeated(enemy: Enemy): void {
    if (this.stage !== 'ambush' || enemy.def.id !== 'wolf') return;
    this.wolvesLeft -= 1;
    if (this.wolvesLeft === 0) this.body = this.layBody();
  }

  update(time: number): void {
    if (this.stage !== 'ambush' || !this.cutter) return;
    if (time >= this.nextChop) {
      this.nextChop = time + CHOP_INTERVAL_MS;
      this.hooks.burst(this.cutter.x, this.cutter.y, CYAN_TINTS, 6);
      this.hooks.sound(SoundKey.Hit, 0.16);
    }
    if (this.wolvesLeft === 0 && time >= this.cutUntil) this.leave();
  }

  // --- The ambush -----------------------------------------------------------------------------

  private beginAmbush(time: number): void {
    this.stage = 'ambush';
    this.cutUntil = time + MIN_CUT_MS;
    this.nextChop = time;
    for (let i = 1; i <= AMBUSH_WOLVES; i++) {
      const spot = this.hooks.marker(`wolf-${i}`);
      this.hooks.spawnEnemy('wolf', spot.x, spot.y);
      this.hooks.burst(spot.x, spot.y, ASH_TINTS, 8);
    }
    const spot = this.hooks.marker('cutter');
    this.cutter = this.scene.add
      .sprite(spot.x, spot.y, TextureKey.GreyFigure, 0)
      .setDepth(spot.y)
      .play({ key: characterAnim.attack(TextureKey.GreyFigure, 'left'), repeat: -1 });
    this.hooks.sound(SoundKey.BossRoar, 0.3);
    this.hooks.toast('Wolves - and someone at the top of the clearing, cutting.', '#9fe8ff');
  }

  /** He has what he came for and walks off north, in no particular hurry. */
  private leave(): void {
    this.stage = 'leaving';
    const cutter = this.cutter;
    if (!cutter) return;
    cutter.play(characterAnim.walk(TextureKey.GreyFigure, 'up'));
    this.scene.tweens.add({
      targets: cutter,
      y: cutter.y - 56,
      alpha: 0,
      duration: LEAVE_MS,
      ease: 'Sine.easeIn',
      onComplete: () => this.drain(),
    });
  }

  /** The colour goes out of the wood. The map behind it is swapped while the screen is pale. */
  private drain(): void {
    this.stage = 'none';
    this.cutter?.destroy();
    this.cutter = undefined;
    this.hooks.freeze(DRAIN_MS + 400);
    this.hooks.shake(DRAIN_MS, 0.004);
    this.hooks.sound(SoundKey.BarrierOpen, 0.5);
    const wash = this.scene.add
      .rectangle(OVERLAY_ORIGIN.x, OVERLAY_ORIGIN.y, GAME_WIDTH, GAME_HEIGHT, ASH)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(Number.MAX_SAFE_INTEGER)
      .setAlpha(0);
    this.scene.tweens.add({
      targets: wash,
      alpha: 1,
      duration: DRAIN_MS,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.state.flags.add(GLADE_AFTERMATH_FLAG);
        this.hooks.save();
        // Fading back in from the same pale grey makes the swap read as the colour going
        // out of the wood rather than as a cut to another map.
        this.hooks.reload('clearing', ASH);
      },
    });
  }

  // --- What gets up out of it -----------------------------------------------------------------

  private layBody(): Phaser.GameObjects.Image {
    const spot = this.hooks.marker('fallen');
    return this.scene.add
      .image(spot.x, spot.y, TextureKey.WolfFallen)
      .setOrigin(0.5, 0.8)
      .setDepth(spot.y);
  }

  private raiseTheBody(time: number): void {
    const boss = this.boss;
    const body = this.body;
    if (!boss || !body) return;
    this.stage = 'rising';
    this.hooks.freeze(RISE_MS);
    this.hooks.toast('The ash is moving.', '#9fe8ff');

    // It twitches first, so the player gets a moment to understand what they are watching.
    this.scene.tweens.add({ targets: body, x: body.x + 2, duration: 70, yoyo: true, repeat: 6 });
    this.scene.time.delayedCall(700, () => {
      this.hooks.burst(body.x, body.y, CYAN_TINTS, 20);
      this.hooks.sound(SoundKey.Crystal, 0.5);
      this.scene.tweens.add({ targets: body, alpha: 0, duration: 500 });
      boss.setVisible(true).setAlpha(0).setScale(0.4);
      this.scene.tweens.add({
        targets: boss,
        alpha: 1,
        scale: 1,
        duration: 900,
        ease: 'Back.easeOut',
      });
    });
    this.scene.time.delayedCall(RISE_MS - 300, () => {
      body.destroy();
      this.body = undefined;
      boss.body.enable = true;
      boss.body.reset(boss.x, boss.y);
      boss.activate(time + RISE_MS);
      this.state.flags.add(GLADE_RISEN_FLAG);
      this.hooks.save();
      this.stage = 'none';
    });
  }
}
