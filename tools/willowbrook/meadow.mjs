// Paint a continuous meadow from the authored ground layer. No tile or collider is rewritten.
import { readFileSync } from 'node:fs';
import { Brush, seededRandom, palette } from './paint.mjs';

/** Footpaths between cottage thresholds and the nearest main road, as [x, y, half width]. */
const FOOTPATHS = [
  [
    [152, 240],
    [152, 257],
    [184, 270],
    [218, 285],
    [240, 320],
    [290, 343],
    [324, 348],
  ],
  [
    [776, 208],
    [776, 227],
    [753, 249],
    [702, 267],
    [673, 304],
    [675, 354],
  ],
  [
    [776, 544],
    [776, 568],
    [744, 579],
    [686, 575],
    [635, 552],
    [591, 522],
    [557, 475],
    [545, 443],
  ],
  [
    [458, 532],
    [418, 546],
    [356, 543],
    [331, 539],
    [306, 535],
  ],
  [
    [310, 535],
    [317, 489],
    [345, 465],
    [361, 440],
  ],
];

/** The way up from the village. It wanders exactly as the one in the dead glade does. */
const CLIMB = Array.from({ length: 33 }, (_, i) => {
  const y = 424 - i * 8;
  return [320 + 22 * Math.sin((416 - y) / 48), y, Math.min(16, 3 + (y - 164) / 5)];
});

/** Counts of brushstrokes were judged by eye on a field this size. */
const FIELD = 896 * 672;

