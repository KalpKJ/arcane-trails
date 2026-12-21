// Paint the forest floor from the authored map. No tile or collider is rewritten.
import { readFileSync } from 'node:fs';
import { Brush, palette, seededRandom } from '../willowbrook/paint.mjs';

const GRASS_FLOWER = 2,
  PATH = 3,
  WATER = 4,
  CROWN = 25;

export const woodsMap = () =>
  JSON.parse(readFileSync('public/assets/maps/whispering-woods.tmj', 'utf8'));

/**
 * The trail as one smooth line. The map lays it in 16px steps, which is what made it read as a
 * staircase; its tiles are not solid, so the painted trail is free to cut the corners.
 */
export function trailLine(map) {
  const { width, height } = map;
  const data = map.layers.find((l) => l.name === 'Ground').data;
  const mid = [];
  for (let x = 0; x < width; x++) {
    const rows = [];
    // The camp has two path tiles of its own, well below the road.
    for (let y = 0; y < 28 && y < height; y++) if (data[y * width + x] === PATH) rows.push(y);
    mid.push(rows.length ? (rows.reduce((a, b) => a + b) / rows.length + 0.5) * 16 : mid.at(-1));
  }
  const at = (i) => mid[Math.max(0, Math.min(width - 1, i))];
  // The painters ask for every pixel of a column in turn, and the answer is the same for all.
  const known = new Map();
  return (px) => {
    if (known.has(px)) return known.get(px);
    let sum = 0,
      weight = 0;
    for (let i = -5; i <= 5; i++) {
      const col = Math.floor(px / 16) + i;
      const w = Math.exp(-(((px - (col * 16 + 8)) / 34) ** 2));
      sum += at(col) * w;
      weight += w;
    }
    known.set(px, sum / weight);
    return sum / weight;
  };
}

