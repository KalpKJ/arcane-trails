import { TextureKey } from '../../assets';
import { GAME_WIDTH as W, GAME_HEIGHT as H } from '../../config';
import { ease, fill, Fire, glow, pivot, random, sparks, surface, type Brush } from './pixels';
import { AT, CAPTIONS } from './timeline';

type Picture = CanvasImageSource;

// Outlines in the dragon painting's own 384 x 288 pixels.
const FAR_WING = 'M96 30 L196 30 L182 88 L190 132 L172 146 L150 138 L96 70Z';
const NEAR_WING = 'M186 40 L384 0 L384 134 L284 138 L234 172 L198 174 L178 132Z';

/** The painted bed sits here in the bedroom; the two sleepers are cut to the same rectangle. */
const BED = { x: 16, y: 104 };
/** Where the man in the hood stands, in the dragon painting: on top of its skull. */
const SKULL_Y = 134;

function without(image: Picture, paths: string[]) {
  const layer = surface(384, 288);
  layer.drawImage(image, 0, 0);
  layer.globalCompositeOperation = 'destination-out';
  for (const path of paths) layer.fill(new Path2D(path));
  return layer.canvas;
}

function only(image: Picture, path: string) {
  const layer = surface(384, 288);
  layer.clip(new Path2D(path));
  layer.drawImage(image, 0, 0);
  return layer.canvas;
}

/** Draws one painting under a slow push-in towards (x, y). */
function push(c: Brush, x: number, y: number, scale: number, draw: () => void) {
  c.save();
  pivot(c, x, y, 0, scale);
  draw();
  c.restore();
}

export class Prologue {
  private art: (key: string) => Picture;
  private dragonBody;
  private farWing;
  private nearWing;
  private fire = new Fire();

  constructor(get: (key: string) => Picture) {
    this.art = get;
    const dragon = get(TextureKey.CutDragon);
    this.dragonBody = without(dragon, [FAR_WING, NEAR_WING]);
    this.farWing = only(dragon, FAR_WING);
    this.nearWing = only(dragon, NEAR_WING);
  }

  draw(c: Brush, t: number) {
    c.imageSmoothingEnabled = false;
    fill(c, '#000000');
    if (t < AT.city) return;
    if (t < AT.dragon) this.burning(c, t);
    else if (t < AT.face) this.flyover(c, t);
    else if (t < AT.summon) this.face(c, t);
    else if (t < AT.master) this.summon(c, t);
    else if (t < AT.behind) this.master(c, t);
    else if (t < AT.blast) this.behind(c, t);
    else if (t < AT.silence) this.blast(c, t);
    else if (t >= AT.bed && t < AT.sit) this.bedroom(c, t, TextureKey.CutAsleep);
    else if (t >= AT.sit && t < AT.spar) this.bedroom(c, t, TextureKey.CutYawning);
    else if (t >= AT.spar) this.memory(c, t);
    this.transitions(c, t);
    this.captionBand(c, t);
  }

  // Shots dip through black or flash, so no cut needs two paintings on screen.
  private transitions(c: Brush, t: number) {
    for (const cut of [AT.city, AT.face, AT.summon, AT.bed, AT.spar]) {
      fill(c, '#000000', 1 - ease(0, cut === AT.bed ? 1.6 : 0.5, Math.abs(t - cut)));
    }
    for (const cut of [AT.meditate, AT.magic])
      fill(c, '#fff1cf', 1 - ease(0, 0.45, Math.abs(t - cut)));
    fill(c, '#000000', ease(AT.end - 0.6, AT.end, t));
  }

  private captionBand(c: Brush, t: number) {
    const line = CAPTIONS.find((l) => l.voice !== 'card' && t >= l.at - 0.3 && t <= l.until + 0.3);
    if (!line) return;
    const g = c.createLinearGradient(0, H - 74, 0, H);
    g.addColorStop(0, '#05030800');
    g.addColorStop(0.5, '#050308c8');
    g.addColorStop(1, '#050308e6');
    c.save();
    c.globalAlpha = ease(line.at - 0.3, line.at, t) * (1 - ease(line.until, line.until + 0.3, t));
    c.fillStyle = g;
    c.fillRect(0, H - 74, W, 74);
    c.restore();
  }

  // ---- The city -------------------------------------------------------------

