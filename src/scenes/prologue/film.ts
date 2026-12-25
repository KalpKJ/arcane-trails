import type Phaser from 'phaser';
import { GAME_WIDTH as W, GAME_HEIGHT as H } from '../../config';
import { cutKey, SHEETS, type Sheet, type Still } from './art';
import { doubled, ease, fill, glow, random, shaded, sparks, type Brush } from './pixels';
import { AT, CAPTIONS } from './timeline';

/** Canvas pixels per world pixel, so slow drifts and half-size figures stay sharp. */
export const FILM_SCALE = 2;
const BAR = 18;

/** Landmarks inside the frames, in their own pixels. */
const MOUTH = { x: 30, y: 92 };
const SKULL = { x: 48, y: 74 };
const SKULL_CLOSE = { x: 240, y: 202 };
const FEET = { x: 97, y: 198 };
const CRYSTAL = { x: 59, y: 62 };
const CRYSTAL_RAISED = { x: 131, y: 35 };
const PALM = { x: 192, y: 66 };
const BED = { x: 16, y: 104 };

/** When the dragon breathes over the city, to match the sound of it. */
const BREATH = { from: 13.6, until: 17 };
/** The wooden sword lands on its fifth frame; the knocks are 1.5 s apart, from here. */
const FIRST_KNOCK = 71.8;
/** The spell catches for a moment, dies, tries again, then holds. */
const SPELL_TRIES = [
  [24.9, 25.4],
  [26.1, 26.6],
  [26.9, Infinity],
];

const loop = (time: number, fps: number, count: number) =>
  ((Math.floor(time * fps) % count) + count) % count;
/** Runs through to the last frame, then sways over the final few. */
const hold = (time: number, fps: number, count: number, sway: number) => {
  const k = Math.max(0, Math.floor(time * fps));
  if (k < count) return k;
  const back = (k - count + 1) % (2 * sway);
  return count - 1 - (back <= sway ? back : 2 * sway - back);
};

export class Prologue {
  private crowdFar;
  private crowdNear;
  private cityClose;
  private storm;
  private head;

  constructor(private textures: Phaser.Textures.TextureManager) {
    const folk = this.image('townsfolk');
    this.crowdFar = shaded(folk, folk.width, folk.height, '#3a1218b0');
    this.crowdNear = shaded(folk, folk.width, folk.height, '#1a0610dc');
    this.cityClose = doubled(this.image('city-burning'), 0, 0, W / 2, H / 2 + 20);
    this.storm = this.closeUp('firestorm', 18);
    this.head = this.closeUp('dragon-head', 12);
  }

  private image(name: Still | Sheet) {
    return this.textures.get(cutKey(name)).getSourceImage() as HTMLImageElement;
  }

  private closeUp(name: Sheet, count: number) {
    const [w, h] = SHEETS[name];
    return Array.from({ length: count }, (_, i) => {
      const { cutX, cutY } = this.textures.getFrame(cutKey(name), i);
      return doubled(this.image(name), cutX, cutY, w, h);
    });
  }

  private still(c: Brush, name: Still) {
    c.drawImage(this.image(name), 0, 0);
  }

  private sprite(c: Brush, name: Sheet, frame: number, x: number, y: number, scale = 1) {
    const [w, h] = SHEETS[name];
    const { cutX, cutY } = this.textures.getFrame(cutKey(name), frame);
    const snap = (v: number) => Math.round(v * FILM_SCALE) / FILM_SCALE;
    c.drawImage(this.image(name), cutX, cutY, w, h, snap(x), snap(y), w * scale, h * scale);
  }

  draw(c: Brush, t: number) {
    c.setTransform(FILM_SCALE, 0, 0, FILM_SCALE, 0, 0);
    c.imageSmoothingEnabled = false;
    fill(c, '#000000');
    if (t < AT.city) return;
    c.save();
    if (t < AT.dragon) this.burning(c, t);
    else if (t < AT.face) this.flyover(c, t);
    else if (t < AT.summon) this.face(c, t);
    else if (t < AT.master) this.summon(c, t);
    else if (t < AT.behind) this.master(c, t);
    else if (t < AT.blast) this.behind(c, t);
    else if (t < AT.silence) this.blast(c, t);
    else if (t >= AT.bed && t < AT.spar) this.bedroom(c, t);
    else if (t >= AT.spar) this.memory(c, t);
    c.restore();
    this.transitions(c, t);
    this.captionBand(c, t);
    c.fillStyle = '#000000';
    c.fillRect(0, 0, W, BAR);
    c.fillRect(0, H - BAR, W, BAR);
  }

