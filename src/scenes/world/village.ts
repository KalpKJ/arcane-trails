import { regions } from '../../data/visuals';
import { castShadow } from './scenery';
import Phaser from 'phaser';
import { TextureKey } from '../../assets';
import type { Npc } from '../../entities/Npc';
import type { Player } from '../../entities/Player';
import type { MapVariant } from '../../data/maps';
import { GAME_WIDTH, GAME_HEIGHT, OVERLAY_ORIGIN } from '../../config';

type Layer = Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer;

export function landmarks(
  scene: Phaser.Scene,
  map: Phaser.Tilemaps.Tilemap,
  layer: Layer,
  id: MapVariant = 'willowbrook',
): void {
  const shadows = scene.add.graphics();
  for (const obj of map.filterObjects('Objects', (o) => o.type === 'landmark') ?? []) {
    const { x = 0, y = 0, width = 0, height = 0, name } = obj;
    for (const tile of layer.getTilesWithin(
      x / map.tileWidth,
      y / map.tileHeight,
      width / map.tileWidth,
      height / map.tileHeight,
    ))
      tile.visible = false;
    const cx = x + width / 2,
      base = y + height;
    if (name !== 'herbs') castShadow(shadows, id, cx, base, width, true);
    scene.add
      .image(cx, base, name)
      .setOrigin(0.5, 1)
      .setDepth(base - 1);
    if (name === 'spring') {
      for (let i = 0; i < 12; i++) {
        const side = i % 2 ? -1 : 1;
        const drop = scene.add
          .rectangle(cx + side * (19 + (i % 5)), base - 39, 1, 3, 0xe1ffff)
          .setDepth(base);
        scene.tweens.add({
          targets: drop,
          y: base - 22,
          alpha: 0.15,
          duration: 430 + i * 17,
          delay: 80 * i,
          ease: 'Quad.easeIn',
          repeat: -1,
        });
      }
    }
  }
}

// Follow the actual children as they wander, stopping just short of their feet.
function playFetch(scene: Phaser.Scene, npcs: Npc[]) {
  const tam = npcs.find((n) => n.def.id === 'child-boy'),
    bree = npcs.find((n) => n.def.id === 'child-girl');
  if (!tam || !bree) return;
  const kids = [tam, bree];
  const dog = scene.add.image((tam.x + bree.x) / 2, tam.y + 16, 'pip').setOrigin(0.5, 1);
  const shadow = scene.add
    .ellipse(dog.x, dog.y, 18, 5, regions.willowbrook.shade, regions.willowbrook.contact)
    .setDepth(5);
  let wait = 0,
    index = 0;
  return (time: number, delta: number) => {
    const kid = kids[index],
      dx = kid.x - dog.x,
      dy = kid.y + 16 - shadow.y;
    const distance = Math.hypot(dx, dy);
    const running = time >= wait && distance > 17;
    if (running) {
      const step = Math.min(distance - 16, delta * 0.08) / distance;
      dog.x += dx * step;
      shadow.y += dy * step;
      dog.setFlipX(dx < 0);
    } else if (time >= wait) {
      index = 1 - index;
      wait = time + 650;
    }
    const hop = running ? Math.abs(Math.sin(time / 86)) : 0;
    dog
      .setTexture(hop > 0.55 ? 'pip-run' : 'pip')
      .setY(shadow.y - Math.round(hop * 4))
      .setDepth(shadow.y + 1);
    shadow.x = dog.x;
  };
}

export function atmosphere(scene: Phaser.Scene, id: MapVariant, player: Player, npcs: Npc[]) {
  if (id === 'old-well') {
    const glow = scene.add
      .image(240, 78, TextureKey.LightGlow)
      .setTint(regions[id].accent)
      .setAlpha(0.14)
      .setScale(0.52);
    scene.tweens.add({ targets: glow, alpha: 0.035, duration: 1550, yoyo: true, repeat: -1 });
  }
  const aftermath = id === 'glade-aftermath';
  const clearing = id === 'ashen-glade';
  if (!aftermath && !clearing && id !== 'willowbrook' && id !== 'whispering-woods') return;
  const village = id === 'willowbrook';
  const play = village ? playFetch(scene, npcs) : undefined;
  const wash = scene.add
    .rectangle(
      OVERLAY_ORIGIN.x,
      OVERLAY_ORIGIN.y,
      GAME_WIDTH,
      GAME_HEIGHT,
      aftermath ? regions[id].shade : 0x121d42,
    )
    .setOrigin(0)
    .setDepth(3000)
    .setScrollFactor(0);
  const light = scene.add
    .image(OVERLAY_ORIGIN.x + 95, OVERLAY_ORIGIN.y + 28, TextureKey.LightGlow)
    .setTint(regions[id].accent)
    .setScale(4, 3)
    .setScrollFactor(0)
    .setDepth(3001)
    .setBlendMode(Phaser.BlendModes.ADD);
  const mist = [0, 1, 2, 3].map(() =>
    scene.add
      .image(0, 0, TextureKey.LightGlow)
      .setScrollFactor(0)
      .setTint(aftermath ? regions[id].edge : 0x75bbc5)
      .setDepth(3001)
      .setScale(aftermath ? 3 : 2.4, aftermath ? 0.65 : 0.38)
      .setAlpha(0),
  );
  const random = new Phaser.Math.RandomDataGenerator([aftermath ? 'ashen-glade' : id]);
  const bounds = scene.physics.world.bounds;
  for (let i = 0; i < Math.ceil((bounds.width * bounds.height) / 12000); i++) {
    const x = random.between(0, bounds.width),
      y = random.between(0, bounds.height);
    const motePalette = village && x >= 650 ? regions['whispering-woods'] : regions[id];
    const mote = scene.add.rectangle(x, y, 2, 2, motePalette.accent).setAlpha(0).setDepth(3002);
    scene.tweens.add({
      targets: mote,
      y: aftermath ? y + 39 : y - 21,
      x: aftermath ? x + 24 : x + 10,
      alpha: 0.83,
      duration: random.between(1800, 3600),
      delay: random.between(0, 2400),
      repeat: -1,
      yoyo: !aftermath,
    });
  }
  // The road cools east of the plaza. Keep the well and the cottages in daylight.
  return (time: number, delta: number) => {
    const dusk = clearing
      ? 0
      : village
        ? Phaser.Math.Clamp((player.x - 570) / 300, 0, 1) *
          Phaser.Math.Clamp(1 - Math.abs(player.y - 352) / 156, 0, 1)
        : 1;
    wash.setAlpha(aftermath ? 0.16 : 0.32 * dusk);
    mist.forEach((bank, i) => {
      bank
        .setPosition(
          OVERLAY_ORIGIN.x + 48 + i * 126 + Math.sin(time / 4800 + i) * 60,
          OVERLAY_ORIGIN.y + 65 + (i % 3) * 75,
        )
        .setAlpha(((aftermath ? 0.21 : 0.13) + Math.sin(time / 3000 + i) * 0.04) * dusk);
    });
    light.setAlpha((0.14 + 0.018 * Math.sin(time / 3200)) * (1 - dusk));
    play?.(time, delta);
  };
}