  private city(c: Brush, t: number) {
    c.drawImage(this.art(TextureKey.CutCity), 0, 0);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.32;
    for (const [x, y, w, h] of [
      [16, 80, 70, 64],
      [78, 118, 76, 66],
      [188, 92, 52, 50],
      [296, 120, 72, 66],
      [398, 138, 62, 54],
    ]) {
      this.fire.draw(c, t + x, x, y, w, h, 0.92, -0.3);
    }
    c.restore();
    glow(c, 110, 160, 130, '#ff6a18', 0.22 + 0.08 * Math.sin(t * 11));
    glow(c, 340, 165, 140, '#ff4a12', 0.22 + 0.08 * Math.sin(t * 8 + 2));
  }

  /** Townsfolk fleeing along the street, as silhouettes against the fires. */
  private crowd(c: Brush, t: number) {
    for (let i = 0; i < 17; i++) {
      const depth = random(i + 3);
      const dir = i % 3 ? -1 : 1;
      const speed = 46 + random(i + 11) * 40;
      const x = ((((random(i) * 620 + dir * t * speed) % 620) + 620) % 620) - 70;
      const y = Math.round(212 + depth * 46);
      const s = 0.8 + depth * 0.7;
      const step = Math.sin(t * (11 + random(i + 7) * 4) + i);
      c.save();
      c.translate(Math.round(x), y - Math.round(Math.abs(step) * 2));
      c.scale(s * dir, s);
      c.rotate(0.14);
      c.fillStyle = depth > 0.5 ? '#12070f' : '#2a0f16';
      c.fillRect(-2, -20, 5, 5);
      c.fillRect(-3, -15, 7, 9);
      // Legs stride; every other person runs with their arms thrown up.
      for (const side of [-1, 1]) {
        c.save();
        c.translate(0, -6);
        c.rotate(side * step * 0.8);
        c.fillRect(-1, 0, 3, 9);
        c.restore();
        c.save();
        c.translate(side * 3, -14);
        c.rotate(i % 2 ? Math.PI + side * (0.45 + step * 0.3) : side * step * -0.9);
        c.fillRect(-1, 0, 2, 9);
        c.restore();
      }
      c.fillStyle = '#ff9a3c';
      c.fillRect(-3, -15, 1, 8);
      c.restore();
    }
  }

  private burning(c: Brush, t: number) {
    const u = ease(AT.city, AT.dragon, t);
    push(c, 240, 150, 1.18 - 0.18 * u, () => {
      this.city(c, t);
      this.crowd(c, t);
    });
    sparks(c, t, 80, 0.3);
  }

  // ---- The dragon -----------------------------------------------------------

  /** Places the dragon painting. `beat` drives the wings. */
  private dragon(c: Brush, t: number, x: number, y: number, scale: number, beat = 3.4) {
    const stroke = Math.sin(t * beat);
    c.save();
    c.translate(Math.round(x), Math.round(y + stroke * 5 * scale));
    c.scale(scale, scale);
    for (const [wing, px, angle] of [
      [this.farWing, 178, -0.12],
      [this.nearWing, 206, 0.12],
    ] as const) {
      c.save();
      c.translate(px, 165);
      c.rotate(angle * stroke);
      c.scale(1, 0.9 + 0.14 * Math.cos(t * beat));
      c.translate(-px, -165);
      c.drawImage(wing, 0, 0);
      c.restore();
    }
    c.drawImage(this.dragonBody, 0, 0);
    glow(c, 52, 140, 34, '#ff6a12', 0.55 + 0.25 * Math.sin(t * 7));
    c.restore();
  }

  /** A cone of fire from one point towards another, hottest at the mouth. */
  private breath(c: Brush, t: number, x: number, y: number, tx: number, ty: number) {
    const colours = ['#fff6c4', '#ffd35a', '#ff9227', '#e04a1f', '#7a2130'];
    c.save();
    // Back to front, so the young white core ends up on top of the older smoke.
    for (let band = 4; band >= 0; band--)
      for (let i = 0; i < 420; i++) {
        const age = (t * (1.5 + random(i)) + random(i + 40)) % 1;
        if (Math.min(4, Math.floor(age * 5)) !== band) continue;
        const spread = (random(i + 80) - 0.5) * age * 46;
        const r = 1 + age * 4.5;
        c.globalAlpha = 1 - age * 0.55;
        c.fillStyle = colours[band];
        c.beginPath();
        c.arc(x + (tx - x) * age + spread * 0.4, y + (ty - y) * age + spread, r, 0, Math.PI * 2);
        c.fill();
      }
    c.restore();
    glow(c, x, y, 26, '#ffdd75', 0.9);
    glow(c, tx, ty, 80, '#ff7a1c', 0.8);
  }