  // Shots dip through black or flash, so no cut needs two paintings on screen.
  private transitions(c: Brush, t: number) {
    for (const cut of [AT.city, AT.face, AT.summon, AT.master, AT.behind, AT.bed, AT.spar])
      fill(c, '#000000', 1 - ease(0, cut === AT.bed ? 1.6 : 0.35, Math.abs(t - cut)));
    for (const cut of [AT.meditate, AT.magic])
      fill(c, '#fff1cf', 1 - ease(0, 0.35, Math.abs(t - cut)));
    fill(c, '#000000', ease(AT.end - 0.6, AT.end, t));
  }

  private captionBand(c: Brush, t: number) {
    const line = CAPTIONS.find((l) => l.voice !== 'card' && t >= l.at - 0.3 && t <= l.until + 0.3);
    if (!line) return;
    const g = c.createLinearGradient(0, H - 66, 0, H - 26);
    g.addColorStop(0, '#05030800');
    g.addColorStop(1, '#050308e0');
    c.save();
    c.globalAlpha = ease(line.at - 0.3, line.at, t) * (1 - ease(line.until, line.until + 0.3, t));
    c.fillStyle = g;
    c.fillRect(0, H - 66, W, 66);
    c.restore();
  }

  private shake(c: Brush, t: number, amount: number) {
    c.translate(Math.round(Math.sin(t * 47) * amount), Math.round(Math.cos(t * 53) * amount));
  }

  // ---- The city -------------------------------------------------------------

  private city(c: Brush, t: number, dark = 0) {
    this.still(c, 'city-burning');
    this.sprite(c, 'city-west', loop(t, 10, 12), 0, 0);
    this.sprite(c, 'city-east', loop(t + 0.5, 10, 12), 224, 100);
    glow(c, 100, 150, 110, '#ff6a18', 0.1 + 0.05 * Math.sin(t * 11));
    glow(c, 330, 165, 120, '#ff4a12', 0.1 + 0.05 * Math.sin(t * 8 + 2));
    fill(c, '#12030a', dark);
  }

  /** Townsfolk running both ways, in three rows: distant, on the street, and close to us. */
  private crowd(c: Brush, t: number) {
    for (let i = 0; i < 15; i++) {
      const row = i < 6 ? 0 : i < 12 ? 1 : 2;
      const who = (i * 3 + row) % 4;
      const scale = row ? 1 : 0.5;
      // The old man cannot keep up.
      const speed = (who === 1 ? 34 : 58 + random(i + 11) * 34) * (row === 2 ? 1.5 : scale);
      const heading = i % 3 ? -1 : 1;
      const start = ((i % 6) + random(i + 1) * 0.5) * (row === 2 ? 210 : 105);
      const x = ((((start + heading * t * speed) % 640) + 640) % 640) - 80;
      const feet = [212, 236, 268][row] + random(i + 3) * [10, 12, 6][row];
      const frame = who * 8 + loop(t + random(i), who === 1 ? 9 : 13, 8);
      const { cutX, cutY } = this.textures.getFrame(cutKey('townsfolk'), frame);
      const art = row === 0 ? this.crowdFar : row === 2 ? this.crowdNear : this.image('townsfolk');
      c.save();
      c.translate(Math.round(x), Math.round(feet));
      c.scale(scale * heading, scale);
      c.drawImage(art, cutX, cutY, 72, 72, -36, -66, 72, 72);
      c.restore();
    }
  }

  private burning(c: Brush, t: number) {
    // From the burning sky down to the street.
    c.translate(0, Math.round(BAR * (1 - 1.6 * ease(AT.city, AT.dragon - 0.8, t)) * 2) / 2);
    this.city(c, t);
    this.crowd(c, t);
    sparks(c, t, 80, 0.3);
  }

  // ---- The dragon -----------------------------------------------------------

  /** One wingbeat every 1.2 s, the downstroke on the sound of it. */
  private dragon(c: Brush, t: number, x: number, y: number) {
    this.sprite(c, 'dragon-fly', loop(t - AT.dragon, 10, 12), x, y);
    glow(c, x + MOUTH.x, y + MOUTH.y, 26, '#ff6a12', 0.35 + 0.15 * Math.sin(t * 7));
  }

