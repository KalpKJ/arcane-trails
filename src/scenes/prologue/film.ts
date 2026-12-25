import type Phaser from 'phaser';
import { GAME_WIDTH as W, GAME_HEIGHT as H } from '../../config';
import { cutKey, SHEETS, STILLS, type Sheet, type Still } from './art';
import {
  doubled,
  ease,
  falloff,
  fill,
  glow,
  haze,
  played,
  random,
  shaded,
  sparks,
  type Brush,
} from './pixels';
import { AT, CAPTIONS } from './timeline';

/** Canvas pixels per world pixel, so slow drifts stay sharp. */
export const FILM_SCALE = 2;
const BAR = 18;

/** Landmarks inside the frames, in their own pixels. */
const JAWS = { x: 18, y: 126 };
const EYES = { left: 188, right: 267, y: 105 };
const FAR = { skull: { x: 164, y: 37 }, mouth: { x: 164, y: 152 } };
const BOOTS = { x: 102, y: 192 };
const BOOTS_FAR = { x: 32, y: 58 };
const CRYSTAL = { x: 61, y: 57 };
const CRYSTAL_RAISED = { x: 68, y: 14 };
const CRYSTAL_CLOSE = { x: 93, y: 66 };
const BED = { x: 16, y: 104 };
/** Where the dragon looks through the gap in the wall. */
const FACE_X = 114;
const FACE_MOUTH = { x: 228, y: 190 };

/** When the dragon breathes over the city, to match the sound of it. */
const BREATH = { from: 13.6, until: 17 };
/** The spell catches for a moment, dies, tries again, then holds. */
const SPELL_TRIES = [
  [24.9, 25.4],
  [26.1, 26.6],
  [26.9, Infinity],
];

// [second, frame] pairs. The wings come down, and the swords meet, on the sound of it.
const FLIGHT = [
  [12.6, 1],
  [12.75, 2],
  [13.15, 5],
  [BREATH.from, 9],
  [13.9, 12],
  [15.1, 21],
  [16.3, 29],
  [17.4, 38],
  [AT.face, 42.9],
] as const;
const CASTING = [
  [AT.summon, 0],
  [25.4, 15],
  [26.05, 23.9],
  [26.15, 24],
  [26.9, 29],
  [AT.master, 52.9],
] as const;
const STANDING = [
  [AT.stare, 0],
  [AT.staff, 14],
  [AT.behind, 15],
  [AT.stand - 0.01, 39.9],
  [AT.stand, 40],
  [AT.blast, 64.9],
] as const;
const JAWS_OPEN = [
  [47.5, 0],
  [49.8, 12],
  [AT.stand - 0.01, 13],
  [AT.stand, 12],
  [55, 22],
] as const;
const VILLAIN = [
  [AT.landing, 12],
  [AT.hood, 36],
  [AT.staff, 37],
  [AT.staff + 0.7, 40],
  [AT.behind, 52.9],
] as const;
const SPAR = [
  [AT.spar + 0.4, 0],
  [71.8, 3],
  [73.3, 17],
  [74.8, 26],
  [AT.meditate, 39.9],
] as const;
const MAGIC = [
  [AT.magic, 0],
  [85.6, 29],
  [AT.end, 39.9],
] as const;

const loop = (time: number, fps: number, count: number) =>
  ((Math.floor(time * fps) % count) + count) % count;
/** Runs through to the last frame, then sways over the final few. */
const hold = (time: number, fps: number, count: number, sway: number) => {
  const k = Math.max(0, Math.floor(time * fps));
  if (k < count) return k;
  const back = (k - count + 1) % (2 * sway);
  return count - 1 - (back <= sway ? back : 2 * sway - back);
};
/** Plays the whole sheet once between two moments. */
const once = (time: number, from: number, until: number, count: number) =>
  Math.max(0, Math.min(count - 1, Math.floor(((time - from) / (until - from)) * count)));

export class Prologue {
  private crowdFar;
  private crowdNear;
  private storm;