export function meadow(map, trails = FOOTPATHS) {
  const { width, height } = map;
  const data = map.layers.find((l) => l.name === 'Ground').data;
  const tile = (x, y) => data[y * width + x];
  const random = seededRandom(528);
  const n = (k) => Math.floor(random() * k);
  const c = new Brush(width * 16, height * 16);
  const area = (c.width * c.height) / FIELD;
  const grass = palette('40804d 498b4c 54934b 609e4d 70ac50 7bb452 8ebe56');
  const dirt = palette('a0744a b88452 c9935b d69f63 e0af6f ecbe7d');
  const stones = palette('897167 998279 ab9180 b69984 b49d8d c1a68e cab195');
  const blossoms = palette('fff4cb f79280 fff9d7 ffd852 cdb2ff');
  const fountain = map.layers
    .find((l) => l.name === 'Objects')
    .objects.find((o) => o.name === 'spring');
  const fx = fountain ? fountain.x + fountain.width / 2 : 0,
    fy = fountain ? fountain.y + fountain.height / 2 : 0;
  const field = (x, y) =>
    Math.sin(x / 36 + y / 45) +
    Math.sin(y / 23 - x / 39) * 0.82 +
    Math.cos(x / 13 + y / 17) * 0.48 +
    Math.sin(x / 9 - y / 12) * 0.19;
  const shade = (x, y) => Math.min(5, Math.max(1, Math.round(3.35 + field(x, y) * 0.75)));
  // Overlapping grassy islands with broken edges in place of a repeating tile.
  c.rect(0, 0, c.width, c.height, grass[3]);
  for (let i = 0; i < 57000 * area; i++) {
    const x = n(c.width),
      y = n(c.height),
      k = shade(x, y);
    c.ellipse(x, y, 3 + n(10), 2 + n(5), grass[k + (n(4) === 0 ? n(3) - 1 : 0)]);
  }
  for (let i = 0; i < 32500 * area; i++) {
    const x = n(c.width),
      y = n(c.height),
      k = shade(x, y);
    c.rect(x, y, 1 + n(4), 1, grass[k + n(3) - 1]);
    if (i % 5 === 0) {
      c.rect(x + 2, y - 1, 2, 1, grass[k + 1]);
      c.rect(x - 1, y - 2, 1, 2, grass[k + 1]);
    }
  }
  // Let the shoulder wander continuously along each path. The centre stays light and worn.
  const road = (x, y) => x >= 0 && x < width && y >= 0 && y < height && tile(x, y) === 3;
  const worn = new Brush(c.width, c.height);
  for (const points of trails) {
    for (let i = 1; i < points.length; i++) {
      const [x, y, p = 9] = points[i - 1],
        [u, v, q = 9] = points[i];
      const length = Math.ceil(Math.hypot(x - u, y - v));
      for (let step = 0; step <= length; step++) {
        const a = step / length;
        const r = p + (q - p) * a;
        worn.ellipse(x + (u - x) * a, y + (v - y) * a, r, r - 1, '#ffffff');
      }
    }
  }
  const onRoad = (x, y) =>
    road(Math.floor(x / 16), Math.floor(y / 16)) ||
    (x >= 0 &&
      x < c.width &&
      y >= 0 &&
      y < c.height &&
      worn.png.data[(y * c.width + x) * 4] === 255);
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const u = x + Math.round(2 * Math.sin(y / 11) + 1.7 * Math.cos(y / 6)),
        v = y + Math.round(2 * Math.cos(x / 19) + Math.sin(x / 6));
      const a = u + n(3) - 1,
        b = v + n(3) - 1;
      if (!onRoad(a, b)) continue;
      let d = 0;
      for (const step of [2, 4, 8])
        if (
          onRoad(a - step, b) &&
          onRoad(a + step, b) &&
          onRoad(a, b - step) &&
          onRoad(a, b + step)
        )
          d++;
      const tone = Math.floor(d * 0.8 + 1.9 + 0.52 * field(x * 2, y * 2) + random() * 0.6);
      c.set(x, y, dirt[Math.min(5, Math.max(0, tone))]);
      if (d === 0 && n(4) === 0) c.rect(x - 1, y, 2, 1, grass[2 + n(3)]);
    }
  for (let i = 0; i < 42000 * area; i++) {
    const x = n(c.width),
      y = n(c.height);
    if (!onRoad(x, y)) continue;
    const w = 1 + n(4);
    if (!onRoad(x + 3, y) || !onRoad(x - 3, y) || !onRoad(x, y + 3) || !onRoad(x, y - 3)) {
      if (n(4) === 0) c.rect(x, y, 2, 2, grass[2 + n(3)]);
    } else {
      c.rect(x, y, w, 1, dirt[2 + n(4)]);
      if (n(13) === 0) {
        c.rect(x, y, 3 + w, 2, dirt[1]);
        c.rect(x + 1, y - 1, w + 1, 2, '#f5d192');
      }
    }
  }
  // Staggered limestone setts and a compass inlay around the spring.
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = i * 16,
        y = j * 16;
      if (tile(i, j) === 9) {
        const edge =
          tile(i - 1, j) !== 9 ||
          tile(i + 1, j) !== 9 ||
          tile(i, j + 1) !== 9 ||
          tile(i, j - 1) !== 9;
        for (let dy = 0; dy < 16; dy++)
          for (let dx = 0; dx < 16; dx++) {
            const a = x + dx,
              b = y + dy;
            const row = Math.floor(b / 8),
              col = Math.floor((a + (row % 2) * 6) / 12);
            const k =
              2 + Math.floor(1.5 + 1.25 * Math.sin(col * 51 + row * 45) + 0.28 * field(a, b));
            const u = (a + (row % 2) * 6) % 12,
              v = b % 8;
            const rim =
              edge &&
              ((dx === 0 && tile(i - 1, j) !== 9) ||
                (dx === 15 && tile(i + 1, j) !== 9) ||
                (dy === 0 && tile(i, j - 1) !== 9) ||
                (dy === 15 && tile(i, j + 1) !== 9));
            let colour = rim
              ? '#645654'
              : v === 7 || u === 11 || (u === 0 && v === 0)
                ? stones[edge ? 0 : 1]
                : stones[
                    Math.max(
                      0,
                      Math.min(
                        6,
                        k + (v === 0 || u === 0 ? 1 : 0) - (edge ? 1 : 0) - (n(26) === 0 ? 1 : 0),
                      ),
                    )
                  ];
            if (
              edge &&
              ((dy === 2 && tile(i, j - 1) !== 9) ||
                (dy === 13 && tile(i, j + 1) !== 9) ||
                (dx === 2 && tile(i - 1, j) !== 9) ||
                (dx === 13 && tile(i + 1, j) !== 9))
            )
              colour = '#e8bb7d';
            const r = Math.hypot(a - fx, (b - fy) * 1.3);
            if (Math.abs(r - 70) < 1 || Math.abs(r - 63) < 1) colour = '#83605a';
            else if (r > 63 && r < 70) colour = n(5) ? '#deae68' : '#c78e50';
            c.set(a, b, colour);
          }
      }
      if (tile(i, j) === 2 && !onRoad(x + 8, y + 8)) {
        for (let j = 0; j < 5; j++) {
          const u = x + 2 + n(12),
            v = y + 2 + n(12);
          c.rect(u - 1, v + 1, 4, 2, '#478143');
          c.rect(u, v, 1, 3, '#285f40');
          c.flower(u, v, blossoms[n(blossoms.length)]);
        }
      }
    }
  if (!fountain) return c;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      x = fx + Math.round(67 * Math.cos(a)),
      y = fy + Math.round(51 * Math.sin(a));
    for (let r = 8; r > 0; r--) {
      const color = r === 8 ? '#72504b' : r > 5 ? '#efc571' : r > 2 ? '#537576' : '#9ed6b8';
      c.line(x - r, y, x, y - r, color);
      c.line(x, y - r, x + r, y, color);
      c.line(x + r, y, x, y + r, color);
      c.line(x, y + r, x - r, y, color);
    }
  }
  return c;
}
export const villageMap = () =>
  JSON.parse(readFileSync('public/assets/maps/willowbrook.tmj', 'utf8'));
export const glade = (map) => meadow(map, [CLIMB]);
export const gladeMap = () =>
  JSON.parse(readFileSync('public/assets/maps/ashen-glade.tmj', 'utf8'));