  private flyover(c: Brush, t: number) {
    const at = (time: number) => 478 - 95 * (time - AT.dragon);
    const x = at(t);
    const y = -6 + 8 * Math.sin((t - AT.dragon) * 1.2);
    const breathing = ease(BREATH.from, BREATH.from + 0.4, t) * (1 - ease(BREATH.until, 17.3, t));
    this.shake(c, t, 1.6 * breathing);
    c.translate(0, -10);
    this.city(c, t, 0.22);
    // The jet lands this far from the dragon's corner, and what it touches stays alight.
    const strike = { x: MOUTH.x - 180, y: 218 };
    for (let lit = BREATH.from + 0.35; lit < BREATH.until && lit < t; lit += 0.38) {
      const burn = Math.round(at(lit) + strike.x);
      glow(c, burn, strike.y, 44, '#ff6a16', 0.4);
      this.sprite(c, 'street-fire', loop(t + lit * 7, 11, 12), burn - 30, strike.y - 42);
    }
    this.crowd(c, t);
    this.dragon(c, t, x, y);
    if (breathing > 0) {
      const mx = x + MOUTH.x;
      const my = y + MOUTH.y;
      c.save();
      // The jet pours out of the mouth, and its tail falls away when the breath ends.
      const start = my + 162 * ease(BREATH.until, BREATH.until + 0.3, t);
      c.beginPath();
      c.rect(mx - 200, start, 220, my + 162 * ease(BREATH.from, BREATH.from + 0.3, t) - start);
      c.clip();
      this.sprite(c, 'dragonfire', loop(t, 14, 8), mx - 188, my - 2);
      c.restore();
      glow(c, mx - 140, my + 140, 110, '#ff7a1c', 0.5 * breathing);
    }
    sparks(c, t, 110, -0.5);
  }

  // ---- The adventurer -------------------------------------------------------

  private face(c: Brush, t: number) {
    const u = ease(AT.face, AT.summon, t);
    const scale = 1 + 0.07 * u;
    c.translate(240, 118);
    c.scale(scale, scale);
    // A held breath: the tremor grows as the push-in closes.
    c.translate(-240 + Math.round(Math.sin(t * 23) * u) / 2, -118);
    this.still(c, 'face');
    this.sprite(c, 'face-move', loop(t - AT.face, 8, 12), 112, 0);
    glow(c, 0, 150, 240, '#ff6a18', 0.12 + 0.07 * Math.sin(t * 9) * Math.sin(t * 2.3));
    sparks(c, t, 46, 0.5);
  }

  private hero(c: Brush, t: number, x: number, y: number) {
    this.sprite(c, 'hero', loop(t, 9, 12), x, y);
  }

  private summon(c: Brush, t: number) {
    const u = ease(AT.summon, AT.master, t);
    c.translate(0, -8);
    this.city(c, t, 0.3);
    this.dragon(c, t, 226 - 10 * u, 14 + 6 * Math.sin(t * 1.7));
    const [x, y] = [2, 46];
    const lit = SPELL_TRIES.some(([from, until]) => t >= from && t < until);
    const caught = t >= SPELL_TRIES[2][0];
    const palm = { x: x + PALM.x, y: y + PALM.y };
    if (lit) glow(c, palm.x - 10, palm.y + 6, caught ? 90 : 40, '#4ab8ff', caught ? 0.4 : 0.25);
    this.hero(c, t, x, y);
    if (lit) {
      const scale = caught && t > SPELL_TRIES[2][0] + 0.5 ? 1 : 0.5;
      const frame = loop(t, 12, 8);
      this.sprite(c, 'palm-spell', frame, palm.x - 31 * scale, palm.y - 29 * scale, scale);
    }
    for (const [, until] of SPELL_TRIES) {
      // What is left of a spell that failed.
      const age = t - until;
      if (age < 0 || age > 0.5) continue;
      c.fillStyle = '#a8e4ff';
      for (let i = 0; i < 9; i++)
        c.fillRect(
          Math.round(palm.x + (random(i) - 0.5) * 60 * age),
          Math.round(palm.y + age * age * 160 * (0.5 + random(i + 4))),
          1,
          1,
        );
    }
    sparks(c, t, 70, -0.3);
  }

  // ---- The man in the black hood --------------------------------------------

