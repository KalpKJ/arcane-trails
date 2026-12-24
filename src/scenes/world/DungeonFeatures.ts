import Phaser from 'phaser';
import { SoundKey, TextureKey } from '../../assets';
import type { MapId } from '../../data/maps';
import { LIGHT_ORB, LIGHT_RADIUS, spellFlag } from '../../data/spells';
import { Barrier, Crystal, Shrine } from '../../entities/dungeon';
import type { Player, SlotStatus } from '../../entities/Player';
import type { GameState } from '../../state/GameState';
import { playSfx } from '../../systems/audio';
import type { InputMap } from '../../systems/InputMap';
import { Lighting, type LightSource } from '../../systems/Lighting';
import { distance } from '../../utils/vector';

/** What the dungeon needs from the world scene. */
export interface DungeonServices {
  toast(text: string, colour?: string): void;
  save(): void;
}

/** A crystal wakes when the Light Orb comes this close. */
const CRYSTAL_WAKE_RANGE = 34;
const CRYSTAL_LIGHT_RADIUS = 46;
const SHRINE_LIGHT_RADIUS = 40;
/** The orb floats up and to one side of the player. */
const ORB_OFFSET = { x: -10, y: -16 };
const ORB_FOLLOW = 0.12;
const ORB_FADE_WARNING_MS = 5000;

/**
 * Exploration features used by dungeons: darkness and lights, the Light Orb spell,
 * spell shrines, lumen crystals and the barriers they open. Each is optional; a map
 * only gets the parts it places.
 */
export class DungeonFeatures {
  readonly crystals: Crystal[];
  readonly shrines: Shrine[];
  readonly barriers: Barrier[];
  private readonly lighting: Lighting | null;
  private readonly staticLights: LightSource[];
  /** Lights that stay dead until an encounter kindles them, in the order they catch. */
  readonly kindling: LightSource[];
  /** How far a woken crystal shines. Out in the open, further than in a cave. */
  private readonly crystalRadius: number;
  private kindled = 0;
  /** Lights an encounter carries about, such as a boss's own. */
  glows: LightSource[] = [];
  private orb: Phaser.GameObjects.Image | null = null;
  private orbUntil = 0;
  private crystalHintShown = false;

  constructor(
    private readonly scene: Phaser.Scene,
    map: Phaser.Tilemaps.Tilemap,
    private readonly mapId: MapId,
    private readonly state: GameState,
    private readonly services: DungeonServices,
  ) {
    const objects = (type: string) =>
      map.filterObjects('Objects', (obj) => obj.type === type) ?? [];

    this.crystals = objects('crystal').map((obj) => {
      const id = `${mapId}/${obj.name}`;
      return new Crystal(scene, obj.x ?? 0, obj.y ?? 0, id, state.flags.has(crystalFlag(id)));
    });
    this.shrines = objects('shrine').map((obj) => {
      const spell = String(property(obj, 'spell') ?? LIGHT_ORB.id);
      return new Shrine(scene, obj.x ?? 0, obj.y ?? 0, spell, state.flags.has(spellFlag(spell)));
    });
    this.barriers = objects('barrier').flatMap((obj) => {
      const id = `${mapId}/${obj.name}`;
      if (state.flags.has(barrierFlag(id))) return [];
      const rect = new Phaser.Geom.Rectangle(
        obj.x ?? 0,
        obj.y ?? 0,
        obj.width ?? 0,
        obj.height ?? 0,
      );
      const barrier = new Barrier(scene, rect, id, this.crystals.length);
      barrier.setProgress(this.crystals.filter((crystal) => crystal.isLit).length);
      return [barrier];
    });
    const source = (obj: Phaser.Types.Tilemaps.TiledObject): LightSource => ({
      x: obj.x ?? 0,
      y: obj.y ?? 0,
      radius: Number(property(obj, 'radius') ?? 60),
    });
    const lamps = objects('light');
    this.staticLights = lamps.filter((obj) => !property(obj, 'kindle')).map(source);
    this.kindling = lamps.filter((obj) => property(obj, 'kindle')).map(source);

    const dark = mapProperty(map, 'dark') === 'true';
    this.lighting = dark
      ? new Lighting(scene, Number(mapProperty(map, 'gloom') ?? undefined) || undefined)
      : null;
    this.crystalRadius = Number(mapProperty(map, 'lampRadius') ?? CRYSTAL_LIGHT_RADIUS);
  }

