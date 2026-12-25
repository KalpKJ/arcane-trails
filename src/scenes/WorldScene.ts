import { RedwashRescue } from './world/redwashRescue';
import { followsVoice, HEARD_GREY, RESCUE } from '../data/redRoad';
import { lane } from '../entities/enemies/telegraph';
import { hitsSprite } from '../systems/combatMotion';
import { impact, LIGHT_DEPTH, shockwave, spray } from '../entities/combatFx';
import { playEffect } from '../entities/effects';
import { shadow } from '../entities/pixelShapes';
import type { LivingMap } from './world/living';
import { footing, obscuresSpeaker, regions, GRID } from '../data/visuals';
import Phaser from 'phaser';
import { SoundKey, TextureKey, TILESET_NAME } from '../assets';
import { ABILITY_FLAG } from '../data/classes';
import { getItem, isItemId, kitFor, type ItemId } from '../data/items';
import { MAP_MUSIC } from '../data/music';
import { isMapId, MAP_REQUIRES, mapVariant, type MapVariant, type MapId } from '../data/maps';
import {
  GLADE_CALLED,
  isNpcId,
  NPCS,
  pickDialogue,
  type ShopId,
  placementVisible,
  type DialogueEntry,
} from '../data/npcs';
import { QUESTS } from '../data/quests';
import { Chest } from '../entities/Chest';
import { Rootling } from '../entities/enemies/Rootling';
import { Thresher } from '../entities/enemies/Thresher';
import { Pathfinder } from '../systems/pathfinding';
import { Clue } from '../entities/Clue';
import { CLUES, clueFlag, isClueId, type ClueId } from '../data/clues';
import { REGIONS, regionOf } from '../data/regions';
import { Shrine } from '../entities/dungeon';
import { bossFlag, ROOTLING, type EnemyId } from '../data/enemies';
import { createEnemy, isEnemyId } from '../entities/enemies';
import { isBoss, type Boss, type BossHooks } from '../entities/enemies/Boss';
import { EnemyEvent, type Enemy } from '../entities/enemies/Enemy';
import { Npc, type QuestMarker } from '../entities/Npc';
import { Pickup, type PickupContents } from '../entities/Pickup';
import { Player, PlayerEvent } from '../entities/Player';
import { Projectile, type ProjectileLaunch } from '../entities/Projectile';
import { GameEvent, type QuestTracker } from '../events';
import { GameState } from '../state/GameState';
import { playSfx } from '../systems/audio';
import { calculateDamage } from '../systems/combat';
import { InputMap } from '../systems/InputMap';
import { rollLoot } from '../systems/loot';
import type { QuestEvent } from '../systems/QuestLog';
import { getMusic } from '../systems/music/MusicPlayer';
import { saveStorage } from '../systems/save';
import { showDamageNumber } from '../ui/damageNumbers';
import { keyFor } from '../ui/keys';
import { OUTLINE, TEXT } from '../ui/text';
import { distance, type Direction, type Vec2 } from '../utils/vector';
import type { DialogueSceneData } from './DialogueScene';
import { atmosphere } from './world/village';
import { wakeAtHome } from './world/wakeAtHome';
import { DungeonFeatures } from './world/DungeonFeatures';
import { HollowEncounter } from './world/hollowEncounter';
import { characterAnim } from '../entities/animations';
import { GladeIncident } from './world/gladeIncident';
import { dressGround, landmarks } from './world/scenery';

export interface WorldSceneData {
  /** Map and spawn point to load. Defaults to where the saved game left off. */
  map?: MapId;
  spawn?: string;
  wakeUp?: boolean;
  /** Colour to fade in from. Defaults to black; the glade fades in from ash. */
  fade?: number;
  /** Just back from choosing a class: Rowan speaks first. */
  enlisted?: boolean;
}

/** Tiled id of the wall tile that makes the glade's roots solid. */
const ROOT_FOOTPRINT = 13;

type TileLayer = NonNullable<ReturnType<Phaser.Tilemaps.Tilemap['createLayer']>>;

/** Rectangles from the map's object layer, in world pixels. */
interface Area {
  name: string;
  rect: Phaser.Geom.Rectangle;
  targetMap?: MapId;
  targetSpawn?: string;
}

const CAMERA_LERP = 0.12;
const HITSTOP_PLAYER_MS = 70;
const MAX_PROJECTILES = 64;
const DEATH_FADE_MS = 600;
const TRANSITION_FADE_MS = 250;
/** How close the player must be to a chest or NPC to interact. */
const INTERACT_RANGE = 22;
/** Gold drops are split into at most this many coins. */
const MAX_COINS_PER_DROP = 5;
const ENEMY_DEATH_TINTS = [0x6cc04a, 0x8a8f9e, 0xd4f5b0, 0xc8ccd6];
const EXPLOSION_TINTS = [0xff7a2a, 0xffd75e, 0xb8321c];
const LEVEL_UP_TINTS = [0xffd75e, 0xfff2a8, 0xe8c46a];
const TOP_DEPTH = Number.MAX_SAFE_INTEGER / 2;
/**
 * A high-contrast reticle cursor: white strokes over a thick dark outline with a cyan centre,
 * so the aim point stays visible over grass, stone, dirt and dark caves alike. The browser's
 * plain "crosshair" is a thin black cross that vanishes on busy or dark tiles.
 */
const RETICLE_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='0 0 26 26'>
<g fill='none' stroke='#0a0a0a' stroke-width='4' stroke-linecap='round'>
<path d='M13 2.5V9 M13 17V23.5 M2.5 13H9 M17 13H23.5'/></g>
<g fill='none' stroke='#f7fbff' stroke-width='1.8' stroke-linecap='round'>
<path d='M13 2.5V9 M13 17V23.5 M2.5 13H9 M17 13H23.5'/></g>
<circle cx='13' cy='13' r='2.1' fill='#45e6ff' stroke='#0a0a0a' stroke-width='1.2'/></svg>`;
const CROSSHAIR_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(RETICLE_SVG)}") 13 13, crosshair`;
/** Shadows sit just above the ground, below every character. */
const SHADOW_DEPTH = 5;
/** How much of the player's speed is left in silt. */
const SILT_DRAG = 0.52;
/** Entering this zone wakes the map's boss. */
const BOSS_ARENA_ZONE = 'boss-arena';

/** An arrowhead with a notch in it. A plain triangle at this size could be pointing any of three ways. */
const dart = (tip: number, wing: number, notch: number) => [
  new Phaser.Math.Vector2(tip, 0),
  new Phaser.Math.Vector2(notch - 9, wing),
  new Phaser.Math.Vector2(notch - 5, 0),
  new Phaser.Math.Vector2(notch - 9, -wing),
];

/**
 * One map of the world: player, enemies, NPCs, projectiles, loot, collisions and combat.
 * Changing maps restarts this scene; anything that must persist lives in GameState.
 */
export class WorldScene extends Phaser.Scene {
  private state!: GameState;
  private mapId!: MapId;
  private variant!: MapVariant;
  private player!: Player;
  private controls!: InputMap;
  private enemies: Enemy[] = [];
  private chests: Chest[] = [];
  private npcs: Npc[] = [];
  private clues: Clue[] = [];
  private underfoot: () => number = () => 1;
  /** Everyone's way to the player, and the player's way to what the quest wants next. */
  private paths!: Pathfinder;
  private guide!: Pathfinder;
  private pointer!: Phaser.GameObjects.Graphics;
  private exits: Area[] = [];
  private ambience?: (time: number, delta: number) => void;
  private darkWell = false;
  private wardrobe?: Area;
  private doors: Area[] = [];
  private zones: Area[] = [];
  /** Zones the player is standing in, so entering triggers once per visit. */
  private occupiedZones = new Set<string>();
  private projectiles!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private satchel: Pickup | null = null;
  private interactPrompt!: Phaser.GameObjects.Text;
  /** Soft contact shadows under characters, redrawn each frame. */
  private shadows!: Phaser.GameObjects.Graphics;
  private spawnPoint: Vec2 = { x: 0, y: 0 };
  /** Where a defeat puts the player. The checkpoint, unless that is inside a boss arena. */
  private respawnPoint: Vec2 = { x: 0, y: 0 };
  private frozenUntil = 0;
  private transitioning = false;
  /** Exit the player is standing in but cannot take, so they are only told once. */
  private refusedExit: MapId | null = null;
  private dungeon!: DungeonFeatures;
  private hollow!: HollowEncounter;
  private warningLanes?: Phaser.GameObjects.Graphics;
  private glade!: GladeIncident;
  private markers = new Map<string, Vec2>();
  private boss: Boss | null = null;
  private bossBarShown = false;
  /** Enemies summoned during a fight. They never respawn. */
  private summoned = new Set<Enemy>();

