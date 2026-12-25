import type Phaser from 'phaser';
import { TextureKey } from '../assets';
import type { ProjectileDef } from '../data/classes';
import type { Vec2 } from '../utils/vector';
import { playEffect } from './effects';
import { paint } from './pixelShapes';

/** Light sits over the evening tint and under the damage numbers. */
export const LIGHT_DEPTH = 900_000;
const WHITE = 0xfffbe8;
const FLASH_MS = 80;

/**
 * Motes drawn in to where the shot will leave from, then a flash as it goes. `at` is that point.
 * A plain arrow has no glow and needs neither: the bow is already drawn in the sprite.
 */
export function drawCast(
  g: Phaser.GameObjects.Graphics,
  at: Vec2,
  { glow, explosion }: ProjectileDef,
  age: number,
  release: number,
): void {
  if (glow === undefined || age > release + FLASH_MS) return;
  const x = Math.round(at.x);
  const y = Math.round(at.y);
  if (age > release) {
    const arm = Math.round(9 * (1 - (age - release) / FLASH_MS));
    g.fillStyle(glow).fillRect(x - arm, y, arm * 2 + 1, 1);
    g.fillRect(x, y - arm, 1, arm * 2 + 1);
    g.fillStyle(WHITE).fillRect(x - (arm >> 1), y, (arm >> 1) * 2 + 1, 1);
    g.fillRect(x, y - (arm >> 1), 1, (arm >> 1) * 2 + 1);
    return;
  }
  const p = age / release;
  const motes = explosion ? 9 : 6;
  for (let i = 0; i < motes; i++) {
    // Each mote sets off a little after the last, so they stream in instead of closing as a ring.
    const t = p * 1.6 - (i % 3) * 0.3;
    if (t < 0 || t > 1) continue;
    const angle = (i * Math.PI * 2) / motes + t * 1.8;
    const reach = (explosion ? 19 : 14) * (1 - t * t);
    const size = t > 0.6 ? 1 : 2;
    g.fillStyle(t > 0.6 ? WHITE : glow).fillRect(
      x + Math.round(Math.cos(angle) * reach),
      y + Math.round(Math.sin(angle) * reach),
      size,
      size,
    );
  }
  const r = 1 + p * (explosion ? 4.5 : 2.5);
  const edge = { colour: glow, alpha: 1 };
  const core = { colour: WHITE, alpha: 1 };
  paint(g, x, y, r, r, (dx, dy) => {
    const d = Math.hypot(dx, dy) / r;
    return d > 1 ? null : d > 0.7 ? edge : core;
  });
}

interface Spray {
  tints: number[];
  count: number;
  /** Sprays within 40 degrees of this. Left out, it flies every way. */
  along?: Vec2;
  speed?: [number, number];
  gravity?: number;
  /** The longest any of them lasts, in milliseconds. */
  life?: number;
}

/** Loose sparks: two pixels wide, then one, then gone. */
export function spray(
  scene: Phaser.Scene,
  x: number,
  y: number,
  { tints, count, along, speed = [30, 120], gravity = 0, life = 420 }: Spray,
): void {
  const angle = along && (Math.atan2(along.y, along.x) * 180) / Math.PI;
  const emitter = scene.add
    .particles(x, y, TextureKey.Pixel, {
      ...(angle !== undefined && { angle: { min: angle - 40, max: angle + 40 } }),
      speed: { min: speed[0], max: speed[1] },
      lifespan: { min: life * 0.43, max: life },
      scale: { onEmit: () => 1, onUpdate: (_p, _key, t) => (t < 0.55 ? 1 : 0.5) },
      gravityY: gravity,
      tint: tints,
      emitting: false,
    })
    .setDepth(LIGHT_DEPTH);
  emitter.explode(count);
  scene.time.delayedCall(life + 30, () => emitter.destroy());
}

/** Head to tail. */
const WISP = [0xf480da, 0xd052c4, 0x9136ad, 0x5a2378];
const WISP_EDGE = 0x2c1240;

/** The curse on the move: a streak that weaves along `path`, which gives its place from 0 to 1. */
export function wisp(
  scene: Phaser.Scene,
  path: (t: number) => Vec2,
  size: number,
  duration: number,
  arrived: (at: Vec2) => void = () => {},
): void {
  const g = scene.add.graphics().setDepth(LIGHT_DEPTH);
  const beads = size * 14;
  const tail = 0.2;
  const dot = (x: number, y: number, r: number, colour: number): void => {
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.round(Math.sqrt((r + 0.4) ** 2 - dy * dy));
      g.fillStyle(colour).fillRect(x - half, y + dy, half * 2 + 1, 1);
    }
  };
  scene.tweens.addCounter({
    from: 0,
    to: 1 + tail,
    duration,
    ease: 'Sine.easeIn',
    onUpdate: (tween) => {
      const head = tween.getValue() ?? 0;
      g.clear();
      // Edge, body, then the bright core, so no bead outlines the one in front of it.
      for (const layer of [1, 0, -1])
        for (let i = beads; i >= 0; i--) {
          const back = i / beads;
          const t = head - back * tail;
          const r = Math.round(size * (1 - back) ** 0.8) + (layer < 0 ? -2 : layer);
          if (t < 0 || t > 1 || r < 0 || (layer < 0 && back > 0.35)) continue;
          const { x, y } = path(t);
          const sway = back * size * 2.4 * Math.sin(t * 40);
          const colour = layer > 0 ? WISP_EDGE : layer < 0 ? WHITE : WISP[Math.floor(back * 3.9)]!;
          dot(Math.round(x + sway * 0.6), Math.round(y + sway), r, colour);
        }
    },
    onComplete: () => {
      g.destroy();
      arrived(path(1));
    },
  });
}

/** Where a shot lands. `along` is the way the sparks carry on. */
export function impact(
  scene: Phaser.Scene,
  x: number,
  y: number,
  along: Vec2,
  effect: string,
  tint: number,
  strong = false,
): void {
  playEffect(scene, effect, x, y, LIGHT_DEPTH);
  spray(scene, x, y, {
    tints: [tint, WHITE, tint],
    count: strong ? 12 : 6,
    along,
    speed: [46, strong ? 190 : 132],
    gravity: 105,
  });
}

/** Dust kicked up behind the boots as a dodge starts. */
export function skid(scene: Phaser.Scene, x: number, feet: number, along: Vec2): void {
  playEffect(scene, TextureKey.Dust, x - along.x * 6, feet - along.y * 4, feet - 1).setFlipX(
    along.x < 0,
  );
}

/** A flat ring that runs out across the ground and thins as it goes. */
export function shockwave(
  scene: Phaser.Scene,
  x: number,
  y: number,
  tint: number,
  radius: number,
  duration: number,
): void {
  const g = scene.add.graphics().setDepth(LIGHT_DEPTH);
  scene.tweens.addCounter({
    from: 0,
    to: 1,
    duration,
    ease: 'Cubic.Out',
    onUpdate: (tween) => {
      const t = tween.getValue() ?? 1;
      const rx = 4 + radius * t;
      const ry = rx * 0.6;
      const width = 4 * (1 - t);
      const ink = { colour: tint, alpha: 1 - t * t };
      g.clear();
      paint(g, x, y, rx, ry, (dx, dy) => {
        const d = Math.hypot(dx / rx, dy / ry) * rx;
        return d > rx || d < rx - 1 - width ? null : ink;
      });
    },
    onComplete: () => g.destroy(),
  });
}
