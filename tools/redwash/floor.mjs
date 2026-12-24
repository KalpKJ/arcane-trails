// Paint the Redwash from its map: firm banks, silt and deep red water. Collision stays in the map.
import { readFileSync } from 'node:fs';
import { Brush, palette, seededRandom } from '../willowbrook/paint.mjs';

const FIRM = 17,
  SILT = 18;
export const redwashMap = () => JSON.parse(readFileSync('public/assets/maps/redwash.tmj', 'utf8'));

const water = palette('1b0810 260c15 34111b 471722 5d1f29 782b32');
const silt = palette('2f1519 401c1f 542628 6b3230 84423b');
const peat = palette('231d22 2e262a 3b3133 4a3e3d 5b4d48 6d5e55');
const grass = palette('4c4636 645b43 7f7353 9a8c67');
const bone = ['#8f8674', '#c9bfa4', '#ece3c8'];
const gore = ['#3c0a10', '#611119', '#8c1c22', '#b5353a'];
const clamp = (v, max) => Math.max(0, Math.min(max, v));

export function floor(map) {
  const { width, height } = map;
  const ground = map.layers.find((l) => l.name === 'Ground').data;
  const c = new Brush(width * 16, height * 16);
  const W = c.width,
    H = c.height;
  const random = seededRandom(9107),
    n = (k) => Math.floor(random() * k);

  // How much land there is around a pixel, read between tile centres and roughened by noise,
  // so a shore is a line of its own and not a row of 16px steps.
  const kind = new Float32Array(width * height),
    soft = new Float32Array(width * height);
  for (let i = 0; i < kind.length; i++) {
    kind[i] = ground[i] === FIRM || ground[i] === SILT ? 1 : 0;
    soft[i] = ground[i] === SILT ? 1 : 0;
  }
  const read = (field, px, py) => {
    const fx = clamp((px - 8) / 16, width - 1.001),
      fy = clamp((py - 8) / 16, height - 1.001);
    const x = Math.floor(fx),
      y = Math.floor(fy),
      ax = fx - x,
      ay = fy - y,
      i = y * width + x;
    return (
      field[i] * (1 - ax) * (1 - ay) +
      field[i + 1] * ax * (1 - ay) +
      (field[i + width] ?? 0) * (1 - ax) * ay +
      (field[i + width + 1] ?? 0) * ax * ay
    );
  };
  const grain = (x, y) =>
    Math.sin(x / 11 + y / 15) * 0.55 +
    Math.sin(y / 6 - x / 19) * 0.35 +
    Math.cos(x / 3.7 + y / 4.6) * 0.2;
  const slow = (x, y) => Math.sin(x / 47 - y / 31) + Math.cos(y / 26 + x / 58) * 0.7;

  const land = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) land[y * W + x] = read(kind, x, y) + grain(x, y) * 0.11;
  const SHORE = 0.46;

  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const at = land[y * W + x],
        lift = grain(x, y);
      if (at < SHORE) {
        const depth = SHORE - at;
        if (depth < 0.035) c.set(x, y, gore[3]);
        else if (depth < 0.1) c.set(x, y, water[5]);
        else {
          // Long slow bands: it is thick, and it is barely moving.
          const band = Math.sin(y / 3.2 + Math.sin(x / 23) * 2.4 + slow(x, y) * 2);
          c.set(
            x,
            y,
            water[
              clamp(Math.round(3.4 - depth * 5 + slow(x, y) * 0.8 + (band > 0.86 ? 1.4 : 0)), 5)
            ],
          );
        }
        continue;
      }
      const wet = read(soft, x, y) + lift * 0.16;
      if (wet > 0.42) {
        const gloss =
          Math.sin(x / 9 + y / 1.9 + slow(x, y) * 4) > 0.965 && Math.sin(x / 6.3 - y / 9) > 0.35;
        c.set(x, y, gloss ? '#96524a' : silt[clamp(2 + Math.round(lift * 1.8), 4)]);
        continue;
      }
      // Banks stand a little proud of the water: a lit lip above, a dark cut below.
      const above = y > 3 ? land[(y - 4) * W + x] : 1,
        below = y < H - 5 ? land[(y + 4) * W + x] : 1;
      let tone = 3 + Math.round(lift * 1.7 + slow(x, y) * 0.35);
      if (above < SHORE) tone += 1;
      if (below < SHORE) tone -= 2;
      if (random() < 0.05) tone -= 1;
      c.set(x, y, peat[clamp(tone, 5)]);
    }

  const firm = (x, y) =>
    x > 4 && y > 4 && x < W - 5 && y < H - 5 && land[y * W + x] > 0.7 && read(soft, x, y) < 0.2;
  const scatter = (count, draw) => {
    for (let i = 0, tries = 0; i < count && tries < count * 40; tries++) {
      const x = n(W),
        y = n(H);
      if (!firm(x, y)) continue;
      i++;
      draw(x, y);
    }
  };
  // Dead grass, in tufts and thickest away from the shore.
  scatter(900, (x, y) => {
    for (let k = 0; k < 4 + n(3); k++) {
      const u = x + n(9) - 4,
        h = 2 + n(4);
      c.rect(u, y - h, 1, h, grass[n(2)]);
      c.set(u + (n(2) ? 1 : -1), y - h, grass[2 + n(2)]);
    }
  });
  scatter(150, (x, y) => {
    c.ellipse(x, y + 1, 3, 2, peat[0]);
    c.ellipse(x, y, 2, 1.5, peat[5]);
  });
  // Something is always dragged this way. Stains first, then what is left in them.
  scatter(80, (x, y) => {
    const a = random() * Math.PI,
      length = 6 + n(26);
    for (let i = 0; i < length; i++) {
      const u = Math.round(x + Math.cos(a) * i + Math.sin(i / 4) * 2),
        v = Math.round(y + Math.sin(a) * i * 0.6);
      if (!firm(u, v)) break;
      c.rect(u, v, 1 + n(3), 1, gore[n(3)]);
      if (n(9) === 0) c.ellipse(u, v, 2 + n(3), 1.5, gore[1]);
    }
  });
  scatter(34, (x, y) => {
    const long = 3 + n(6),
      rise = n(4);
    c.line(x, y + 1, x + long, y + 1 - rise, peat[0]);
    c.line(x, y, x + long, y - rise, bone[n(2)]);
    c.rect(x - 1, y - 1, 2, 2, bone[1 + n(2)]);
    if (n(3) === 0) c.rect(x + long, y - rise - 1, 2, 2, bone[1]);
  });
  // A few whole rib cages, trodden flat.
  scatter(9, (x, y) => {
    c.line(x - 7, y, x + 7, y - 1, bone[0]);
    for (let k = -6; k <= 6; k += 3) {
      c.line(x + k, y - 1, x + k + 2, y - 6 + Math.abs(k) / 2, bone[1]);
      c.line(x + k, y + 1, x + k + 2, y + 5 - Math.abs(k) / 2, bone[0]);
    }
  });
  // The roots run under all of it, and show where the ground is thin. No light left in them.
  for (let i = 0; i < 46; i++) {
    let x = n(W),
      y = n(H),
      a = random() * Math.PI * 2;
    for (let k = 0; k < 120; k++) {
      a += (random() - 0.5) * 0.36;
      x += Math.cos(a);
      y += Math.sin(a) * 0.8;
      const u = Math.round(x),
        v = Math.round(y);
      if (u < 2 || v < 2 || u >= W - 2 || v >= H - 2 || land[v * W + u] < 0.4) continue;
      c.rect(u, v, k < 70 ? 3 : 2, 2, '#1f1319');
      c.rect(u, v, k < 70 ? 2 : 1, 1, n(6) ? '#4d3238' : '#7a474a');
    }
  }
  // The Steps, inside the old arch: down out of the light, with a little of another one below.
  const door = 31.5 * 16;
  for (let i = 0; i < 9; i++) {
    const y = 66 - i * 4,
      half = 17 - i;
    const tone = [
      '#6f6a70',
      '#625d66',
      '#54505c',
      '#464352',
      '#393747',
      '#2d2c3b',
      '#22222f',
      '#181924',
      '#10121a',
    ][i];
    c.rect(door - half, y, half * 2, 4, tone);
    c.rect(door - half, y, half * 2, 1, i < 6 ? '#8a838a' : '#3d4a55');
    c.rect(door - half, y + 3, half * 2, 1, '#120d14');
    if (i > 2)
      for (let k = 0; k < 3; k++) c.set(door - half + n(half * 2), y + 1 + n(2), gore[1 + n(2)]);
  }
  c.rect(door - 7, 30, 14, 4, '#0a1416');
  c.rect(door - 4, 31, 8, 2, '#1f5a55');
  c.rect(door - 1, 31, 2, 1, '#6fe6cf');
  return c;
}