  /** Objects that block movement and projectiles. */
  get solids(): Phaser.GameObjects.GameObject[] {
    return [...this.crystals, ...this.shrines, ...this.barriers];
  }

  get knowsLightOrb(): boolean {
    return this.state.flags.has(spellFlag(LIGHT_ORB.id));
  }

  /** Shrines that still have something to teach. */
  interactables(): Shrine[] {
    return this.shrines.filter((shrine) => !shrine.isUsed);
  }

  useShrine(shrine: Shrine): void {
    if (shrine.isUsed) return;
    shrine.use();
    this.state.flags.add(spellFlag(shrine.spellId));
    playSfx(this.scene, SoundKey.SpellLearn, 0.5);
    this.services.toast(`Learned ${LIGHT_ORB.name}!`, '#ffd75e');
    this.services.toast('Press L to cast it', '#ffd75e');
    this.services.save();
  }

  update(time: number, player: Player, controls: InputMap): void {
    if (controls.justPressed('spell1') && player.isAlive) this.castLightOrb(time, player);
    this.updateOrb(time, player);
    this.updateCrystals(player);
    this.relight(player);
  }

  /** Light the first `count` of the kindling lights, and no more. */
  kindle(count: number): void {
    this.kindled = count;
  }

  /** Redraw the darkness alone, for cutscenes that move the camera while the world waits. */
  relight(player: Player): void {
    this.lighting?.update(this.scene.cameras.main, this.lights(player));
  }

  /** HUD slot for the Light Orb, or null before it is learned. */
  spellStatus(time: number, player: Player): SlotStatus | null {
    if (!this.knowsLightOrb) return null;
    return {
      name: LIGHT_ORB.name,
      cooldown: 0,
      cost: LIGHT_ORB.cost,
      affordable: player.mana.canAfford(LIGHT_ORB.cost),
      texture: TextureKey.LightOrb,
      active: time < this.orbUntil,
    };
  }