export function floor(map) {
  const { width, height } = map;
  const layer = (name) => map.layers.find((l) => l.name === name);
  const data = layer('Ground').data,
    walls = layer('Obstacles').data;
  const random = seededRandom(1141);
  const n = (k) => Math.floor(random() * k);
  const c = new Brush(width * 16, height * 16);
  const W = c.width,
    H = c.height;
  const moss = palette('234a45 2b5749 34654f 3f7455 4d845c 609566 7aaa74');
  const dirt = palette('5d4a48 715950 866a58 9b7d63 ae9070 c4a883');
  const water = palette('183a52 1e4d63 276678 34818a 55a5a0');

  const field = (x, y) =>
    Math.sin(x / 41 + y / 53) +
    Math.sin(y / 27 - x / 47) * 0.8 +
    Math.cos(x / 14 + y / 19) * 0.45 +
    Math.sin(x / 9 - y / 11) * 0.2;

  // Shade gathers under the crowns, so the clearings read as clearings.
  const canopy = new Float32Array(W * H);
  const trunks = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (walls[y * width + x] !== CROWN) continue;
      const cx = x * 16 + 20,
        cy = y * 16 + 46;
      trunks.push([x * 16 + 16, y * 16 + 48]);
      for (let v = Math.max(0, cy - 42); v < Math.min(H, cy + 42); v++)
        for (let u = Math.max(0, cx - 54); u < Math.min(W, cx + 54); u++) {
          const d = Math.hypot((u - cx) / 54, (v - cy) / 42);
          if (d < 1) canopy[v * W + u] = Math.max(canopy[v * W + u], 1 - d);
        }
    }
  const shade = (x, y) => {
    const cover = x >= 0 && y >= 0 && x < W && y < H ? canopy[y * W + x] : 0;
    return Math.max(0, Math.min(5, Math.round(3.5 + field(x, y) * 0.55 - cover * 2.6)));
  };
  c.rect(0, 0, W, H, moss[3]);
  for (let i = 0; i < 56000; i++) {
    const x = n(W),
      y = n(H);
    c.ellipse(x, y, 3 + n(9), 2 + n(4), moss[shade(x, y)]);
  }
  for (let i = 0; i < 25000; i++) {
    const x = n(W),
      y = n(H),
      k = shade(x, y);
    c.rect(x, y, 2 + n(4), 1, moss[Math.max(0, Math.min(6, k + n(3) - 1))]);
    if (i % 6 === 0) c.rect(x + 1, y - 2, 1, 2, moss[Math.min(6, k + 1)]);
  }
  // Fallen needles and leaves collect at the foot of the trees.
  for (const [x, y] of trunks)
    for (let i = 0; i < 13; i++) {
      const a = random() * Math.PI * 2,
        r = 8 + n(25);
      const u = Math.round(x + Math.cos(a) * r),
        v = Math.round(y + 2 + Math.sin(a) * r * 0.5);
      c.rect(u, v, 2, 1, ['#6d5a49', '#857052', '#4b4a45'][n(3)]);
    }

  // --- Trail -----------------------------------------------------------------------------------
  const line = trailLine(map);
  const camp = layer('Objects').objects.find((o) => o.name === 'herbalist-camp');
  const cx = camp.x + camp.width / 2,
    cy = camp.y + camp.height / 2;
  // A narrower path worn from the road, past the crates and down to the cave.
  const spur = [
    [846, line(846)],
    [868, 364],
    [874, 420],
    [868, 474],
    [846, 512],
    [cx - 8, cy + 8],
    [cx + 6, cy + 34],
    [cx, cy + 60],
  ];
  const nearSpur = (x, y) => {
    let best = 99;
    if (x < 740) return best;
    for (let i = 1; i < spur.length; i++) {
      const [ax, ay] = spur[i - 1],
        [bx, by] = spur[i];
      const t = Math.max(
        0,
        Math.min(
          1,
          ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2),
        ),
      );
      best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t));
    }
    return best;
  };
  // Depth into the trail in pixels: positive on it, negative off it.
  const wear = (x, y) => {
    const wobble = 1.6 * Math.sin(x / 13 + y / 21) + 1.3 * Math.sin(x / 5.5 - y / 8);
    // East of the turning nobody walks any more, and the wood has nearly closed it.
    const lost = Math.max(0, (x - 872) / 5);
    const road = 14 - Math.abs(y - line(x)) - lost;
    const clearing = 17 - Math.hypot((x - cx) * 0.55, y - cy);
    return Math.max(road, 8 - nearSpur(x, y), clearing) + wobble;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = wear(x, y) + random() * 2.2 - 1.1;
      if (d <= 0) continue;
      const cover = canopy[y * W + x];
      const tone = Math.min(4, d / 3.4) + 0.4 * field(x * 2, y * 2) - cover * 1.1 + random() * 0.5;
      c.set(x, y, dirt[Math.max(0, Math.min(5, Math.floor(tone)))]);
    }
  for (let i = 0; i < 33000; i++) {
    const x = n(W),
      y = n(H),
      d = wear(x, y);
    if (d <= 0) continue;
    if (d < 4) {
      // Moss reaches in from both shoulders.
      if (n(3) === 0) c.rect(x, y, 2 + n(3), 1 + n(2), moss[1 + n(3)]);
    } else if (n(5) === 0) {
      c.rect(x, y, 2 + n(4), 1, dirt[1 + n(4)]);
      if (n(9) === 0) {
        c.rect(x, y + 1, 4, 1, dirt[0]);
        c.rect(x, y, 3, 1, dirt[5]);
      }
    }
  }
  // --- Pond ------------------------------------------------------------------------------------
  // Blur the tile mask and cut it a little low: the shore curves, and the water still covers
  // every solid tile so nobody walks into a wall they cannot see.
  const X0 = 560,
    Y0 = 48,
    PW = 288,
    PH = 224;
  let blur = new Float32Array(PW * PH);
  for (let y = 0; y < PH; y++)
    for (let x = 0; x < PW; x++) {
      const i = Math.floor((x + X0) / 16),
        j = Math.floor((y + Y0) / 16);
      blur[y * PW + x] = data[j * width + i] === WATER ? 1 : 0;
    }
  for (const [ux, uy] of [
    [1, 0],
    [0, 1],
    [1, 0],
    [0, 1],
  ]) {
    const next = new Float32Array(PW * PH);
    for (let y = 9; y < PH - 9; y++)
      for (let x = 9; x < PW - 9; x++) {
        let sum = 0;
        for (let k = -9; k <= 9; k++) sum += blur[(y + uy * k) * PW + x + ux * k];
        next[y * PW + x] = sum / 19;
      }
    blur = next;
  }
  const depth = (x, y) => {
    const u = x - X0,
      v = y - Y0;
    if (u < 0 || v < 0 || u >= PW || v >= PH) return -1;
    return blur[v * PW + u] - 0.4 + 0.03 * Math.sin(x / 8 + y / 13) + 0.022 * Math.cos(y / 5);
  };
  for (let y = Y0; y < Y0 + PH; y++)
    for (let x = X0; x < X0 + PW; x++) {
      const d = depth(x, y);
      if (d < -0.16) continue;
      if (d < 0) {
        // Wet earth, broken by moss on the outer edge.
        if (d < -0.1 && n(2)) continue;
        c.set(x, y, dirt[d < -0.05 ? 1 : 0]);
        continue;
      }
      // The north bank stands over the water: a lip, then its shadow.
      const lip = depth(x, y - 4) < 0,
        under = depth(x, y - 13) < 0;
      const k = under ? 0 : d > 0.52 ? 1 : d > 0.3 ? 2 : d > 0.09 ? 3 : 4;
      c.set(x, y, lip ? '#3d3440' : water[k]);
    }
  // Short held ripples, more of them where the light reaches.
  for (let i = 0; i < 190; i++) {
    const x = X0 + n(PW),
      y = Y0 + n(PH),
      d = depth(x, y);
    if (d < 0.12 || depth(x + 9, y) < 0.12 || depth(x, y - 15) < 0) continue;
    c.rect(x, y, 3 + n(7), 1, water[d > 0.52 ? 2 : d > 0.3 ? 3 : 4]);
  }
  for (const [x, y, r] of [
    [648, 156, 6],
    [660, 163, 4],
    [724, 212, 6],
    [752, 140, 5],
    [741, 148, 4],
    [690, 118, 5],
  ]) {
    c.ellipse(x, y + 1, r, r * 0.55, '#143044');
    c.ellipse(x, y, r, r * 0.55, '#3f7f5a');
    c.ellipse(x - 1, y - 1, r - 2, r * 0.3, '#74ab6c');
    c.rect(x, y - 1, r, 1, water[1]);
    if (r === 6) c.flower(x - 3, y - 2, '#d6f3ea');
  }

  // --- Small growth, where the map asked for flowers -------------------------------------------
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      if (data[j * width + i] !== GRASS_FLOWER || walls[j * width + i]) continue;
      const x = i * 16 + 4 + n(8),
        y = j * 16 + 5 + n(8);
      if (wear(x, y) > -3) continue;
      const glowing = n(4) === 0;
      for (let k = 0; k < 3; k++) {
        const u = x + k * 5 - 5 + n(2),
          v = y + n(5);
        if (glowing) {
          // The few bright things on the floor belong to magic.
          c.rect(u, v, 1, 3, '#b9cfc2');
          c.rect(u - 1, v - 1, 3, 1, '#5fc4b7');
          c.set(u, v - 2, '#c8fff0');
        } else {
          c.rect(u, v, 1, 4, moss[1]);
          c.flower(u, v - 1, ['#9aa7c9', '#c9cbe0', '#8892bd'][n(3)]);
        }
      }
    }

  // --- What Elin left: a cold fire and a bedroll, both flat enough to walk over ----------------
  const fx = cx - 30,
    fy = cy + 22;
  c.ellipse(fx, fy + 1, 10, 6, '#3a3236');
  c.ellipse(fx, fy, 7, 4, '#55494a');
  c.line(fx - 5, fy + 1, fx + 4, fy - 2, '#251f27', 2);
  c.line(fx - 3, fy - 3, fx + 5, fy + 1, '#37292a', 2);
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    const u = Math.round(fx + Math.cos(a) * 10),
      v = Math.round(fy + Math.sin(a) * 6);
    c.rect(u - 2, v - 1, 4, 3, '#4b4d5c');
    c.rect(u - 2, v - 2, 3, 2, '#8a90a0');
  }
  const bx = Math.round(cx - 72),
    by = Math.round(cy - 10);
  c.ellipse(bx + 9, by + 27, 11, 3, moss[0]);
  c.box(bx, by, 15, 27, '#86525a');
  c.rect(bx + 1, by + 1, 13, 7, '#c9b795');
  c.rect(bx + 3, by + 2, 9, 4, '#efe3c6');
  c.rect(bx + 1, by + 8, 13, 3, '#b87a6c');
  c.rect(bx + 1, by + 11, 13, 1, '#5d3a48');
  for (const y of [15, 21]) c.rect(bx + 1, by + y, 13, 2, '#c39a62');
  c.rect(bx + 12, by + 12, 2, 14, '#6a4150');
  return c;
}
