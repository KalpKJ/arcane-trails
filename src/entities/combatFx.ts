import type Phaser from 'phaser';
import type { Vec2 } from '../utils/vector';
import type { ProjectileDef } from '../data/classes';
import { TextureKey } from '../assets';

const round = Math.round;
type Graphics = Phaser.GameObjects.Graphics;

/** A drawn bow tightens along the aim line. A spell pulls motes into a rotating seal. */
export function drawCast(
  g: Graphics,
  x: number,
  y: number,
  aim: Vec2,
  def: ProjectileDef,
  age: number,
  release: number,
) {
  const p = Math.min(1, age / release);
  const after = Math.max(0, age - release);
  const tint = def.trailTint ?? 0xffcc77;
  const reach = def.rotate ? 14 : 17;
  const cx = round(x + aim.x * reach),
    cy = round(y - 2 + aim.y * reach);
  const hot = def.pierce || def.explosion;
  if (after > 118) return;
  if (after > 0) {
    const fade = 1 - after / 118;
    for (const side of [-1, 1]) {
      const u = side * (4 + after * 0.052);
      g.lineStyle(2, tint, fade).lineBetween(
        cx - aim.y * u,
        cy + aim.x * u,
        cx + aim.x * 9 - aim.y * u * 0.5,
        cy + aim.y * 9 + aim.x * u * 0.5,
      );
    }
    g.fillStyle(0xfffbd9, fade)
      .fillRect(cx - 1, cy - 5, 2, 11)
      .fillRect(cx - 5, cy - 1, 11, 2);
    return;
  }
  if (def.rotate) {
    const draw = 4 + 9 * p;
    for (const side of [-1, 1]) {
      const u = side * 10;
      g.lineStyle(1, tint, 0.8).lineBetween(
        cx - aim.y * u,
        cy + aim.x * u,
        cx - aim.x * draw,
        cy - aim.y * draw,
      );
    }
    g.lineStyle(hot ? 2 : 1, 0xfff9d5).lineBetween(
      cx - aim.x * draw,
      cy - aim.y * draw,
      cx + aim.x * 4,
      cy + aim.y * 4,
    );
  } else {
    const r = (hot ? 15 : 11) - 6 * p;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + p * 1.55;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      const radius = r + 6 * (1 - p);
      g.fillStyle(tint, 0.38).fillRect(
        round(cx + dx * radius) - 2,
        round(cy + dy * radius) - 2,
        4,
        4,
      );
      g.fillStyle(0xfff2d3, 0.96).fillRect(
        round(cx + dx * radius) - 1,
        round(cy + dy * radius) - 1,
        2,
        2,
      );
      if (hot)
        g.lineStyle(1, tint, 0.8)
          .beginPath()
          .arc(cx, cy, r, a, a + 0.77)
          .strokePath();
    }
    g.fillStyle(tint, 0.4).fillCircle(cx, cy, 3 + p * 4);
  }
  const core = 1 + round(p * (hot ? 3 : 2));
  g.fillStyle(tint)
    .fillRect(cx - core, cy - core, core * 2, core * 2)
    .fillStyle(0xfffee2)
    .fillRect(cx - 1, cy - 1, 3, 3);
}

/** Short asymmetric spray, with the longest fragments continuing along the hit. */
export function impact(
  scene: Phaser.Scene,
  x: number,
  y: number,
  dir: Vec2,
  tint: number,
  strong = false,
) {
  const angle = (Math.atan2(dir.y, dir.x) * 180) / Math.PI;
  const emitter = scene.add.particles(x, y, TextureKey.Pixel, {
    angle: { min: angle - 40, max: angle + 40 },
    speed: { min: 46, max: strong ? 190 : 132 },
    lifespan: { min: 115, max: strong ? 290 : 215 },
    scaleX: { start: strong ? 1.7 : 1.3, end: 0 },
    scaleY: { start: 0.85, end: 0 },
    rotate: angle,
    gravityY: 105,
    tint: [tint, 0xffffde, tint],
    emitting: false,
  });
  emitter.setDepth(2100);
  emitter.explode(strong ? 13 : 7);
  scene.time.delayedCall(330, () => emitter.destroy());
}

export function skid(scene: Phaser.Scene, x: number, y: number, dir: Vec2) {
  const angle = (Math.atan2(-dir.y, -dir.x) * 180) / Math.PI;
  const dust = scene.add
    .particles(x, y, TextureKey.Pixel, {
      angle: { min: angle - 46, max: angle + 46 },
      speed: { min: 22, max: 58 },
      lifespan: 190,
      scale: { start: 1.3, end: 0 },
      alpha: { start: 0.8, end: 0 },
      tint: [0xc6a578, 0xffecbb],
      emitting: false,
    })
    .setDepth(7);
  dust.explode(5);
  scene.time.delayedCall(240, () => dust.destroy());
}