  private flyover(c: Brush, t: number) {
    const u = (t - AT.dragon) / (AT.face - AT.dragon);
    const x = 400 - 500 * u;
    const y = -18 + 26 * Math.sin(u * Math.PI);
    const scale = 0.62 + 0.16 * u;
    push(c, 240, 180, 1.08, () => this.city(c, t));
    fill(c, '#14040c', 0.3);
    this.dragon(c, t, x, y, scale, 4.6);
    if (u > 0.16 && u < 0.86) {
      const mx = x + 50 * scale;
      const my = y + 142 * scale;
      this.breath(c, t, mx, my, mx - 90, 214);
    }
    this.crowd(c, t);
    sparks(c, t, 110, -0.5);
  }

  // ---- The adventurer -------------------------------------------------------

  private face(c: Brush, t: number) {
    const u = ease(AT.face, AT.summon, t);
    // A held breath: the tremor grows as the push-in closes.
    const shake = Math.round(Math.sin(t * 23) * u);
    push(c, 240, 118, 1.03 + 0.15 * u, () => c.drawImage(this.art(TextureKey.CutFace), shake, 0));
    glow(c, 0, 150, 260, '#ff6a18', 0.2 + 0.12 * Math.sin(t * 9) * Math.sin(t * 2.3));
    sparks(c, t, 46, 0.5);
  }

  private adventurer(c: Brush, x: number, y: number, scale: number) {
    c.drawImage(this.art(TextureKey.CutAdventurer), x, y, 192 * scale, 224 * scale);
  }