  /** Stands him on (x, y). Once the staff is up, its light stays with it. */
  private hooded(c: Brush, t: number, x: number, y: number, scale: number) {
    const left = x - FEET.x * scale;
    const top = y - FEET.y * scale;
    const raising = t - AT.staff;
    const flare = ease(0.7, 1, raising);
    if (flare) {
      const cx = left + CRYSTAL_RAISED.x * scale;
      const cy = top + CRYSTAL_RAISED.y * scale;
      glow(c, cx, cy, 120 * scale, '#8a2cff', 0.55);
      const size = scale * (raising < 0.95 ? 0.5 : 1);
      this.sprite(c, 'staff-aura', loop(t, 12, 8), cx - 65 * size, cy - 64 * size, size);
    } else if (raising < 0)
      glow(c, left + CRYSTAL.x * scale, top + CRYSTAL.y * scale, 22 * scale, '#a14dff', 0.5);
    const frame = raising < 0 ? loop(t, 9, 12) : 12 + hold(raising, 10, 12, 4);
    this.sprite(c, 'hooded', frame, left, top, scale);
  }

  private master(c: Brush, t: number) {
    const land = ease(AT.master + 0.2, AT.master + 3.4, t);
    const dip = 5 * ease(33.4, 33.55, t) * (1 - ease(33.6, 34.3, t));
    const rumble = ease(AT.staff + 0.8, AT.behind, t);
    this.shake(c, t, 2.5 * rumble);
    c.drawImage(this.cityClose, 0, -20);
    fill(c, '#12030a', 0.5);
    sparks(c, t, 50, -0.3);
    // The view lifts with the staff.
    const y = -33 + 26 * ease(AT.staff, AT.staff + 1, t) + dip + 1.5 * Math.sin(t * 1.6);
    // Drawn a little oversize to the right, so the shake never shows its cut edge.
    c.drawImage(this.head[loop(t, 8, 12)], 3, Math.round(y * 2) / 2);
    glow(c, 199, y + 254, 60 + 60 * rumble, '#ff7a1c', 0.4 + 0.4 * rumble);
    const sway = Math.sin(t * 1.9) * 7 * (1 - land);
    this.hooded(c, t, SKULL_CLOSE.x + 3 + sway, y + SKULL_CLOSE.y - 230 * (1 - land), 1);
    sparks(c, t + 7, 20 + Math.round(60 * rumble), -0.3);
  }

  private behind(c: Brush, t: number) {
    const u = ease(AT.behind, AT.blast, t);
    this.shake(c, t, 2.5 * u);
    this.city(c, t, 0.42);
    const x = 196;
    const y = 50 + 2 * Math.sin(t * 1.7);
    this.dragon(c, t, x, y);
    this.hooded(c, t, x + SKULL.x, y + SKULL.y, 0.5);
    const size = 0.4 + 1.1 * u;
    const mx = x + MOUTH.x - 6;
    const my = y + MOUTH.y + 2;
    glow(c, mx, my, 60 + 150 * u, '#ff5a12', 0.35 + 0.3 * u);
    this.sprite(c, 'charge', loop(t, 14, 8), mx - 64 * size, my - 47 * size, size);
    this.hero(c, t, -34, 62);
    // Rubble lifting off the street.
    for (let i = 0; i < 40; i++) {
      const rise = ((t * (18 + random(i) * 40) + random(i + 3) * 200) % 200) * u;
      c.fillStyle = i % 3 ? '#1b0b12' : '#ffb04a';
      c.fillRect(Math.round(random(i + 1) * W), Math.round(H - rise), 1 + (i % 3), 1 + (i % 2));
    }
    sparks(c, t, 120, -0.8);
  }

  private blast(c: Brush, t: number) {
    const age = t - AT.blast;
    this.shake(c, t, 5 * (1 - ease(0.4, 2, age)));
    // White heat first, cooling to red. The sheet is twice the size, so centre it.
    c.drawImage(this.storm[hold(age - 0.1, 12, 18, 5)], -16, -9);
    fill(c, '#ffffff', 1 - ease(0.05, 0.4, age));
    fill(c, '#b0120c', 0.8 * ease(1.1, 2, age));
  }

  // ---- Morning --------------------------------------------------------------

  private bedroom(c: Brush, t: number) {
    c.translate(0, Math.round(6 * (1 - ease(AT.bed, AT.spar, t)) * 2) / 2);
    this.still(c, 'bedroom');
    const up = t - AT.sit;
    const frame = up < 0 ? loop(t, 0.7, 2) : Math.min(22, 2 + Math.floor(up * 7));
    this.sprite(c, 'waking', frame, BED.x, BED.y);
    this.morningLight(c, t);
  }

