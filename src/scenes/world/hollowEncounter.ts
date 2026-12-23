import Phaser from 'phaser';
import { SoundKey } from '../../assets';
import type { Boss } from '../../entities/enemies/Boss';
import type { Enemy } from '../../entities/enemies/Enemy';
import { Barrier } from '../../entities/dungeon';
import type { DungeonFeatures } from './DungeonFeatures';

export interface EncounterHooks {
  cinematic(active: boolean): void;
  /** Stop the player and the enemies passing `wall`. */
  block(wall: Phaser.GameObjects.GameObject): void;
  shake(durationMs: number, intensity: number): void;
  sound(key: SoundKey, volume?: number): void;
  burst(x: number, y: number, tints: number[], count: number): void;
}

/** `waiting` and `rising` are the director's; once `fighting`, the boss runs itself. */
type Stage = 'none' | 'waiting' | 'rising' | 'fighting';

const SPORE = [0xc15cff, 0x7a4a8a, 0x3d5a3a];
const HEART_GLOW = 58;
/** Milliseconds from stepping into the arena. */
const BEAT = { brazier: 450, apart: 230, rise: 1550, roar: 2250, release: 2950 } as const;

/**
 * The Mire Heart's entrance. Until the player is inside, the arena is dark and the boss is not
 * there to be seen. Then the way back seals, the braziers catch one by one, and it comes up
 * out of the floor.
 */
export class HollowEncounter {
  private stage: Stage = 'none';
  private readonly braziers: Phaser.GameObjects.Image[] = [];
  private seal: Barrier | null = null;
  /** Across Elin's alcove for as long as the Heart lives: nobody fights in there with her. */
  private keep: Barrier | null = null;
  private readonly home: { x: number; y: number };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: Phaser.Tilemaps.Tilemap,
    private readonly boss: Boss | null,
    private readonly dungeon: DungeonFeatures,
    private readonly hooks: EncounterHooks,
  ) {
    this.home = { x: boss?.x ?? 0, y: boss?.y ?? 0 };
    // Only the Hollow has lights waiting to be kindled.
    if (!dungeon.kindling.length) return;
    for (const { x, y } of dungeon.kindling)
      this.braziers.push(
        scene.add
          .image(x, y + 8, 'hollow-brazier', 0)
          .setOrigin(0.5, 1)
          .setDepth(y + 8),
      );
    scene.time.addEvent({ delay: 120, loop: true, callback: () => this.flicker() });
    // A dead boss leaves its arena lit.
    if (boss) {
      this.keep = this.ward('ward');
      this.reset();
    } else this.light(this.braziers.length);
  }

  /** True while the boss must not wake on its own. */
  get controlsBoss(): boolean {
    return this.stage === 'waiting' || this.stage === 'rising';
  }

  enter(): void {
    const boss = this.boss;
    if (this.stage !== 'waiting' || !boss) return;
    this.stage = 'rising';
    const { scene, hooks, home } = this;
    const camera = scene.cameras.main;
    hooks.cinematic(true);
    this.close();
    camera.stopFollow().pan(home.x, home.y, 900, 'Sine.easeInOut');
    this.braziers.forEach((_, i) =>
      scene.time.delayedCall(BEAT.brazier + i * BEAT.apart, () => {
        this.light(i + 1);
        hooks.sound(SoundKey.Crystal, 0.3);
      }),
    );
    scene.time.delayedCall(BEAT.rise, () => {
      boss.enableBody(true, home.x, home.y, true, true);
      // Up out of the floor: flat and low, filling out as it comes.
      boss
        .setScale(1.3, 0.1)
        .setPosition(home.x, home.y + 26)
        .setAlpha(0.4);
      scene.tweens.add({
        targets: boss,
        scaleX: 1,
        scaleY: 1,
        y: home.y,
        alpha: 1,
        duration: 620,
        ease: 'Back.easeOut',
      });
      hooks.sound(SoundKey.SporeBurst, 0.5);
      hooks.burst(home.x, home.y + 24, SPORE, 30);
      hooks.shake(650, 0.005);
    });
    scene.time.delayedCall(BEAT.roar, () => boss.activate(scene.time.now));
    scene.time.delayedCall(BEAT.release, () => {
      this.stage = 'fighting';
      hooks.cinematic(false);
    });
  }

  /** The heart's own light follows it about, and the ward keeps its glow. */
  update(): void {
    if (this.stage === 'none') return;
    const { boss, seal } = this;
    this.dungeon.glows = [
      ...(boss?.active ? [{ x: boss.x, y: boss.y + 8, radius: HEART_GLOW }] : []),
      ...[seal, this.keep].flatMap((ward) => (ward ? [ward.light] : [])),
    ];
  }

  playerRespawned(): void {
    // Respawning the area has just put the boss back on the floor, so it has to go again.
    if (this.stage !== 'none') this.reset();
  }

  enemyDefeated(enemy: Enemy): void {
    if (this.stage === 'none' || enemy !== this.boss) return;
    this.stage = 'none';
    this.dungeon.glows = [];
    this.seal?.open();
    this.keep?.open();
    this.seal = this.keep = null;
  }

  private reset(): void {
    this.stage = 'waiting';
    this.seal?.destroy();
    this.seal = null;
    this.light(0);
    this.boss?.disableBody(true, true);
  }

  /** The ward comes down again behind the player, so the fight cannot be walked out of. */
  private close(): void {
    this.seal = this.ward('barrier');
    this.hooks.sound(SoundKey.BarrierOpen, 0.5);
    this.hooks.shake(260, 0.006);
  }

  /** Raises a ward over the map object of this type. */
  private ward(type: string): Barrier | null {
    const at = this.map.findObject('Objects', (obj) => obj.type === type);
    if (!at) return null;
    const rect = new Phaser.Geom.Rectangle(at.x ?? 0, at.y ?? 0, at.width, at.height);
    const ward = new Barrier(this.scene, rect, type, 0);
    this.hooks.block(ward);
    return ward;
  }

  private light(count: number): void {
    this.dungeon.kindle(count);
    this.braziers.forEach((brazier, i) => brazier.setFrame(i < count ? 1 : 0));
  }

  private flicker(): void {
    for (const brazier of this.braziers) {
      if (String(brazier.frame.name) === '0') continue;
      brazier.setFrame(1 + Math.floor(Math.random() * 3));
    }
  }
}