  /** Light gathering in a palm, fed by motes drawn in from around it. */
  private orb(c: Brush, t: number, x: number, y: number, power: number, colour: string) {
    if (power <= 0) return;
    glow(c, x, y, 16 + 40 * power, colour, 0.55 + 0.45 * power);
    glow(c, x, y, 5 + 9 * power, '#ffffff', power);
    c.fillStyle = '#fff8e0';
    for (let i = 0; i < 26; i++) {
      const age = (t * 1.3 + random(i)) % 1;
      const d = (1 - age) * (16 + 34 * random(i + 5));
      const a = i * 2.4 + age * 2;
      if (random(i + 9) > power + 0.2) continue;
      c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 1, 1);
    }
  }

  private summon(c: Brush, t: number) {
    const u = ease(AT.summon, AT.master, t);
    // The spell gutters twice before it catches.
    const power =
      ease(AT.summon + 1.2, AT.summon + 5.4, t) *
      (Math.sin(t * 31) > -0.4 || t > AT.summon + 4 ? 1 : 0.3);
    push(c, 240, 170, 1.04 + 0.08 * u, () => {
      this.city(c, t);
      fill(c, '#12030a', 0.25);
      this.dragon(c, t, 214, -14 + 10 * u, 0.72, 2.6);
      this.adventurer(c, 26, 70, 0.95);
      this.orb(c, t, 196, 118, power, '#7ad8ff');
    });
    sparks(c, t, 70, -0.3);
  }

  // ---- The man in the black hood --------------------------------------------

  private hooded(c: Brush, t: number, x: number, y: number, raised: number) {
    const scale = 0.5;
    const left = x - 75 * scale;
    const top = y - 166 * scale - raised * 9;
    c.drawImage(this.art(TextureKey.CutHooded), left, top, 144 * scale, 192 * scale);
    const sx = left + 35 * scale;
    const sy = top + 30 * scale;
    glow(c, sx, sy, 8 + 34 * raised, '#a14dff', 0.6 + 0.4 * raised);
    if (raised <= 0) return;
    // Rings of dark light rolling off the crystal.
    c.save();
    c.strokeStyle = '#c58bff';
    for (let i = 0; i < 4; i++) {
      const age = (t * 0.9 + i / 4) % 1;
      c.globalAlpha = (1 - age) * raised;
      c.beginPath();
      c.ellipse(sx, sy, 6 + age * 66, 4 + age * 44, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }

  /** The charge at the dragon's mouth, in the two shots where it builds. */
  private charge(c: Brush, t: number, x: number, y: number, power: number) {
    this.orb(c, t, x, y, power, '#ff5a12');
    glow(c, x, y, 130 * power, '#b02cff', power * 0.45);
  }

  private master(c: Brush, t: number) {
    const land = ease(AT.master + 0.3, AT.master + 3.4, t);
    const raised = ease(AT.staff, AT.staff + 1, t);
    const rumble = ease(AT.staff + 0.6, AT.behind, t);
    const zoom = 1.75 - 0.55 * ease(AT.staff, AT.staff + 1.6, t);
    c.save();
    c.translate(
      Math.round(Math.sin(t * 47) * 3 * rumble),
      Math.round(Math.cos(t * 53) * 2 * rumble),
    );
    push(c, 268, 112, zoom, () => {
      this.city(c, t);
      fill(c, '#12030a', 0.42);
      const bob = Math.sin(t * 2.2) * 5 * 0.72;
      this.dragon(c, t, 214, 50, 0.72, 2.2);
      const feet = 50 + SKULL_Y * 0.72 + bob;
      this.hooded(c, t, 268, feet - (1 - land) * 150 + Math.sin(t * 3) * (1 - land) * 4, raised);
      this.charge(c, t, 250, 151 + bob, rumble * 0.7);
    });
    c.restore();
    sparks(c, t, 60 + Math.round(60 * rumble), -0.3);
  }

  private behind(c: Brush, t: number) {
    const u = ease(AT.behind, AT.blast, t);
    c.save();
    c.translate(Math.round(Math.sin(t * 43) * 3 * u), Math.round(Math.cos(t * 59) * 3 * u));
    push(c, 240, 120, 1.04 + 0.05 * u, () => {
      this.city(c, t);
      fill(c, '#12030a', 0.45);
      const bob = Math.sin(t * 2.2) * 5 * 0.78;
      this.dragon(c, t, 196, 16, 0.78, 2.2);
      this.hooded(c, t, 258, 16 + SKULL_Y * 0.78 + bob, 1);
      this.charge(c, t, 234, 125 + bob, 0.55 + 0.9 * u);
      this.adventurer(c, 2, 56 + 10 * u, 1.12);
    });
    c.restore();
    // Rubble lifting off the street.
    for (let i = 0; i < 40; i++) {
      const rise = ((t * (18 + random(i) * 40) + random(i + 3) * 200) % 200) * u;
      c.fillStyle = i % 3 ? '#1b0b12' : '#ffb04a';
      c.fillRect(Math.round(random(i + 1) * W), Math.round(H - rise), 2 + (i % 3), 2);
    }
    sparks(c, t, 120, -0.8);
  }

  private blast(c: Brush, t: number) {
    const age = t - AT.blast;
    this.behind(c, AT.blast - 0.01);
    const swell = ease(0, 0.7, age);
    glow(c, 234, 125, 40 + 620 * swell, '#ffd27a', 1);
    this.fire.draw(c, t, 0, 0, W, H, 0.3 + 1.9 * ease(0.1, 1.1, age), -0.2);
    fill(c, '#ffffff', 1 - ease(0, 0.35, age));
    fill(c, '#c4160c', ease(0.9, 1.6, age));
    this.fire.draw(c, t * 1.3, 0, 0, W, H, 0.45 * ease(1.2, 1.7, age), 0.3);
  }

  // ---- Morning --------------------------------------------------------------

  private bedroom(c: Brush, t: number, sleeper: string) {
    const u = ease(AT.bed, AT.spar, t);
    push(c, 150, 165, 1 + 0.1 * u, () => {
      c.drawImage(this.art(TextureKey.CutBedroom), 0, 0);
      const breath = sleeper === TextureKey.CutAsleep && Math.sin(t * 2.1) > 0.2 ? -1 : 0;
      c.drawImage(this.art(sleeper), BED.x, BED.y + breath);
      this.morningLight(c, t);
    });
  }

  private morningLight(c: Brush, t: number) {
    glow(c, 398, 52, 112, '#ffe774', 0.29 + 0.08 * Math.sin(t * 3));
    for (let i = 0; i < 4; i++) {
      const x = 348 + i * 16 + Math.round(3 * Math.sin(t * 1.4 + i));
      c.fillStyle = '#ffdf8610';
      c.fill(new Path2D(`M${x} 63 h10 l-218 195 h-41Z`));
    }
    for (let i = 0; i < 61; i++) {
      const y = 82 + ((((random(i) * 134 - t * 5) % 134) + 134) % 134);
      const x = 401 - y + random(i + 18) * 90 + 6 * Math.sin(i + t * 2);
      c.fillStyle = Math.sin(t * 3 + i) > 0.3 ? '#fff7b9' : '#ffda8c77';
      c.fillRect(Math.floor(x), Math.floor(y), 1, 1);
    }
    // Leaves carried past the open window.
    c.save();
    c.beginPath();
    c.rect(354, 33, 74, 84);
    c.clip();
    for (let i = 0; i < 9; i++) {
      const x = 345 + ((t * (24 + random(i) * 22) + random(i + 2) * 100) % 100);
      const y = 36 + random(i + 4) * 70 + Math.sin(t * 4 + i) * 6;
      c.fillStyle = i % 2 ? '#9fc04a' : '#e8c65a';
      c.fillRect(Math.round(x), Math.round(y), 3, 1 + (Math.sin(t * 9 + i) > 0 ? 1 : 0));
    }
    c.restore();
  }

  // ---- Lessons with Rowan ---------------------------------------------------

  private memory(c: Brush, t: number) {
    if (t < AT.meditate) this.spar(c, t);
    else if (t < AT.magic) this.meditate(c, t);
    else this.magic(c, t);
    // A warm, soft edge marks all three as remembered.
    const g = c.createRadialGradient(240, 135, 120, 240, 135, 300);
    g.addColorStop(0, '#2a140000');
    g.addColorStop(1, '#2a1400b0');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }

  private leaves(c: Brush, t: number, count: number, colour: string) {
    for (let i = 0; i < count; i++) {
      const fall = (t * (14 + random(i) * 16) + random(i + 6) * 290) % 290;
      const x = (random(i + 2) * 520 - fall * 0.35 + 9 * Math.sin(t * 2 + i) + 520) % 520;
      c.fillStyle = colour;
      c.fillRect(Math.round(x - 20), Math.round(fall - 10), 3, Math.sin(t * 6 + i) > 0 ? 2 : 1);
    }
  }

  private spar(c: Brush, t: number) {
    const age = t - AT.spar;
    // One strike every 1.5 s, with a small jolt and chips off the dummy.
    const hit = (age + 0.3) % 1.5;
    const jolt = hit < 0.14 ? 2 : 0;
    push(c, 310, 160, 1.04 + 0.1 * ease(0, 5.8, age), () => {
      c.drawImage(this.art(TextureKey.CutSpar), jolt, 0);
      if (hit < 0.3) {
        c.save();
        c.strokeStyle = '#fff6d0';
        c.lineWidth = 3;
        c.globalAlpha = 1 - hit / 0.3;
        c.beginPath();
        c.arc(322, 160, 50, -1 + hit * 2.4, -0.15 + hit * 2.4);
        c.stroke();
        c.fillStyle = '#ffdf8a';
        for (let i = 0; i < 14; i++)
          c.fillRect(
            Math.round(404 + Math.cos(i * 2.4) * hit * 130),
            Math.round(132 + Math.sin(i * 2.4) * hit * 90 + hit * hit * 240),
            2,
            2,
          );
        c.restore();
      }
    });
    this.leaves(c, t, 22, '#c9a53f');
  }

  private meditate(c: Brush, t: number) {
    const age = t - AT.meditate;
    push(c, 260, 175, 1.14 - 0.1 * ease(0, 5.8, age), () => {
      c.drawImage(this.art(TextureKey.CutMeditate), 0, 0);
      for (const [x, y] of [
        [205, 182],
        [305, 196],
      ]) {
        glow(c, x, y, 52, '#ffe9a0', 0.2 + 0.14 * Math.sin(t * 2));
        c.save();
        c.strokeStyle = '#fff3bd';
        const breathe = (age * 0.45) % 1;
        c.globalAlpha = 0.6 * (1 - breathe);
        c.beginPath();
        c.ellipse(x, y + 32, 14 + breathe * 44, 4 + breathe * 12, 0, 0, Math.PI * 2);
        c.stroke();
        c.restore();
        c.fillStyle = '#fff7c8';
        for (let i = 0; i < 16; i++) {
          const rise = (t * 0.28 + random(i + x)) % 1;
          c.fillRect(
            Math.round(x - 30 + random(i * 3 + y) * 60),
            Math.round(y + 30 - rise * 90),
            1,
            2,
          );
        }
      }
    });
    this.leaves(c, t, 12, '#e8c65a');
  }

  private magic(c: Brush, t: number) {
    const age = t - AT.magic;
    push(c, 256, 148, 1.02 + 0.16 * ease(0, 6.4, age), () => {
      c.drawImage(this.art(TextureKey.CutMagic), 0, 0);
      const power = 0.35 + 0.35 * ease(0, 2.5, age) + 0.06 * Math.sin(t * 6);
      this.orb(c, t, 256, 144, power, '#6cc8ff');
      // The boy's own palm answers, faintly, and only near the end.
      this.orb(c, t + 0.4, 318, 162, 0.32 * ease(3.2, 5.4, age), '#6cc8ff');
    });
  }
}