  private castLightOrb(time: number, player: Player): void {
    if (!this.knowsLightOrb) return;
    if (!player.mana.trySpend(LIGHT_ORB.cost)) {
      playSfx(this.scene, SoundKey.NoMana, 0.35);
      return;
    }
    playSfx(this.scene, SoundKey.OrbCast, 0.45);
    this.orbUntil = time + LIGHT_ORB.durationMs;
    if (!this.orb) {
      this.orb = this.scene.add
        .image(player.x + ORB_OFFSET.x, player.y + ORB_OFFSET.y, TextureKey.LightOrb)
        .setDepth(Number.MAX_SAFE_INTEGER / 2);
    }
    this.orb.setAlpha(1).setVisible(true);
    this.scene.tweens.killTweensOf(this.orb);
    this.scene.tweens.chain({
      targets: this.orb,
      tweens: [
        { scale: { from: 0.25, to: 1.65 }, duration: 175, ease: 'Quad.In' },
        { scale: 1, duration: 145, ease: 'Quad.Out' },
      ],
    });
    const charge = this.scene.add.graphics().setDepth(this.orb.depth);
    this.scene.tweens.add({
      targets: { radius: 21 },
      radius: 1,
      duration: 250,
      onUpdate: (_tween: Phaser.Tweens.Tween, state: { radius: number }) => {
        charge.clear();
        if (!this.orb) return;
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + state.radius * 0.09;
          charge
            .fillStyle(0xfff7af)
            .fillRect(
              Math.round(this.orb.x + Math.cos(a) * state.radius),
              Math.round(this.orb.y + Math.sin(a) * state.radius),
              2,
              2,
            );
        }
      },
      onComplete: () => charge.destroy(),
    });
  }

  private updateOrb(time: number, player: Player): void {
    if (!this.orb) return;
    if (time >= this.orbUntil) {
      this.orb.destroy();
      this.orb = null;
      return;
    }
    const targetX = player.x + ORB_OFFSET.x;
    const targetY = player.y + ORB_OFFSET.y + Math.sin(time / 300) * 2;
    this.orb.x += (targetX - this.orb.x) * ORB_FOLLOW;
    this.orb.y += (targetY - this.orb.y) * ORB_FOLLOW;
    // Flicker shortly before it runs out, as a warning.
    const left = this.orbUntil - time;
    this.orb.setAlpha(left < ORB_FADE_WARNING_MS && Math.floor(time / 150) % 2 === 0 ? 0.4 : 1);
  }

  private updateCrystals(player: Player): void {
    for (const crystal of this.crystals) {
      if (crystal.isLit) continue;
      if (this.orb && distance(this.orb, crystal) < CRYSTAL_WAKE_RANGE) {
        this.wakeCrystal(crystal);
      } else if (!this.crystalHintShown && distance(player, crystal) < CRYSTAL_WAKE_RANGE) {
        this.crystalHintShown = true;
        this.services.toast(
          this.knowsLightOrb
            ? 'The crystal is cold. Bring your Light Orb close.'
            : 'The crystal is cold and dark. Perhaps light would wake it.',
        );
      }
    }
  }

  private wakeCrystal(crystal: Crystal): void {
    crystal.light();
    this.state.flags.add(crystalFlag(crystal.crystalId));
    playSfx(this.scene, SoundKey.Crystal, 0.5);
    const lit = this.crystals.filter((c) => c.isLit).length;
    for (const barrier of this.barriers) barrier.setProgress(lit);
    this.services.toast(`A crystal awakens (${lit}/${this.crystals.length})`, '#9fe8ff');

    if (lit === this.crystals.length) {
      for (const barrier of this.barriers) {
        this.state.flags.add(barrierFlag(barrier.barrierId));
        barrier.open();
      }
      if (this.barriers.length > 0) {
        playSfx(this.scene, SoundKey.BarrierOpen, 0.5);
        this.scene.cameras.main.shake(300, 0.004);
        this.services.toast('Somewhere, a barrier fades away.', '#c9a8ff');
      }
    }
    this.services.save();
  }

  private lights(player: Player): LightSource[] {
    // The learned spell lights the well passively, so the ladder stays visible even at zero mana.
    const radius =
      this.mapId === 'old-well' && this.knowsLightOrb ? LIGHT_RADIUS.withOrb : LIGHT_RADIUS.player;
    const lights: LightSource[] = [
      { x: player.x, y: player.y, radius },
      ...this.staticLights,
      ...this.kindling.slice(0, this.kindled),
    ];
    lights.push(...this.glows);
    // A ward is seen by its own light: it is what tells the player the way on is shut.
    for (const barrier of this.barriers) if (barrier.isShut) lights.push(barrier.light);
    if (this.orb) lights.push({ x: this.orb.x, y: this.orb.y, radius: LIGHT_RADIUS.withOrb });
    for (const crystal of this.crystals) {
      if (crystal.isLit) lights.push({ x: crystal.x, y: crystal.y, radius: this.crystalRadius });
    }
    for (const shrine of this.shrines) {
      if (!shrine.isUsed) lights.push({ x: shrine.x, y: shrine.y, radius: SHRINE_LIGHT_RADIUS });
    }
    return lights;
  }
}

export const crystalFlag = (id: string) => `crystal:${id}`;
export const barrierFlag = (id: string) => `barrier:${id}`;

function property(obj: Phaser.Types.Tilemaps.TiledObject, name: string): unknown {
  const props = (obj.properties ?? []) as { name: string; value: unknown }[];
  return props.find((p) => p.name === name)?.value;
}

function mapProperty(map: Phaser.Tilemaps.Tilemap, name: string): unknown {
  const props = (map.properties ?? []) as { name: string; value: unknown }[];
  return props.find((p) => p.name === name)?.value;
}