  constructor() {
    super('World');
  }

  create(data: WorldSceneData): void {
    this.state = GameState.get(this.game);
    this.mapId = data.map ?? this.state.map;
    // Named under the area's own title, but only on crossing from one region into another.
    const region = regionOf(this.mapId);
    const crossed = region !== regionOf(this.state.map) ? REGIONS[region].name : null;
    const spawnName = data.spawn ?? this.state.spawn;
    // Entering a map makes its entrance the checkpoint you return to after a defeat.
    this.state.map = this.mapId;
    this.state.spawn = spawnName;
    this.resetSceneState();

    this.variant = mapVariant(this.mapId, this.state.flags);
    const map = this.make.tilemap({ key: this.variant });
    const tileset = map.addTilesetImage(TILESET_NAME, TextureKey.Tiles);
    if (!tileset) throw new Error(`Tileset "${TILESET_NAME}" not found in map ${this.mapId}`);
    const ground = map.createLayer('Ground', tileset);
    const obstacles = map.createLayer('Obstacles', tileset);
    if (!ground || !obstacles) throw new Error(`Map ${this.mapId} is missing a tile layer`);
    ground.setCollisionByProperty({ collides: true });
    obstacles.setCollisionByProperty({ collides: true });
    let living: LivingMap | undefined;
    const room = 'room-' + this.variant;
    if (this.textures.exists(room)) {
      ground.setVisible(false);
      obstacles.setVisible(false);
      this.add.image(0, 0, room).setOrigin(0);
      if (this.mapId === 'guild-hall' || this.mapId === 'supplies') {
        this.add.image(192, 102, 'counter').setOrigin(0).setDepth(128);
      }
      landmarks(this, map, obstacles, this.variant);
    } else {
      // The great roots are a prop; this is only the ground they stand on.
      if (this.variant === 'ashen-glade')
        obstacles.forEachTile((tile) => {
          if (tile.index === ROOT_FOOTPRINT) tile.setVisible(false);
        });
      living = dressGround(this, ground, obstacles, this.variant);
    }
    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

    this.spawnPoint = this.findSpawnPoint(map, spawnName);
    this.controls = new InputMap(this);
    this.player = new Player(this, this.spawnPoint.x, this.spawnPoint.y, this.state);
    this.enemies = this.createEnemies(map);
    this.chests = this.createChests(map);
    this.npcs = this.createNpcs(map);
    this.clues = this.objectsOfType(map, 'clue').flatMap((obj) =>
      // One that crumbled away stays gone.
      isClueId(obj.name) && !(CLUES[obj.name].art && this.state.flags.has(clueFlag(obj.name)))
        ? [
            new Clue(
              this,
              obj.x ?? 0,
              obj.y ?? 0,
              obj.name,
              this.state.flags.has(clueFlag(obj.name)),
            ),
          ]
        : [],
    );
    const silt = Number(mapProperty(map, 'silt') ?? 0);
    const isOpen = (x: number, y: number) =>
      !ground.getTileAt(x, y)?.collides && !obstacles.getTileAt(x, y)?.collides;
    this.paths = new Pathfinder(map.width, map.height, isOpen);
    this.guide = new Pathfinder(map.width, map.height, isOpen);
    for (const enemy of this.enemies) this.equipEnemy(enemy);
    this.underfoot = () => {
      const { x, bottom } = this.player.body;
      const at = ground.getTileAtWorldXY(x + this.player.body.halfWidth, bottom - 2);
      return silt && at?.index === silt && !this.player.isSureFooted ? SILT_DRAG : 1;
    };
    living?.daily(this.npcs, this.player);
    this.markers = new Map(
      this.objectsOfType(map, 'marker').map((obj) => [obj.name, { x: obj.x ?? 0, y: obj.y ?? 0 }]),
    );
    this.glade = new GladeIncident(this, this.variant, this.state, this.boss, {
      marker: (name) => this.markers.get(name) ?? this.spawnPoint,
      spawnEnemy: (id, x, y) => this.spawnScripted(id, x, y),
      cinematic: (active) => this.cinematic(active),
      reached: () => this.notifyQuests({ type: 'reach', zone: 'glade-clearing' }),
      burst: (x, y, tints, count) => this.burst(x, y, tints, count),
      shake: (ms, intensity) => this.cameras.main.shake(ms, intensity),
      sound: (key, volume) => playSfx(this, key, volume),
      shield: (x, y) => {
        const ward = this.add.zone(x, y, 22, 26);
        this.physics.add.existing(ward, true);
        this.physics.add.collider(this.player, ward);
        this.physics.add.collider(this.projectiles, ward, (a, b) => {
          const shot = a instanceof Projectile ? a : b;
          if (!(shot instanceof Projectile)) return;
          this.burst(shot.x, shot.y, [0xf480da, 0x9136ad], 6);
          this.endProjectile(shot);
        });
      },
      reload: (spawn, fade) => this.scene.restart({ map: this.mapId, spawn, fade }),
      save: () => this.saveGame(),
    });
    this.dungeon = new DungeonFeatures(this, map, this.mapId, this.state, {
      toast: (text, colour) => this.toast(text, colour),
      save: () => this.saveGame(),
    });
    this.hollow = new HollowEncounter(this, map, this.boss, this.dungeon, {
      cinematic: (active) => this.cinematic(active),
      block: (wall) => {
        this.physics.add.collider(this.player, wall);
        this.physics.add.collider(this.enemies, wall);
      },
      shake: (ms, intensity) => this.cameras.main.shake(ms, intensity),
      sound: (key, volume) => playSfx(this, key, volume),
      burst: (x, y, tints, count) => this.burst(x, y, tints, count),
    });
    this.exits = this.areasOfType(map, 'exit');
    this.wardrobe = this.areasOfType(map, 'wardrobe')[0];
    this.doors = this.areasOfType(map, 'door');
    this.zones = this.areasOfType(map, 'zone');
    this.respawnPoint = this.findRespawnPoint(map);
    this.projectiles = this.physics.add.group({
      classType: Projectile,
      maxSize: MAX_PROJECTILES,
      runChildUpdate: false,
    });
    this.pickups = this.physics.add.group();
    this.interactPrompt = this.add
      .text(0, 0, 'E', { ...TEXT.small, ...OUTLINE, color: '#ffd75e' })
      .setOrigin(0.5, 1)
      .setDepth(TOP_DEPTH)
      .setVisible(false);

    this.pointer = this.add
      .graphics()
      .setDepth(TOP_DEPTH)
      .setVisible(false)
      .fillStyle(0x1a1420)
      .fillPoints(dart(11, 7, 3), true)
      .fillStyle(0xe8c46a)
      .fillPoints(dart(8, 4, 1), true);
    this.setUpCollisions([ground, obstacles], obstacles);
    this.createGroundShadows();
    this.darkWell = this.mapId === 'old-well' && !this.dungeon.knowsLightOrb;
    this.ambience = atmosphere(this, this.variant, this.player, this.npcs);
    if (this.darkWell) {
      this.add
        .rectangle(0, 0, map.widthInPixels, map.heightInPixels, 0x030309)
        .setOrigin(0)
        .setDepth(TOP_DEPTH - 1);
      this.interactPrompt
        .setPosition(240, 155)
        .setAlign('center')
        .setLineSpacing(6)
        .setText('Too dark without the Light Orb.\n' + keyFor('interact') + '  Climb back up')
        .setVisible(true);
    }

    this.cameras.main
      .setBounds(0, 0, map.widthInPixels, map.heightInPixels)
      .startFollow(this.player, true, CAMERA_LERP, CAMERA_LERP)
      .fadeIn(
        TRANSITION_FADE_MS * 2,
        (data.fade ?? 0) >> 16,
        ((data.fade ?? 0) >> 8) & 0xff,
        (data.fade ?? 0) & 0xff,
      );
    this.input.setDefaultCursor(CROSSHAIR_CURSOR);

    this.player.on(PlayerEvent.Fire, this.fireProjectile, this);
    this.player.on(PlayerEvent.Hurt, this.handlePlayerHurt, this);
    this.player.on(PlayerEvent.Died, this.handlePlayerDeath, this);
    this.player.on(PlayerEvent.LevelUp, this.handleLevelUp, this);
    this.player.on(PlayerEvent.Sound, (key: SoundKey) => playSfx(this, key, 0.35));
    this.player.on(PlayerEvent.Healed, (amount: number) => {
      showDamageNumber(this, this.player.x, this.player.y, amount, 'heal');
      this.burst(this.player.x, this.player.y, [0x8fe07a, 0xd4f5b0], 10);
    });

    this.player.on(PlayerEvent.WornOff, (name: string) => this.toast(`${name} has worn off`));

    this.restoreSatchel();
    const safe = mapProperty(map, 'safe') === 'true';
    const recovering = this.mapId === 'home' && this.state.flags.has(RESCUE);
    const rested = safe && !recovering && this.restInSafeArea();
    this.warningLanes =
      this.mapId === 'redwash' ? this.add.graphics().setDepth(LIGHT_DEPTH) : undefined;
    // Elin picks more whenever the player has been out on the trails.
    if (!safe) this.state.shelf = {};

    const onResume = () => this.controls.reset();
    this.events.on(Phaser.Scenes.Events.RESUME, onResume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, onResume);
    });

    getMusic(this.game).play(MAP_MUSIC[this.variant]);
    this.saveGame();
    const ready = () => {
      this.transitioning = false;
      this.controls.reset();
      if (!this.scene.isActive('Hud')) this.scene.launch('Hud');
      this.refreshQuestMarkers();
      // Defer one frame so the HUD has finished setting up its listeners.
      this.time.delayedCall(0, () => {
        this.game.events.emit(
          GameEvent.AreaEntered,
          mapDisplayName(map, this.mapId),
          this.mapId,
          crossed,
        );
        this.syncCollections();
        this.broadcastQuestTracker();
        this.glade.start();
        if (data.enlisted) this.welcome();
        if (rested) this.toast('Fully rested', '#8fe07a');
      });
    };
    if (recovering) {
      this.transitioning = true;
      this.player.setVisible(false);
      this.time.delayedCall(0, () => {
        this.cinematic(true);
        this.rescue().recover(() => {
          this.state.flags.delete(RESCUE);
          this.cinematic(false);
          this.notifyQuests({ type: 'talk', npcId: 'guildmaster' });
          this.saveGame();
          ready();
        });
      });
    } else if (data.wakeUp && this.mapId === 'home') {
      this.transitioning = true;
      wakeAtHome(this, this.player, ready);
    } else ready();
  }

  /** The outfit changes with a flourish, and then Rowan gives out the test unprompted. */
  private welcome(): void {
    const rowan = this.npcs.find((npc) => npc.def.id === 'guildmaster');
    this.player.setVelocity(0, 0);
    // The world is about to hold still, before the first frame would have sorted them.
    this.player.setDepth(this.player.y + GRID.feet - GRID.person / 2);
    this.player.play(characterAnim.idle(TextureKey.PlayerPlain, 'up'));
    this.transitioning = true;
    this.game.events.emit(GameEvent.PlayerStatus, this.player.status(this.time.now));
    this.time.delayedCall(700, () => {
      this.player.face('up');
      playSfx(this, SoundKey.LevelUp, 0.4);
      shockwave(this, this.player.x, this.player.body.bottom, 0xffd75e, 24, 500);
      this.burst(this.player.x, this.player.y, LEVEL_UP_TINTS, 22);
    });
    this.time.delayedCall(1700, () => {
      this.transitioning = false;
      if (rowan) this.talkTo(rowan);
    });
  }

  /** Puts back the satchel dropped on the last defeat, if it was dropped in this map. */
  private restoreSatchel(): void {
    const saved = this.state.satchel;
    if (!saved || saved.map !== this.mapId) return;
    this.satchel = new Pickup(this, saved.x, saved.y, { kind: 'satchel', amount: saved.amount });
    // No pop-out: it should lie exactly where it was dropped.
    this.pickups.add(this.satchel);
  }

  /**
   * Safe areas (map property `safe`) fully restore the player on arrival, so the village
   * is a place to recover between trips. Returns whether anything was restored.
   */
  private restInSafeArea(): boolean {
    const hurt =
      this.player.health.current < this.player.health.max ||
      this.player.mana.current < this.player.mana.max;
    this.player.health.reset();
    this.player.mana.reset();
    return hurt;
  }

  override update(time: number, delta: number): void {
    this.ambience?.(time, delta);
    if (this.transitioning) {
      // A cutscene still needs the darkness to follow its camera.
      this.hollow.update();
      this.glade.pulse(time);
      this.dungeon.relight(this.player);
      return;
    }
    if (time < this.frozenUntil) return;
    if (this.physics.world.isPaused) this.unfreeze();

    if (
      this.mapId === 'redwash' &&
      !this.cameras.main.fadeEffect.isRunning &&
      this.player.isAlive &&
      followsVoice(this.state.quests)
    ) {
      if (!this.state.flags.has(HEARD_GREY)) {
        this.state.flags.add(HEARD_GREY);
        this.saveGame();
        this.openOverlay('Dialogue', {
          speaker: 'A voice from the northern cave',
          portrait: TextureKey.GreyFigureChannel,
          voice: SoundKey.GreyCall,
          lines: ['Just a moment… let me catch my breath.'],
          onClose: () => {},
        } satisfies DialogueSceneData);
        return;
      }
      const door = this.clues.find((c) => c.clueId === 'steps-door');
      if (door && distance(this.player.body.center, door) < 55) {
        this.confrontGrey(door);
        return;
      }
    }
    this.controls.update();
    if (!this.state.isRecruit && this.controls.justPressed('inventory') && this.player.isAlive) {
      this.openOverlay('Inventory');
      return;
    }

    if (this.darkWell) {
      if (this.controls.justPressed('interact') || this.controls.justPressed('down'))
        this.changeMap('willowbrook', 'from-old-well');
      return;
    }
    this.player.footing = this.underfoot();
    this.player.update(time, delta, this.controls);
    const target = this.player.isAlive ? this.player.body.center : null;
    this.warningLanes?.clear();
    for (const enemy of this.enemies) {
      enemy.update(time, target);
      if (enemy instanceof Thresher && this.warningLanes) {
        const tell = enemy.warning;
        if (tell)
          lane(
            this.warningLanes,
            enemy.body.center.x,
            enemy.body.center.y,
            tell.angle,
            tell.length,
            16,
            tell.progress,
          );
      }
    }
    for (const npc of this.npcs) npc.update(time);
    // Aim the collect-magnet at the body (feet), not the sprite origin: a 48px sprite's
    // centre is the torso, well above the small feet hitbox, so coins would otherwise park
    // on the sprite and never overlap the collider.
    for (const pickup of this.pickups.getChildren()) {
      (pickup as Pickup).update(time, this.player.body.center);
    }
    this.renderShadows();
    this.updateProjectiles();
    this.updateInteraction();
    this.updateGuide(time);
    this.updateAreas(time);
    this.hollow.update();
    this.dungeon.update(time, this.player, this.controls);
    this.glade.pulse(time);
    if (this.player.isAlive) this.glade.update();
    this.updateBossBar();

    const status = this.player.status(time);
    status.spell = this.dungeon.spellStatus(time, this.player);
    this.game.events.emit(GameEvent.PlayerStatus, status);
  }

  /** Shared with the inventory and shop screens so they can show stats and change gear. */
  getPlayer(): Player {
    return this.player;
  }

  /** Read-only view of the fight, for the development menu (src/dev). */
  get activeEnemies(): readonly Enemy[] {
    // The Howl is already on the map during the ambush, but must stay dormant
    // until the second wolf rises. Both boss activation and kill-all use this view.
    return this.enemies.filter(
      (enemy) =>
        enemy.active &&
        enemy.body.enable &&
        !(enemy === this.boss && (this.glade.controlsBoss || this.hollow.controlsBoss)),
    );
  }

  /** Persists the playthrough to localStorage. Called at natural checkpoints. */
  saveGame(): void {
    if (this.player) {
      this.state.hp = this.player.health.current;
      this.state.mana = this.player.mana.current;
    }
    saveStorage.save(this.state.toSave());
  }

  private resetSceneState(): void {
    this.satchel = null;
    this.frozenUntil = 0;
    this.transitioning = false;
    this.occupiedZones = new Set();
    this.boss = null;
    this.bossBarShown = false;
    this.summoned = new Set();
    this.game.events.emit(GameEvent.BossBar, null);
  }

  /** Pause the world and open a menu scene on top of it. */
  private openOverlay(key: 'Inventory' | 'Shop' | 'Dialogue', data?: object): void {
    this.player.setVelocity(0, 0);
    if (!this.darkWell) this.interactPrompt.setVisible(false);
    this.scene.pause();
    this.scene.launch(key, data);
  }

  private setUpCollisions(walls: TileLayer[], obstacles: TileLayer): void {
    // The group drops destroyed chests from all three colliders.
    const chestGroup = this.physics.add.staticGroup();
    chestGroup.addMultiple(this.chests);
    const objects = [chestGroup, ...this.npcs, ...this.dungeon.solids];
    const solids = [...walls, ...objects];
    const wanderers = this.npcs.filter((npc) => npc.def.wanderRadius !== undefined);
    if (wanderers.length > 0) this.physics.add.collider(wanderers, [...walls, ...this.npcs]);
    this.physics.add.collider(this.player, solids);
    this.physics.add.collider(this.enemies, solids);
    this.physics.add.collider(this.enemies, this.enemies);
    this.physics.add.collider(this.pickups, walls);
    // Phaser may pass collision pairs in either order (sprite-vs-group swaps them),
    // so identify objects by type rather than by argument position.
    this.physics.add.collider(this.projectiles, [obstacles, ...objects], (a, b) => {
      const projectile = a instanceof Projectile ? a : b;
      if (projectile instanceof Projectile) this.endProjectile(projectile);
    });
    this.physics.add.overlap(this.player, this.enemies, (_player, enemy) => {
      this.handleContact(enemy as Enemy);
    });
    this.physics.add.overlap(this.player, this.pickups, (a, b) => {
      const pickup = a instanceof Pickup ? a : b;
      if (pickup instanceof Pickup) this.collect(pickup);
    });
  }

  // --- Map objects ----------------------------------------------------------------------------

  private findSpawnPoint(map: Phaser.Tilemaps.Tilemap, name: string): Vec2 {
    const spawns = this.objectsOfType(map, 'spawn');
    const spawn =
      spawns.find((obj) => obj.name === name) ??
      spawns.find((obj) => obj.name === 'start') ??
      // Somewhere is better than a map that will not open.
      spawns[0];
    if (!spawn || spawn.x === undefined || spawn.y === undefined) {
      throw new Error(`Map ${this.mapId} has no spawn points`);
    }
    return { x: spawn.x, y: spawn.y };
  }

  /**
   * Where a defeat puts the player. The glade's checkpoint sits in the middle of the arena,
   * so dying to the Ashen Howl dropped the player back on top of it, mid-fight. Fall back to
   * any spawn outside the arena - for the glade, the trail up from the village.
   */
  private findRespawnPoint(map: Phaser.Tilemaps.Tilemap): Vec2 {
    const arena = this.zones.find((zone) => zone.name === BOSS_ARENA_ZONE)?.rect;
    if (!arena?.contains(this.spawnPoint.x, this.spawnPoint.y)) return this.spawnPoint;
    const outside = this.objectsOfType(map, 'spawn')
      .map((obj) => ({ x: obj.x ?? 0, y: obj.y ?? 0 }))
      .find((point) => !arena.contains(point.x, point.y));
    return outside ?? this.spawnPoint;
  }

  private createEnemies(map: Phaser.Tilemaps.Tilemap): Enemy[] {
    return this.objectsOfType(map, 'enemy').flatMap((obj) => {
      const id = property(obj, 'enemyId');
      if (!isEnemyId(id)) {
        console.warn(`Skipping enemy object ${obj.id}: unknown enemyId`, id);
        return [];
      }
      // Defeated bosses stay defeated.
      if (this.state.flags.has(bossFlag(id))) return [];
      const enemy = createEnemy(id, this, obj.x ?? 0, obj.y ?? 0);
      enemy.on(EnemyEvent.Died, this.handleEnemyDeath, this);
      enemy.on(EnemyEvent.Called, this.handleCall, this);
      if (isBoss(enemy)) {
        this.boss = enemy;
        enemy.setHooks(this.bossHooks());
      }
      return [enemy];
    });
  }

  /** What a creature needs to know about the map it was put in. Bosses steer for themselves. */
  private equipEnemy(enemy: Enemy): void {
    if (isBoss(enemy)) return;
    enemy.paths = this.paths;
    if (enemy instanceof Rootling) enemy.hasSleeper = () => this.sleeperFor(enemy) !== null;
  }

  /** The nearest thing asleep that a rootling could wake, and that could then reach the player. */
  private sleeperFor(caller: Enemy): Thresher | null {
    const { callRange, callWalk } = ROOTLING;
    let best: Thresher | null = null,
      nearest = callRange;
    for (const enemy of this.enemies) {
      if (!(enemy instanceof Thresher) || !enemy.isAsleep) continue;
      const d = distance(enemy, caller);
      if (d >= nearest) continue;
      const way = this.paths.route(enemy.body.center, this.player.body.center);
      if (!way || way.distance > callWalk) continue;
      best = enemy;
      nearest = d;
    }
    return best;
  }

  private bossHooks(): BossHooks {
    return {
      keepInside: ({ x, y }, width, height) => {
        const arena = this.zones.find((zone) => zone.name === BOSS_ARENA_ZONE)?.rect;
        if (!arena) return { x, y };
        return {
          x: Phaser.Math.Clamp(x, arena.left + width / 2, arena.right - width / 2),
          y: Phaser.Math.Clamp(y, arena.top + height / 2, arena.bottom - height / 2),
        };
      },
      damageArea: (x, y, radius, damage, source) => {
        if (!this.player.isAlive) return;
        // A little leeway so the hit matches what the telegraph showed.
        if (distance(this.player.body.center, { x, y }) > radius + 4) return;
        const dealt = calculateDamage({ power: damage, defense: this.player.stats.defense });
        this.player.takeHit(this.time.now, dealt, source ?? { x, y });
      },
      summon: (enemyId, x, y) => {
        this.spawnScripted(enemyId, x, y);
        this.burst(x, y, ENEMY_DEATH_TINTS, 10);
      },
      burst: (x, y, tints, count) => this.burst(x, y, tints, count),
      sound: (key, volume) => playSfx(this, key, volume),
      shake: (durationMs, intensity) => this.cameras.main.shake(durationMs, intensity),
    };
  }

  /**
   * An enemy placed by a script rather than by the map: a boss's adds, the wolves waiting in
   * the glade. It counts for quests like any other and is gone for good once defeated.
   */
  private spawnScripted(enemyId: EnemyId, x: number, y: number): Enemy {
    const enemy = createEnemy(enemyId, this, x, y);
    enemy.on(EnemyEvent.Died, this.handleEnemyDeath, this);
    enemy.on(EnemyEvent.Called, this.handleCall, this);
    this.equipEnemy(enemy);
    this.summoned.add(enemy);
    // The colliders hold this same array, so new members collide straight away.
    this.enemies.push(enemy);
    return enemy;
  }

  private updateBossBar(): void {
    const boss = this.boss;
    const show = boss !== null && boss.isActive && this.player.isAlive;
    if (show) {
      this.game.events.emit(GameEvent.BossBar, { name: boss.def.name, ratio: boss.health.ratio });
    } else if (this.bossBarShown) {
      this.game.events.emit(GameEvent.BossBar, null);
    }
    // Boss music while the fight is on, the area's own track otherwise.
    if (show !== this.bossBarShown)
      getMusic(this.game).play(show ? 'boss' : MAP_MUSIC[this.variant]);
    this.bossBarShown = show;
  }

  private createChests(map: Phaser.Tilemaps.Tilemap): Chest[] {
    return this.objectsOfType(map, 'chest').flatMap((obj) => {
      const chestId = `${this.mapId}/${obj.name || obj.id}`;
      if (this.state.openedChests.has(chestId)) return [];
      const itemId = property(obj, 'itemId');
      const gold = property(obj, 'gold');
      if (itemId !== undefined && !isItemId(itemId)) {
        console.warn(`Chest ${obj.id} has unknown itemId`, itemId);
      }
      // Kit chests name one half of a pair; the player finds the half they can use.
      const forThisClass = isItemId(itemId) ? kitFor(itemId, this.state.classDef.id) : null;
      return new Chest(
        this,
        obj.x ?? 0,
        obj.y ?? 0,
        { itemId: forThisClass, gold: typeof gold === 'number' ? gold : 0 },
        chestId,
      );
    });
  }

  private createNpcs(map: Phaser.Tilemaps.Tilemap): Npc[] {
    return this.objectsOfType(map, 'npc').flatMap((obj) => {
      const id = property(obj, 'npcId');
      if (!isNpcId(id)) {
        console.warn(`Skipping NPC object ${obj.id}: unknown npcId`, id);
        return [];
      }
      const needsFlag = property(obj, 'needsFlag');
      const hiddenByFlag = property(obj, 'hiddenByFlag');
      const visible = placementVisible(
        this.state.flags,
        typeof needsFlag === 'string' ? needsFlag : undefined,
        typeof hiddenByFlag === 'string' ? hiddenByFlag : undefined,
      );
      if (!visible) return [];
      const facing = property(obj, 'facing');
      const direction: Direction =
        facing === 'up' || facing === 'left' || facing === 'right' ? facing : 'down';
      return [new Npc(this, obj.x ?? 0, obj.y ?? 0, NPCS[id], direction)];
    });
  }

  private areasOfType(map: Phaser.Tilemaps.Tilemap, type: string): Area[] {
    return this.objectsOfType(map, type).map((obj) => {
      const targetMap = property(obj, 'targetMap');
      const targetSpawn = property(obj, 'targetSpawn');
      return {
        name: obj.name,
        rect: new Phaser.Geom.Rectangle(obj.x ?? 0, obj.y ?? 0, obj.width ?? 0, obj.height ?? 0),
        targetMap: isMapId(targetMap) ? targetMap : undefined,
        targetSpawn: typeof targetSpawn === 'string' ? targetSpawn : undefined,
      };
    });
  }

  private objectsOfType(map: Phaser.Tilemaps.Tilemap, type: string) {
    return map.filterObjects('Objects', (obj) => obj.type === type) ?? [];
  }

  // --- Exits and zones ------------------------------------------------------------------------

  private updateAreas(time: number): void {
    if (!this.player.isAlive) return;
    const { x, y } = this.player.body.center;

    if (this.state.needsOutfit) return;
    const exit = this.exits.find((area) => area.rect.contains(x, y));
    if (exit?.targetMap) {
      const refusal = this.exitRefusal(exit.targetMap);
      if (!refusal) {
        this.changeMap(exit.targetMap, exit.targetSpawn ?? 'start');
        return;
      }
      // Only say it once per approach, or it would fire every frame they stand there.
      if (this.refusedExit !== exit.targetMap) {
        this.refusedExit = exit.targetMap;
        this.toast(refusal, '#ffd75e');
      }
      return;
    }
    this.refusedExit = null;

    for (const zone of this.zones) {
      const inside = zone.rect.contains(x, y);
      if (inside && !this.occupiedZones.has(zone.name)) {
        this.occupiedZones.add(zone.name);
        if (zone.name === BOSS_ARENA_ZONE) {
          if (this.hollow.controlsBoss) this.hollow.enter();
          else if (!this.glade.controlsBoss) this.boss?.activate(time);
        }
        this.notifyQuests({ type: 'reach', zone: zone.name });
      } else if (!inside) {
        this.occupiedZones.delete(zone.name);
      }
    }
  }

  /**
   * Why the player cannot take this exit, or null if they can. Covers both the story gate
   * on a map and the arena sealing itself once a boss has woken up.
   */
  private exitRefusal(target: MapId): string | null {
    if (this.glade.inCombat) return 'The wolves are blocking the trail.';
    if (this.boss?.isActive && this.player.isAlive) {
      return 'Roots have closed the way out.';
    }
    const gate = MAP_REQUIRES[target];
    if (!gate) return null;
    const status = this.state.quests.status(gate.quest);
    const met = gate.need === 'started' ? status !== 'not-started' : status === 'complete';
    return met ? null : gate.refusal;
  }

  private changeMap(map: MapId, spawn: string): void {
    this.transitioning = true;
    this.player.setVelocity(0, 0);
    this.state.hp = this.player.health.current;
    this.state.mana = this.player.mana.current;
    this.cameras.main.fadeOut(TRANSITION_FADE_MS, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.restart({ map, spawn } satisfies WorldSceneData);
    });
  }

  // --- Interaction (chests and NPCs) ----------------------------------------------------------

  private updateInteraction(): void {
    const feet = this.player.body.center;
    if (this.state.needsOutfit && this.wardrobe) {
      const rect = this.wardrobe.rect;
      const near = rect.contains(feet.x, feet.y);
      this.interactPrompt
        .setPosition(rect.centerX, rect.top - 48)
        .setVisible(true)
        .setText(near ? keyFor('interact') + '  Get dressed' : 'Wardrobe  ◆');
      if (near && this.controls.justPressed('interact')) {
        this.state.dress();
        this.interactPrompt.setVisible(false);
        playSfx(this, SoundKey.UiConfirm, 0.35);
        this.burst(this.player.x, this.player.y, [0xffce79, 0xfff4cb], 10);
        this.saveGame();
      }
      return;
    }
    const door = this.doors.find((d) => d.rect.contains(feet.x, feet.y));
    if (door?.targetMap && this.player.isAlive) {
      this.interactPrompt
        .setVisible(true)
        .setPosition(door.rect.centerX, door.rect.top - 38)
        .setText(keyFor('interact') + '  ' + door.name);
      if (this.controls.justPressed('interact')) this.changeMap(door.targetMap, 'start');
      return;
    }
    const target = this.player.isAlive ? this.nearestInteractable() : null;
    this.interactPrompt.setText(keyFor('interact'));
    this.interactPrompt.setVisible(target !== null);
    if (!target) return;

    const offset = target instanceof Npc || target instanceof Chest ? 22 : 12;
    this.interactPrompt.setPosition(target.x, target.y - offset + Math.sin(this.time.now / 150));
    if (!this.controls.justPressed('interact')) return;
    if (target instanceof Npc) this.talkTo(target);
    else if (target instanceof Shrine) this.dungeon.useShrine(target);
    else if (target instanceof Clue) this.read(target);
    else this.openChest(target);
  }

  private nearestInteractable(): Chest | Npc | Shrine | Clue | null {
    const feet = this.player.body.center;
    let best: Chest | Npc | Shrine | Clue | null = null;
    let bestDistance = INTERACT_RANGE;
    const candidates = [
      ...this.chests.filter((c) => !c.isOpen),
      ...this.npcs.filter((npc) => this.canReach(npc)),
      // Nobody stops to look at the scenery with a boss in the room.
      ...(this.boss?.isActive ? [] : this.clues.filter((clue) => !clue.isGone)),
      ...this.dungeon.interactables(),
    ];
    for (const candidate of candidates) {
      // Some of them are behind a solid counter. Talk from the visitor's edge.
      const counter = candidate instanceof Npc ? candidate.def.counter : undefined;
      if (
        counter &&
        Math.abs(feet.x - candidate.x) <= 48 &&
        feet.y >= candidate.y + counter.near &&
        feet.y <= candidate.y + counter.far
      )
        return candidate;
      // Measure from the nearest part of the tall plinth, including its ends.
      const centre = candidate.body.center;
      const d =
        candidate instanceof Chest
          ? distance(feet, {
              x: centre.x,
              y: Phaser.Math.Clamp(feet.y, candidate.body.top + 7, candidate.body.bottom - 7),
            })
          : distance(feet, centre);
      if (d < bestDistance) {
        best = candidate;
        bestDistance = d;
      }
    }
    return best;
  }

  /** False while the NPC is shut away behind a boss that is still alive. */
  private canReach(npc: Npc): boolean {
    const boss = npc.def.unreachableUntilBoss;
    return !boss || this.state.flags.has(bossFlag(boss));
  }

  /**
   * A small gold arrow round the player, along the way to the nearest thing a quest wants found.
   * It follows the road rather than pointing over the water.
   */
  private updateGuide(time: number): void {
    const wanted = this.state.quests.activeQuests().flatMap((id) => {
      const objective = this.state.quests.currentObjective(id);
      return objective?.type === 'find' ? objective.clues : [];
    });
    const from = this.player.body.center;
    const nearest = this.clues
      .filter((clue) => wanted.includes(clue.clueId) && !clue.wasRead)
      .sort((a, b) => distance(from, a) - distance(from, b))[0];
    const way = nearest && this.player.isAlive ? this.guide.route(from, nearest) : null;
    const show = way !== null && way !== undefined && way.distance > 20;
    this.pointer.setVisible(show);
    if (!show) return;
    // Eased, because the best line jumps as corners come into view.
    const angle = Phaser.Math.Angle.RotateTo(
      this.pointer.rotation,
      Math.atan2(way.towards.y - from.y, way.towards.x - from.x),
      0.14,
    );
    const reach = 25 + Math.sin(time / 220) * 2;
    this.pointer
      .setPosition(
        this.player.x + Math.cos(angle) * reach,
        this.player.y + 6 + Math.sin(angle) * reach,
      )
      .setRotation(angle);
  }

  /** The hero says what they see. The first time, it goes in the bag and the quest hears of it. */
  private read(clue: Clue): void {
    // An early visit can inspect the cave, but cannot pre-complete the encounter.
    if (clue.clueId === 'steps-door' && this.state.quests.status('the-red-road') === 'active') {
      this.openOverlay('Dialogue', {
        speaker: 'You',
        portrait: this.player.classDef.texture,
        lines: ['Flooded stairs. The boot prints stop here. I should check the rest of the road.'],
        onClose: () => {},
      } satisfies DialogueSceneData);
      return;
    }
    const { lines, item } = CLUES[clue.clueId];
    this.openOverlay('Dialogue', {
      speaker: 'You',
      portrait: this.player.classDef.texture,
      lines,
      onClose: () => {
        const flag = clueFlag(clue.clueId);
        if (this.state.flags.has(flag)) return;
        this.state.flags.add(flag);
        clue.read();
        if (item) this.receiveItem(item);
        this.syncCollections();
        this.saveGame();
      },
    } satisfies DialogueSceneData);
  }

  /** A rootling has finished its hole, and the nearest sleeper feels it. */
  private handleCall(caller: Enemy): void {
    const sleeper = this.sleeperFor(caller);
    this.burst(caller.x, caller.y + 8, [0x60ffdb, 0x4d3238, 0x231d22], 16);
    if (!sleeper) return;
    playSfx(this, SoundKey.BossRoar, 0.35);
    shockwave(this, caller.x, caller.y, 0x60ffdb, 45, 700);
    this.cameras.main.shake(220, 0.004);
    sleeper.rouse(this.time.now);
  }

  private openChest(chest: Chest): void {
    const contents = chest.open();
    if (!contents) return;
    this.state.openedChests.add(chest.chestId);
    playSfx(this, SoundKey.ChestOpen, 0.5);
    this.burst(chest.x, chest.y - 4, LEVEL_UP_TINTS, 10);
    // Save the reward with the opened flag, even if the player leaves mid-animation.
    this.chests = this.chests.filter((other) => other !== chest);
    if (contents.gold > 0) {
      this.player.inventory.addGold(contents.gold);
      this.toast(`+${contents.gold} gold`, '#ffd75e');
    }
    if (contents.itemId) this.receiveItem(contents.itemId);
    this.saveGame();
  }

  private talkTo(npc: Npc): void {
    npc.hold();
    npc.lookAt(this.player);
    // Keep both characters in place. Restore opacity before gameplay or a cutaway resumes.
    const player = this.player;
    if (obscuresSpeaker(player.x - npc.x, player.y - npc.y)) {
      const alpha = player.alpha;
      player.setAlpha(0.25);
      this.events.once(Phaser.Scenes.Events.RESUME, () => player.setAlpha(alpha));
    }
    const entry = pickDialogue(npc.def, this.state.quests, this.state.flags);
    const data: DialogueSceneData = {
      speaker: npc.def.name,
      portrait: npc.def.texture,
      lines: entry.lines,
      choice: entry.choice,
      onClose: (accepted) => this.finishDialogue(npc, entry, accepted),
    };
    const alarm = entry.actions?.some((a) => a.type === 'setFlag' && a.flag === GLADE_CALLED);
    const interruption = entry.lines.findIndex(
      (line) => typeof line !== 'string' && line.npc === 'woodsman',
    );
    if (alarm && interruption > 0) {
      this.openOverlay('Dialogue', {
        ...data,
        lines: entry.lines.slice(0, interruption),
        onClose: () => this.bramAlarm({ ...data, lines: entry.lines.slice(interruption) }),
      });
    } else this.openOverlay('Dialogue', data);
  }

  private rescue() {
    return new RedwashRescue(this, this.player, (data) => this.openOverlay('Dialogue', data));
  }

  private confrontGrey(door: Clue) {
    this.cinematic(true);
    this.shadows.clear();
    this.warningLanes?.clear();
    this.pointer.setVisible(false);
    door.read();
    // The duel replaces normal combat until the map changes. Preserve the
    // three finds as the retry point until the cottage is ready to load.
    for (const enemy of this.enemies) {
      if (enemy instanceof Rootling) enemy.hideGlow();
      if (enemy.visible) this.tweens.add({ targets: enemy, alpha: 0, duration: 320 });
    }
    this.rescue().confront(door, () => {
      this.state.flags.add(RESCUE);
      this.state.flags.add(clueFlag('steps-door'));
      this.state.map = 'home';
      this.state.spawn = 'bedside';
      this.syncCollections();
      this.saveGame();
      this.scene.restart({ map: 'home', spawn: 'bedside' });
    });
  }

  private cinematic(active: boolean): void {
    this.transitioning = active;
    this.scene.setVisible(!active, 'Hud');
    this.controls.reset();
    if (active) {
      this.player.setVelocity(0);
      this.interactPrompt.setVisible(false);
      this.physics.world.pause();
      for (const projectile of this.projectiles.getChildren()) (projectile as Projectile).retire();
    } else {
      this.physics.world.resume();
      this.cameras.main.startFollow(this.player, true, CAMERA_LERP, CAMERA_LERP);
    }
  }

  private bramAlarm(report: DialogueSceneData): void {
    this.cinematic(true);
    this.cameras.main.shake(550, 0.004);
    playSfx(this, SoundKey.Explosion, 0.27);
    this.time.delayedCall(750, () =>
      this.scene.launch('BramRun', {
        done: () => {
          const runner = this.add
            .sprite(240, 214, TextureKey.NpcBram)
            .setDepth(250)
            .play(characterAnim.walk(TextureKey.NpcBram, 'up'));
          runner.anims.timeScale = 1.6;
          this.tweens.add({
            targets: runner,
            x: 184,
            y: 150,
            duration: 720,
            ease: 'Sine.easeOut',
            onComplete: () => {
              runner.destroy();
              const bram = new Npc(this, 184, 150, NPCS.woodsman, 'right');
              this.npcs.push(bram);
              this.physics.add.collider(this.player, bram);
              this.physics.add.collider(this.projectiles, bram, (a, b) => {
                const shot = a instanceof Projectile ? a : b;
                if (shot instanceof Projectile) this.endProjectile(shot);
              });
              this.cinematic(false);
              this.openOverlay('Dialogue', report);
            },
          });
        },
      }),
    );
  }

  /** Runs after the dialogue box closes (the dialogue scene resumes this one first). */
  private finishDialogue(npc: Npc, entry: DialogueEntry, accepted: boolean): void {
    npc.resetFacing();
    let shop: ShopId | null = null;
    for (const action of (accepted ? entry.actions : entry.choice?.declineActions) ?? []) {
      if (action.type === 'chooseClass') {
        this.chooseClass();
        return;
      }
      if (action.type === 'startQuest' && this.state.quests.start(action.quest))
        playSfx(this, SoundKey.UiConfirm, 0.4);
      if (action.type === 'openShop') shop = action.shop;
      if (action.type === 'setFlag') this.state.flags.add(action.flag);
    }
    const report =
      npc.def.id === 'guildmaster' &&
      this.state.quests.isWaitingOn('the-ashen-glade', 'guildmaster');
    this.handOver(npc);
    this.notifyQuests({ type: 'talk', npcId: npc.def.id });
    // Wait until the Glade contract releases its slot.
    if (report) this.state.quests.start('the-red-road');
    this.syncCollections();
    this.refreshQuestMarkers();
    this.broadcastQuestTracker();
    this.saveGame();
    if (shop) this.openOverlay('Shop', { shop });
  }

  /** Off to the class cards. They start this scene again at Rowan's desk either way. */
  private chooseClass(): void {
    this.transitioning = true;
    this.saveGame();
    this.cameras.main.fadeOut(TRANSITION_FADE_MS, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.stop('Hud');
      this.scene.start('ClassSelect');
    });
  }

  /** Takes whatever the finished objective said it would hand to this NPC. */
  private handOver(npc: Npc): void {
    const { quests } = this.state;
    for (const id of quests.activeQuests()) {
      const objective = quests.currentObjective(id);
      if (objective?.type !== 'talk' || objective.npcId !== npc.def.id || !objective.hands)
        continue;
      const { itemId, count } = objective.hands;
      // Saves from when the trial counted kills may be short. The kills were still made.
      for (let i = 0; i < count; i++) this.player.inventory.remove(itemId);
    }
  }

  /** Tells the quests what is in the bag, for objectives that ask for items. */
  private syncCollections(): void {
    const read = new Set(
      (Object.keys(CLUES) as ClueId[]).filter((id) => this.state.flags.has(clueFlag(id))),
    );
    this.notifyQuests({ type: 'find', read });
    for (const { itemId } of this.state.quests.collecting())
      this.notifyQuests({ type: 'collect', itemId, have: this.player.inventory.count(itemId) });
  }

  private refreshQuestMarkers(): void {
    for (const npc of this.npcs) {
      const entry = pickDialogue(npc.def, this.state.quests, this.state.flags);
      let marker: QuestMarker = null;
      if (entry.when?.status === 'waiting-on-me') marker = '?';
      else if (entry.actions?.some((a) => a.type === 'startQuest' || a.type === 'chooseClass'))
        marker = '!';
      npc.setMarker(marker);
    }
  }

  // --- Quests ---------------------------------------------------------------------------------

  private notifyQuests(event: QuestEvent): void {
    // A wolf killed on the east road cannot leave a body in the glade.
    if (
      event.type === 'kill' &&
      event.enemyId === 'wolf' &&
      this.mapId !== 'ashen-glade' &&
      this.state.quests.status('the-ashen-glade') === 'active'
    )
      return;
    const updates = this.state.quests.notify(event);
    if (updates.length === 0) return;

    for (const { questId, kind } of updates) {
      // The quest box shows the new objective or count by itself.
      if (kind === 'step') playSfx(this, SoundKey.UiConfirm, 0.35);
      else if (kind === 'complete') this.completeQuest(questId);
    }
    this.refreshQuestMarkers();
    this.broadcastQuestTracker();
    this.saveGame();
    // What the next objective asks for may already be in the bag, or already read.
    if (updates.some(({ kind }) => kind === 'step')) this.syncCollections();
  }

  private completeQuest(questId: keyof typeof QUESTS): void {
    const { name, rewards } = QUESTS[questId];
    this.toast(`Quest complete: ${name}`, '#ffd75e');
    playSfx(this, SoundKey.LevelUp, 0.45);
    this.player.inventory.addGold(rewards.gold);
    for (const id of rewards.extras ?? []) {
      this.player.inventory.add(id);
      this.toast(`Received ${getItem(id).name}`, '#9fe8ff');
    }
    const itemId = rewards.item?.[this.player.classDef.id];
    if (itemId) {
      this.player.inventory.add(itemId);
      this.toast(`Received ${getItem(itemId).name}`, '#9fe8ff');
    }
    this.toast(`+${rewards.gold} gold  +${rewards.xp} XP`);
    this.player.gainXp(rewards.xp);
    if (rewards.unlocksAbility && !this.state.flags.has(ABILITY_FLAG)) {
      this.state.flags.add(ABILITY_FLAG);
      this.toast(
        `Learned ${this.player.classDef.ability.name}. Press ${keyFor('ability1')}`,
        '#9fe8ff',
      );
    }
  }

  private broadcastQuestTracker(): void {
    // Show the most recently started quest that is still active.
    const questId = this.state.quests.activeQuests().at(-1);
    const objective = questId ? this.state.quests.currentObjective(questId) : null;
    let tracker: QuestTracker | null = null;
    if (questId && objective) {
      const progress = this.state.quests.progress(questId);
      const count =
        'count' in objective && objective.count > 1 && progress
          ? `  ${progress.count}/${objective.count}`
          : '';
      tracker = { name: QUESTS[questId].name, objective: `${objective.text}${count}` };
    }
    this.game.events.emit(GameEvent.QuestTracker, tracker);
  }

  // --- Loot -----------------------------------------------------------------------------------

  private dropLoot(x: number, y: number, gold: number, items: ItemId[], potions = 0): void {
    for (let i = 0; i < potions; i++) this.spawnPickup(x, y, { kind: 'potion' });
    if (gold > 0) {
      const coins = Math.min(MAX_COINS_PER_DROP, gold);
      for (let i = 0; i < coins; i++) {
        // Spread the total over the coins; the first ones take the remainder.
        const amount = Math.floor(gold / coins) + (i < gold % coins ? 1 : 0);
        this.spawnPickup(x, y, { kind: 'gold', amount });
      }
    }
    for (const id of items) this.spawnPickup(x, y, { kind: 'item', id });
  }

  private createGroundShadows(): void {
    this.shadows = this.add.graphics().setDepth(SHADOW_DEPTH);
  }

  /** A pool of shadow under everything that stands, anchored to the collision footprint. */
  private renderShadows(): void {
    const g = this.shadows.clear();
    const { shade, contact } = regions[this.variant];
    const draw = (obj: {
      visible: boolean;
      alpha: number;
      body: Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody | null;
    }) => {
      if (!obj.visible || !obj.body || !obj.body.enable || obj.alpha <= 0) return;
      const { x, y, width } = footing(obj.body.center.x, obj.body.bottom, obj.body.width);
      shadow(g, x, y, width, shade, contact * 0.75 * obj.alpha);
    };
    if (this.player.isAlive) draw(this.player);
    for (const npc of this.npcs) draw(npc);
    for (const chest of this.chests) draw(chest);
    for (const prop of this.dungeon.interactables()) draw(prop);
    for (const enemy of this.enemies) if (enemy.active) draw(enemy);
    if (this.boss?.active) draw(this.boss);
  }

  private spawnPickup(x: number, y: number, contents: PickupContents): Pickup {
    const pickup = new Pickup(this, x, y, contents);
    // Add to the group before popping: adding to a physics group resets velocity.
    this.pickups.add(pickup);
    pickup.popOut();
    return pickup;
  }

  private receiveItem(id: ItemId): void {
    this.player.inventory.add(id);
    playSfx(this, SoundKey.ItemPickup, 0.4);
    const item = getItem(id);
    this.toast(`Found ${item.name}`, '#9fe8ff');
    this.syncCollections();
  }

  private collect(pickup: Pickup): void {
    if (!pickup.canBeCollected || !this.player.isAlive) return;
    const { contents } = pickup;
    switch (contents.kind) {
      case 'gold':
        this.player.inventory.addGold(contents.amount);
        playSfx(this, SoundKey.Coin, 0.25);
        break;
      case 'satchel':
        this.player.inventory.addGold(contents.amount);
        this.satchel = null;
        this.state.satchel = null;
        playSfx(this, SoundKey.ItemPickup, 0.4);
        this.toast(`Recovered ${contents.amount} gold`, '#ffd75e');
        this.saveGame();
        break;
      case 'potion':
        // Leave it on the ground if the player can't carry another. Stop the magnet for a
        // moment so a full-pouch potion doesn't orbit the player instead of resting.
        if (this.player.inventory.addPotions(1) === 0) {
          pickup.decline();
          return;
        }
        playSfx(this, SoundKey.ItemPickup, 0.4);
        this.toast('Found Health Potion', '#ff9a9a');
        break;
      case 'item': {
        this.receiveItem(contents.id);
        this.saveGame();
        break;
      }
    }
    pickup.destroy();
  }

  // --- Projectiles ----------------------------------------------------------------------------

  private fireProjectile(launch: ProjectileLaunch): void {
    const projectile = this.projectiles.get(launch.x, launch.y) as Projectile | null;
    if (!projectile) return; // Pool exhausted; dropping one shot is better than a crash.
    projectile.launch(launch);
    playSfx(this, launch.def.sound, 0.3);
  }

  private updateProjectiles(): void {
    for (const child of this.projectiles.getChildren()) {
      const projectile = child as Projectile;
      if (!projectile.active) continue;
      // Ground colliders only cover feet. Shots can also catch a visible torso.
      // Death can remove an enemy from the live list mid-flight.
      for (const enemy of [...this.enemies]) {
        if (!enemy.active || !enemy.body.enable) continue;
        if (
          !hitsSprite(
            projectile.body.center,
            projectile.def.radius,
            enemy.body,
            enemy.def.torsoHeight,
            enemy.def.torsoOverhang,
          )
        )
          continue;
        this.handleProjectileHit(projectile, enemy);
        if (!projectile.active) break;
      }
      if (!projectile.active) continue;
      if (projectile.hasReachedRange) {
        this.endProjectile(projectile);
        continue;
      }
      projectile.trailWake();
    }
  }

  private handleProjectileHit(projectile: Projectile, enemy: Enemy): void {
    if (!projectile.active || enemy.isDead || !projectile.registerHit(enemy)) return;

    const { def } = projectile;
    if (def.explosion) {
      this.endProjectile(projectile);
      return;
    }

    // Knock the enemy along the projectile's flight direction.
    const source = {
      x: enemy.x - projectile.direction.x * 10,
      y: enemy.y - projectile.direction.y * 10,
    };
    const damage = calculateDamage({
      power: def.power + projectile.bonusPower,
      multiplier: projectile.multiplier,
    });
    if (enemy.takeHit(this.time.now, damage, source, def.knockback)) {
      showDamageNumber(this, enemy.x, enemy.y, damage, projectile.crit ? 'crit' : 'normal');
      impact(
        this,
        projectile.x,
        projectile.y,
        projectile.direction,
        def.hit,
        def.glow ?? 0xffdd89,
        projectile.crit || !!def.pierce,
      );
      playSfx(this, SoundKey.Hit, 0.3);
      this.freeze(def.hitstopMs);
    }

    if (!def.pierce) projectile.retire();
  }

  /** Projectile hit a wall, reached max range, or (if explosive) hit an enemy. */
  private endProjectile(projectile: Projectile): void {
    if (!projectile.active) return;
    const { def } = projectile;
    if (def.explosion) this.explode(projectile.x, projectile.y, projectile);
    else
      impact(
        this,
        projectile.x,
        projectile.y,
        { x: -projectile.direction.x, y: -projectile.direction.y },
        def.hit,
        def.glow ?? 0xe8bd87,
      );
    projectile.retire();
  }

  private explode(x: number, y: number, projectile: Projectile): void {
    const { explosion, hit } = projectile.def;
    if (!explosion) return;

    playEffect(this, hit, x, y, LIGHT_DEPTH);
    this.burst(x, y, EXPLOSION_TINTS, 14);
    this.cameras.main.shake(140, 0.006);
    playSfx(this, SoundKey.Explosion, 0.45);

    const damage = calculateDamage({
      power: explosion.power + projectile.bonusPower,
      multiplier: projectile.multiplier,
    });
    let hitAny = false;
    for (const enemy of [...this.enemies]) {
      if (enemy.isDead || !enemy.body.enable) continue;
      if (distance({ x, y }, enemy.body.center) > explosion.radius + enemy.body.halfWidth) continue;
      if (enemy.takeHit(this.time.now, damage, { x, y }, explosion.knockback)) {
        showDamageNumber(this, enemy.x, enemy.y, damage, projectile.crit ? 'crit' : 'normal');
        spray(this, enemy.x, enemy.y, {
          tints: EXPLOSION_TINTS,
          count: 8,
          along: { x: enemy.x - x, y: enemy.y - y },
        });
        hitAny = true;
      }
    }
    if (hitAny) this.freeze(projectile.def.hitstopMs);
  }

  // --- Damage to the player -------------------------------------------------------------------

  private handleContact(enemy: Enemy): void {
    if (!enemy.canDealContactDamage) return;
    const damage = calculateDamage({
      power: enemy.def.contactDamage,
      defense: this.player.stats.defense,
    });
    this.player.takeHit(this.time.now, damage, enemy.body.center);
  }

  private handlePlayerHurt(damage: number): void {
    showDamageNumber(this, this.player.x, this.player.y, damage, 'player');
    playSfx(this, SoundKey.PlayerHurt, 0.5);
    this.freeze(HITSTOP_PLAYER_MS);
    const heavy = damage >= this.player.health.max * 0.2;
    this.cameras.main.shake(heavy ? 145 : 85, heavy ? 0.008 : 0.003);
    if (!heavy) return;
    // A tint over the fight, never a solid red screen in the middle of dodging.
    this.cameras.main.flashEffect.alpha = 0.3;
    this.cameras.main.flash(140, 190, 30, 30);
  }

  private handlePlayerDeath(): void {
    this.game.events.emit(GameEvent.PlayerDied);
    this.dropSatchel();
    this.time.delayedCall(800, () => {
      this.cameras.main.fadeOut(DEATH_FADE_MS, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.respawnPlayer();
      });
    });
  }

  /**
   * Part of the carried gold is left behind in a satchel where the player fell. Walking back
   * to it recovers the gold; dying again before then replaces it, losing the older satchel.
   * The satchel is saved, so it is still there after reloading or leaving the area.
   */
  private dropSatchel(): void {
    const lost = this.player.inventory.dropGoldOnDeath();
    if (lost <= 0) return;
    this.satchel?.destroy();
    const { x, y } = this.player;
    this.satchel = this.spawnPickup(x, y, { kind: 'satchel', amount: lost });
    this.state.satchel = { map: this.mapId, x, y, amount: lost };
    this.time.delayedCall(DEATH_FADE_MS + 900, () => {
      this.toast(`You dropped ${lost} gold where you fell`, '#ffd75e');
    });
  }

  private respawnPlayer(): void {
    const now = this.time.now;
    // Respawn at the entrance used to enter this map: the checkpoint.
    this.player.respawn(now, this.respawnPoint.x, this.respawnPoint.y);
    // Reset the area so the player doesn't respawn into the fight that beat them.
    // Summoned adds disappear; everything else (including an undefeated boss) resets.
    for (const enemy of this.summoned) this.removeEnemy(enemy);
    this.summoned.clear();
    for (const enemy of this.enemies) enemy.respawn(now);
    this.occupiedZones.clear();
    this.glade.playerRespawned();
    this.hollow.playerRespawned();
    for (const child of this.projectiles.getChildren()) (child as Projectile).retire();
    this.cameras.main.fadeIn(DEATH_FADE_MS, 0, 0, 0);
    this.game.events.emit(GameEvent.PlayerRespawned);
    this.saveGame();
  }

  // --- Enemy death, rewards and respawn -------------------------------------------------------

  private handleEnemyDeath(enemy: Enemy): void {
    this.burst(enemy.x, enemy.y, ENEMY_DEATH_TINTS, 14);
    playSfx(this, SoundKey.EnemyDie, 0.4);

    const loot = rollLoot(enemy.def.loot);
    // A quest that wants something off this creature always finds it.
    for (const { itemId, from } of this.state.quests.collecting())
      if (from === enemy.def.id && !loot.items.includes(itemId)) loot.items.push(itemId);
    this.dropLoot(enemy.x, enemy.y, loot.gold, loot.items, loot.potions);
    this.player.gainXp(enemy.def.xp);
    this.glade.enemyDefeated(enemy);
    this.hollow.enemyDefeated(enemy);
    if (enemy.def.boss) {
      this.defeatBoss(enemy);
    } else if (this.summoned.has(enemy)) {
      this.summoned.delete(enemy);
      this.removeEnemy(enemy);
    }
    // Anything else stays down where it fell. It comes back when the area is loaded again,
    // on re-entry or after a defeat; a timer refilled the map while the player stood in it.
    // After the boss bookkeeping, so the quest sees the boss flag already set.
    if (isEnemyId(enemy.def.id)) this.notifyQuests({ type: 'kill', enemyId: enemy.def.id });
  }

  private defeatBoss(enemy: Enemy): void {
    if (isEnemyId(enemy.def.id)) this.state.flags.add(bossFlag(enemy.def.id));
    if (isBoss(enemy)) enemy.clearTelegraphs();
    this.boss = null;
    this.removeEnemy(enemy);
    // The boss's adds flee when it falls.
    for (const add of this.summoned) {
      this.burst(add.x, add.y, ENEMY_DEATH_TINTS, 8);
      this.removeEnemy(add);
    }
    this.summoned.clear();
    shockwave(this, enemy.x, enemy.y, 0xc15cff, 70, 900);
    this.burst(enemy.x, enemy.y, [0xc15cff, 0x3d5a3a, 0xffd75e], 40);
    this.cameras.main.shake(500, 0.012);
    playSfx(this, SoundKey.BarrierOpen, 0.5);
    this.toast(`${enemy.def.name} defeated`, '#ffd75e');
    this.saveGame();
  }

  /** Takes an enemy out of the fight for good (dead boss, summoned add). */
  private removeEnemy(enemy: Enemy): void {
    const index = this.enemies.indexOf(enemy);
    // Splice rather than reassign: colliders hold a reference to this array.
    if (index !== -1) this.enemies.splice(index, 1);
    enemy.destroy();
  }

  private handleLevelUp(level: number): void {
    playSfx(this, SoundKey.LevelUp, 0.5);
    shockwave(this, this.player.x, this.player.body.bottom, 0xffd75e, 28, 500);
    this.burst(this.player.x, this.player.y, LEVEL_UP_TINTS, 24);
    this.game.events.emit(GameEvent.LevelUp, level);
    this.saveGame();
  }

  // --- Effects --------------------------------------------------------------------------------

  private toast(text: string, colour?: string): void {
    this.game.events.emit(GameEvent.Toast, text, colour);
  }

  private burst(x: number, y: number, tints: number[], count: number): void {
    spray(this, x, y, { tints, count });
  }

  /** Hitstop: pause physics and animations for a few frames. */
  private freeze(durationMs: number): void {
    if (durationMs <= 0) return;
    this.frozenUntil = Math.max(this.frozenUntil, this.time.now + durationMs);
    this.physics.world.pause();
    this.anims.pauseAll();
  }

  private unfreeze(): void {
    this.physics.world.resume();
    this.anims.resumeAll();
  }
}

/** Reads a custom property set on a Tiled object. */
function property(obj: Phaser.Types.Tilemaps.TiledObject, name: string): unknown {
  const props = (obj.properties ?? []) as { name: string; value: unknown }[];
  return props.find((p) => p.name === name)?.value;
}

/** The map's displayName property from Tiled, falling back to its id. */
function mapDisplayName(map: Phaser.Tilemaps.Tilemap, id: MapId): string {
  const name = mapProperty(map, 'displayName');
  return typeof name === 'string' ? name : id;
}

/** Reads a custom property set on the Tiled map itself. */
function mapProperty(map: Phaser.Tilemaps.Tilemap, name: string): unknown {
  const props = (map.properties ?? []) as { name: string; value: unknown }[];
  return props.find((p) => p.name === name)?.value;
}