  constructor(private textures: Phaser.Textures.TextureManager) {
    const [far, near] = [this.image('townsfolk-far'), this.image('townsfolk')];
    this.crowdFar = shaded(far, far.width, far.height, '#3a1218b0');
    this.crowdNear = shaded(near, near.width, near.height, '#1a0610dc');
    this.storm = this.closeUp('firestorm', 18);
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

  private still(c: Brush, name: Still, x = 0, y = 0) {
    c.drawImage(this.image(name), Math.round(x), Math.round(y));
  }

  /** A painting whose edges run on a little, so a shaken camera never sees past them. */
  private backdrop(c: Brush, name: Still) {
    for (const x of [-4, 4, 0]) this.still(c, name, x);
  }

  private sprite(c: Brush, name: Sheet, frame: number, x: number, y: number) {
    const [w, h] = SHEETS[name];
    const { cutX, cutY } = this.textures.getFrame(cutKey(name), frame);
    const snap = (v: number) => Math.round(v * FILM_SCALE) / FILM_SCALE;
    c.drawImage(this.image(name), cutX, cutY, w, h, snap(x), snap(y), w, h);
  }

  /** Touches each picture once under the black card, so no cut waits for one to be decoded. */
  private warmUp(c: Brush, t: number) {
    const names = [...STILLS, ...(Object.keys(SHEETS) as Sheet[])];
    const next = names[Math.floor(t * 10)];
    if (next) c.drawImage(this.image(next), 0, 0, 1, 1);
  }

  draw(c: Brush, t: number) {
    c.setTransform(FILM_SCALE, 0, 0, FILM_SCALE, 0, 0);
    c.imageSmoothingEnabled = false;
    if (t < AT.city) this.warmUp(c, t);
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

  // Scenes dip through black or flash. Inside the castle scene the camera simply cuts.
  private transitions(c: Brush, t: number) {
    for (const cut of [AT.city, AT.face, AT.summon, AT.master, AT.bed, AT.spar])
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
    this.backdrop(c, 'city-burning');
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
      // The old man cannot keep up.
      const speed = (who === 1 ? 34 : 58 + random(i + 11) * 34) * [0.5, 1, 1.5][row];
      const heading = i % 3 ? -1 : 1;
      const start = ((i % 6) + random(i + 1) * 0.5) * (row === 2 ? 210 : 105);
      const x = ((((start + heading * t * speed) % 640) + 640) % 640) - 80;
      const feet = [212, 236, 268][row] + random(i + 3) * [10, 12, 6][row];
      const frame = who * 8 + loop(t + random(i), who === 1 ? 9 : 13, 8);
      const size = row ? 72 : 36;
      const { cutX, cutY } = this.textures.getFrame(
        cutKey(row ? 'townsfolk' : 'townsfolk-far'),
        frame,
      );
      const art = [this.crowdFar, this.image('townsfolk'), this.crowdNear][row];
      c.save();
      c.translate(Math.round(x), Math.round(feet));
      c.scale(heading, 1);
      c.drawImage(art, cutX, cutY, size, size, -size / 2, row ? -66 : -33, size, size);
      c.restore();
    }
  }

  private burning(c: Brush, t: number) {
    // From the burning sky down to the street, past the broken gate we are watching from.
    const down = ease(AT.city, AT.dragon - 0.8, t);
    c.translate(0, Math.round(BAR * (1 - 1.6 * down) * 2) / 2);
    this.city(c, t);
    falloff(c, 118, 150, 60, 380, '#4a3a5c');
    this.crowd(c, t);
    sparks(c, t, 80, 0.3);
    this.still(c, 'gateway', -34, -10 - 12 * down);
    this.still(c, 'rubble', W - 150, H - 50 - 10 * down);
  }

  // ---- The dragon -----------------------------------------------------------

  private flyover(c: Brush, t: number) {
    const at = (time: number) => 478 - 95 * (time - AT.dragon);
    const x = at(t);
    const y = -30 + 8 * Math.sin((t - AT.dragon) * 1.2);
    const breathing = ease(BREATH.from, BREATH.from + 0.4, t) * (1 - ease(BREATH.until, 17.3, t));
    this.shake(c, t, 1.6 * breathing);
    c.translate(0, -10);
    this.city(c, t, 0.3 + 0.1 * breathing);
    // The jet lands this far from the dragon's corner, and what it touches stays alight.
    const strike = { x: JAWS.x - 180, y: 218 };
    for (let lit = BREATH.from + 0.35; lit < BREATH.until && lit < t; lit += 0.38) {
      const burn = Math.round(at(lit) + strike.x);
      glow(c, burn, strike.y, 44, '#ff6a16', 0.4);
      this.sprite(c, 'street-fire', loop(t + lit * 7, 11, 12), burn - 30, strike.y - 42);
    }
    this.crowd(c, t);
    this.sprite(c, 'dragon-fly', played(t, FLIGHT), x, y);
    if (breathing > 0) {
      const mx = x + JAWS.x;
      const my = y + JAWS.y;
      c.save();
      // The jet pours out of the mouth, and its tail falls away when the breath ends.
      const start = my + 162 * ease(BREATH.until, BREATH.until + 0.3, t);
      c.beginPath();
      c.rect(mx - 200, start, 220, my + 162 * ease(BREATH.from, BREATH.from + 0.3, t) - start);
      c.clip();
      this.sprite(c, 'dragonfire', loop(t, 14, 8), mx - 188, my - 2);
      c.restore();
      glow(c, mx, my, 40, '#ff7a1c', 0.6 * breathing);
      glow(c, mx - 140, my + 140, 110, '#ff7a1c', 0.5 * breathing);
    }
    sparks(c, t, 110, -0.5);
  }

  // ---- The adventurer -------------------------------------------------------

  private face(c: Brush, t: number) {
    const u = ease(AT.face, AT.summon, t);
    // A held breath: the tremor grows.
    c.translate(Math.round(Math.sin(t * 23) * u) / 2, 0);
    this.backdrop(c, 'face');
    this.sprite(c, 'face-move', once(t, AT.face, AT.summon, 40), 112, 0);
    glow(c, 0, 150, 240, '#ff6a18', 0.12 + 0.07 * Math.sin(t * 9) * Math.sin(t * 2.3));
    // Wings pass between him and the fire.
    const wing = W + 260 - 900 * ease(20, 21.6, t);
    falloff(c, wing, 100, 260, 60, '#6a5a78');
    this.still(c, 'gateway', -62, -20);
    sparks(c, t, 46, 0.5);
  }

  // ---- On the castle wall ---------------------------------------------------

  /** The dragon's face looks over the wall; most of it stays below. */
  private castle(c: Brush, t: number, wall: number, dragon: () => void) {
    this.backdrop(c, 'city-far');
    haze(c, 90, wall + 40, '#94573c', 0.5);
    sparks(c, t + 40, 30, -0.2);
    dragon();
    haze(c, wall + 26, wall + 70, '#6b3f3a', 0.6);
    this.still(c, 'battlement', -8, wall);
  }

  private bigFace(c: Brush, t: number, y: number, frame: number) {
    const x = FACE_X;
    this.sprite(c, 'dragon-face', frame, x, y);
    for (const eye of [EYES.left, EYES.right])
      glow(c, x + eye, y + EYES.y, 22, '#ff9a2c', 0.45 + 0.15 * Math.sin(t * 5));
  }

  private summon(c: Brush, t: number) {
    // Horns first, then the eyes, in time with the wings that lift it.
    const lift = ease(23.5, 27.3, t);
    const y = 36 + 200 * (1 - lift) + 5 * Math.sin(t * 4.3) * (1 - lift) + 2 * Math.sin(t * 1.7);
    this.castle(c, t, 176, () => this.bigFace(c, t, y, 0));
    const frame = played(t, CASTING);
    const [x, top] = [-46, 54];
    const [px, py] =
      frame < 16 ? [194, 59] : frame < 24 ? [178, 68] : frame < 32 ? [209, 54] : [222, 50];
    const palm = { x: x + px + 13, y: top + py - 9 };
    const lit = SPELL_TRIES.some(([from, until]) => t >= from && t < until);
    const caught = ease(SPELL_TRIES[2][0], SPELL_TRIES[2][0] + 0.6, t);
    if (lit) {
      // Beyond the hand, so the fingers stand out against it.
      falloff(c, palm.x, palm.y, 30, 330, caught ? '#5a5478' : '#8c84a0');
      glow(c, palm.x, palm.y, 30 + 60 * caught, '#1f8cff', 0.6);
      glow(c, palm.x, palm.y, 16 + 12 * caught, '#c8f0ff', 0.8);
      if (caught > 0.5) this.sprite(c, 'palm-spell', loop(t, 12, 8), palm.x - 31, palm.y - 29);
      else this.spark(c, t, palm.x, palm.y, '#5cc4ff');
    }
    this.sprite(c, 'hero-cast', frame, x, top);
    if (lit) glow(c, palm.x - 8, palm.y + 6, 20 + 26 * caught, '#7fd0ff', 0.3);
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
    sparks(c, t, 50, -0.3);
  }

  /** A light too small to be a spell yet. */
  private spark(c: Brush, t: number, x: number, y: number, colour: string) {
    const [px, py] = [Math.round(x), Math.round(y)];
    const r = 3 + loop(t, 12, 3);
    c.fillStyle = colour;
    c.fillRect(px - r, py, r * 2 + 1, 1);
    c.fillRect(px, py - r, 1, r * 2 + 1);
    c.fillStyle = '#eafaff';
    c.fillRect(px - 2, py - 1, 5, 3);
    c.fillRect(px - 1, py - 2, 3, 5);
  }

  // ---- The man in the black hood --------------------------------------------

  private master(c: Brush, t: number) {
    if (t >= AT.hood && t < AT.stare) this.underTheHood(c, t);
    else if (t >= AT.stare && t < AT.staff) this.stare(c, t);
    else this.crown(c, t);
  }

  /** On the dragon's head, between the horns. */
  private crown(c: Brush, t: number) {
    // He gathers speed, so the stop is felt.
    const land = Math.min(1, (t - AT.master) / (AT.landing - AT.master)) ** 1.4;
    const dip = 5 * ease(AT.landing, 33.55, t) * (1 - ease(33.6, 34.3, t));
    const rumble = ease(AT.staff + 0.8, AT.behind, t);
    this.shake(c, t, 2.5 * rumble);
    // The view follows him down out of the sky, and is framed higher once the staff goes up.
    const left = -4;
    const raised = t < AT.staff ? 125 - 170 * land : -12 + 12 * ease(AT.staff, AT.staff + 1, t);
    const top = raised + dip + 1.5 * Math.sin(t * 1.6);
    this.still(c, 'dragon-crown', left, top);
    if (top > 0) {
      // Above the painting its own sky is turned over, so the clouds carry on.
      c.save();
      c.translate(left, Math.round(top));
      c.scale(1, -1);
      c.drawImage(this.image('dragon-crown'), 0, 0, 488, 130, 0, 0, 488, 130);
      c.restore();
    }
    // Fire on the horizon behind him keeps his outline clear.
    glow(c, left + 320, top + 190, 130, '#ff7a30', 0.3);
    sparks(c, t, 36, -0.3);
    const x = left + 144 + Math.round(Math.sin(t * 1.9) * 7 * (1 - land));
    const feet = top + 29 + BOOTS.y;
    const y = feet - BOOTS.y - 184 * (1 - land);
    // His shadow gathers under him as he comes down.
    c.fillStyle = '#07040c';
    c.save();
    c.globalAlpha = 0.7 * land * land;
    for (const [w, dy] of [
      [84, -2],
      [100, -1],
      [92, 0],
      [60, 1],
    ])
      c.fillRect(Math.round(left + 144 + BOOTS.x - w / 2 + 8), Math.round(feet + dy), w, 1);
    c.restore();
    const frame = t < AT.landing ? loop(t, 6, 12) : played(t, VILLAIN);
    const flare = ease(AT.staff + 0.6, AT.staff + 1, t);
    const crystal = flare ? CRYSTAL_RAISED : CRYSTAL;
    const [cx, cy] = [x + crystal.x, y + crystal.y];
    glow(c, cx, cy, 22 + 100 * flare, flare ? '#8a2cff' : '#a14dff', 0.5);
    if (flare) this.sprite(c, 'staff-aura', loop(t, 12, 8), cx - 65, cy - 64);
    this.sprite(c, 'hooded', frame, x, y);
    this.dust(c, t - AT.landing, left + 144 + BOOTS.x, feet);
    sparks(c, t + 7, 20 + Math.round(60 * rumble), -0.3);
  }

  private dust(c: Brush, age: number, x: number, y: number) {
    if (age < 0 || age > 0.8) return;
    c.save();
    c.globalAlpha = 0.8 * (1 - age / 0.8);
    for (let i = 0; i < 26; i++) {
      const way = i % 2 ? 1 : -1;
      const reach = (18 + random(i) * 60) * ease(0, 0.6, age);
      const size = random(i + 5) > 0.6 ? 2 : 1;
      c.fillStyle = i % 3 ? '#6b4a44' : '#a8785a';
      c.fillRect(
        Math.round(x + way * (20 + reach)),
        Math.round(y - random(i + 9) * 14 * Math.sin(Math.min(1, age / 0.8) * Math.PI)),
        size,
        size,
      );
    }
    c.restore();
  }

  private underTheHood(c: Brush, t: number) {
    this.still(c, 'hood');
    this.sprite(c, 'hood-move', once(t, AT.hood, AT.stare, 40), 72, 7);
    const { x, y } = CRYSTAL_CLOSE;
    glow(c, x, y, 150, '#8a2cff', 0.2 + 0.06 * Math.sin(t * 3.1));
    sparks(c, t, 34, -0.4);
  }

  private stare(c: Brush, t: number) {
    this.castle(c, t, 176, () => this.bigFace(c, t, 36 + 2 * Math.sin(t * 1.7), 0));
    this.sprite(c, 'hero-stand', played(t, STANDING), -46, 54);
    sparks(c, t, 50, -0.3);
  }

  private behind(c: Brush, t: number) {
    const u = ease(AT.behind, AT.blast, t);
    this.shake(c, t, 2.5 * u);
    if (t < AT.stand) {
      const y = 20 + 2 * Math.sin(t * 1.7);
      this.castle(c, t, 176, () => {
        this.bigFace(c, t, y, played(t, JAWS_OPEN));
        glow(c, FACE_X + FACE_MOUTH.x, y + FACE_MOUTH.y, 70, '#ff5a12', 0.5 * ease(48, 50.4, t));
      });
      // The staff burns above, out of sight.
      glow(c, FACE_X + FACE_MOUTH.x, 0, 150, '#8a2cff', 0.35);
      this.sprite(c, 'hero-stand', played(t, STANDING), -46, 54);
    } else this.lastStand(c, t);
    this.inhale(c, t, 342, 200, u);
    sparks(c, t, 70, -0.8);
  }

  /** Both of them charging, and him in front of it. */
  private lastStand(c: Brush, t: number) {
    const v = ease(AT.stand, AT.blast, t);
    const x = 176;
    const y = 46 + 1.5 * Math.sin(t * 1.7);
    const [mx, my] = [x + FAR.mouth.x, y + FAR.mouth.y];
    this.castle(c, t, 192, () => {
      glow(c, mx, my - 30, 120 + 90 * v, '#ff5a12', 0.2 + 0.3 * v);
      this.sprite(c, 'dragon-far', played(t, JAWS_OPEN), x, y);
      const [fx, fy] = [x + FAR.skull.x - BOOTS_FAR.x, y + FAR.skull.y - BOOTS_FAR.y];
      glow(c, fx + 10, fy + 4, 40 + 40 * v, '#8a2cff', 0.55);
      this.sprite(c, 'hooded-far', 16 + loop(t, 8, 11), fx, fy);
      this.spark(c, t, fx + 11, fy + 3, '#c86bff');
    });
    glow(c, mx, my, 34 + 30 * v, '#ff2a00', 0.3 + 0.35 * v);
    this.sprite(c, 'hero-stand', played(t, STANDING), -36, 58);
  }

  /** The dragon eats light: every ember in the air is drawn into its mouth. */
  private inhale(c: Brush, t: number, x: number, y: number, u: number) {
    for (let i = 0; i < 60; i++) {
      const p = (t * (0.35 + random(i) * 0.4) + random(i + 3)) % 1;
      const from = 90 + random(i + 7) * 190;
      const angle = random(i + 1) * Math.PI * 2 + p * 0.9;
      const r = from * (1 - p * p);
      const [px, py] = [x + Math.cos(angle) * r, y + Math.sin(angle) * r * 0.7];
      c.save();
      c.globalAlpha = u * Math.min(1, p * 4);
      c.fillStyle = i % 3 ? '#ffb04a' : '#fff0ad';
      c.fillRect(Math.round(px), Math.round(py), p > 0.6 ? 2 : 1, 1);
      c.restore();
    }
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
    // The room falls away from the sunlit bed.
    falloff(c, BED.x + 110, BED.y + 40, 110, 420, '#6a5a72');
    glow(c, BED.x + 100, BED.y + 26, 80, '#ffc870', 0.2 + 0.12 * ease(AT.sit, AT.sit + 3, t));
    this.still(c, 'doorpost', W - 62, 4);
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
    if (t < AT.magic) {
      // Quieter leaves, so the eye stays on the two of them.
      falloff(c, 235, 170, 80, 230, '#8a8078', 'saturation');
      falloff(c, 235, 170, 110, 330, '#7a6a6a');
    }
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
    const jolt = [71.8, 73.3, 74.8].some((hit) => t >= hit && t < hit + 0.12);
    c.translate(jolt ? 1 : 0, 4 - 8 * ease(AT.spar, AT.meditate, t));
    this.backdrop(c, 'train-spar');
    this.sprite(c, 'spar-move', played(t, SPAR), 112, 94);
    this.clash(c, t - 71.8, 247, 130);
    this.clash(c, t - 73.3, 240, 142);
    this.leaves(c, t, 18, '#c9a53f');
  }

  /** Splinters off two wooden swords. */
  private clash(c: Brush, age: number, x: number, y: number) {
    if (age < 0 || age > 0.3) return;
    for (let i = 0; i < 10; i++) {
      const angle = random(i) * Math.PI * 2;
      const r = 4 + 70 * age * (0.4 + random(i + 3));
      c.fillStyle = i % 2 ? '#fff3c4' : '#e0b060';
      c.fillRect(
        Math.round(x + Math.cos(angle) * r),
        Math.round(y + Math.sin(angle) * r + 90 * age * age),
        age < 0.12 ? 2 : 1,
        1,
      );
    }
  }

  private meditate(c: Brush, t: number) {
    c.translate(0, -5 + 9 * ease(AT.meditate, AT.magic, t));
    this.still(c, 'train-meditate');
    this.sprite(c, 'meditate-move', once(t, AT.meditate, AT.magic, 40), 112, 80);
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
    // Rowan's light sways until the boy's own catches.
    this.sprite(c, 'magic-move', played(t, MAGIC), 124, 80);
    glow(c, 256, 144, 70, '#6cc8ff', 0.16 + 0.04 * Math.sin(t * 6));
    glow(c, 318, 162, 46, '#6cc8ff', 0.2 * ease(3.6, 4.4, age));
  }
}