  private morningLight(c: Brush, t: number) {
    glow(c, 398, 52, 112, '#ffe774', 0.24 + 0.06 * Math.sin(t * 1.5));
    for (let i = 0; i < 61; i++) {
      const y = 82 + ((((random(i) * 134 - t * 5) % 134) + 134) % 134);
      const x = 401 - y + random(i + 18) * 90 + 6 * Math.sin(i + t * 2);
      c.fillStyle = Math.sin(t * 3 + i) > 0.3 ? '#fff7b9' : '#ffda8c77';
      c.fillRect(Math.floor(x), Math.floor(y), 1, 1);
    }
    // Leaves blown past the open window.
    c.save();
    c.beginPath();
    c.rect(354, 33, 74, 84);
    c.clip();
    for (let i = 0; i < 9; i++)
      this.leaf(
        c,
        t + i,
        345 + ((t * (24 + random(i) * 22) + random(i + 2) * 100) % 100),
        36 + random(i + 4) * 70 + Math.sin(t * 4 + i) * 6,
        i % 2 ? '#9fc04a' : '#e8c65a',
      );
    c.restore();
  }

  /** Three pixels that turn over as they fall. */
  private leaf(c: Brush, t: number, x: number, y: number, colour: string) {
    const [px, py] = [Math.round(x), Math.round(y)];
    const turn = loop(t, 5, 4);
    c.fillStyle = colour;
    c.fillRect(px, py, turn % 2 ? 1 : 2, 1);
    c.fillRect(px + (turn < 2 ? 1 : 0), py + 1, turn % 2 ? 1 : 2, 1);
  }

  // ---- Lessons with Rowan ---------------------------------------------------

  private memory(c: Brush, t: number) {
    if (t < AT.meditate) this.spar(c, t);
    else if (t < AT.magic) this.meditate(c, t);
    else this.magic(c, t);
    // A warm, soft edge marks all three as remembered.
    const g = c.createRadialGradient(240, 135, 150, 240, 135, 300);
    g.addColorStop(0, '#2a140000');
    g.addColorStop(1, '#2a140090');
    c.fillStyle = g;
    c.fillRect(-8, -40, W + 16, H + 80);
  }

  private leaves(c: Brush, t: number, count: number, colour: string) {
    for (let i = 0; i < count; i++) {
      const fall = (t * (14 + random(i) * 16) + random(i + 6) * 290) % 290;
      const x = (random(i + 2) * 520 - fall * 0.35 + 9 * Math.sin(t * 2 + i) + 520) % 520;
      this.leaf(c, t + i, x - 20, fall - 10, colour);
    }
  }

  private spar(c: Brush, t: number) {
    const jolt = (t - FIRST_KNOCK + 1.5) % 1.5;
    c.translate(jolt < 0.12 ? 1 : 0, 4 - 8 * ease(AT.spar, AT.meditate, t));
    this.still(c, 'train-spar');
    this.sprite(c, 'spar-rowan', loop(t, 8, 12), 168, 108);
    this.sprite(c, 'spar-boy', loop(t - FIRST_KNOCK + 4 / (16 / 1.5), 16 / 1.5, 16), 264, 100);
    this.leaves(c, t, 18, '#c9a53f');
  }

  private meditate(c: Brush, t: number) {
    c.translate(0, -5 + 9 * ease(AT.meditate, AT.magic, t));
    this.still(c, 'train-meditate');
    this.sprite(c, 'meditate-move', loop(t, 7, 12), 112, 96);
    c.fillStyle = '#fff7c8';
    for (const [x, y] of [
      [205, 182],
      [305, 196],
    ])
      for (let i = 0; i < 14; i++) {
        const rise = (t * 0.22 + random(i + x)) % 1;
        c.globalAlpha = Math.sin(rise * Math.PI);
        c.fillRect(
          Math.round(x - 30 + random(i * 3 + y) * 60),
          Math.round(y + 30 - rise * 90),
          1,
          1,
        );
      }
    c.globalAlpha = 1;
    this.leaves(c, t, 12, '#e8c65a');
  }

  private magic(c: Brush, t: number) {
    const age = t - AT.magic;
    c.translate(0, 4 - 8 * ease(0, 6, age));
    this.still(c, 'train-magic');
    // Rowan's light sways until the boy tries, and then there are two.
    const frame = age < 2.6 ? hold(age, 6, 8, 5) : 7 + hold(age - 2.6, 5, 10, 3);
    this.sprite(c, 'magic-move', frame, 144, 96);
    glow(c, 256, 144, 70, '#6cc8ff', 0.16 + 0.04 * Math.sin(t * 6));
    glow(c, 318, 162, 46, '#6cc8ff', 0.2 * ease(3.6, 4.4, age));
  }
}
