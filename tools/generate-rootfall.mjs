// Rootfall pixel art. Keep the existing hand-drawn Howl poses as the base layer.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';
const path = 'public/assets/sprites/';
const ink = '#19142b',
  pink = '#fc74df',
  white = '#fff7da';
const rand = seededRandom(918);
const c = new PixelCanvas(160, 112);
function stroke(canvas, points, col, width = 1) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [u, v] = points[i];
    const n = Math.max(1, Math.abs(x - u), Math.abs(y - v));
    for (let j = 0; j <= n; j++)
      canvas.rect(
        Math.round(x + ((u - x) * j) / n),
        Math.round(y + ((v - y) * j) / n),
        width,
        width,
        col,
      );
  }
}
function root(points, radius) {
  const steps = [];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [u, v] = points[i];
    const n = Math.max(Math.abs(x - u), Math.abs(y - v));
    for (let j = 0; j < n; j++)
      steps.push([Math.round(x + ((u - x) * j) / n), Math.round(y + ((v - y) * j) / n)]);
  }
  for (const [layer, col] of [
    [0, ink],
    [2, '#472139'],
    [3, '#673441'],
    [5, '#995245'],
  ]) {
    steps.forEach(([x, y], i) => {
      const r = Math.round(radius * (1 - (0.89 * i) / steps.length)) - layer;
      if (r > 0) c.ellipse(x - layer / 2, y - layer / 2, r, r, col);
    });
  }
  for (let i = 0; i < steps.length; i++) {
    const [x, y] = steps[i],
      r = Math.round(radius * (1 - (0.89 * i) / steps.length));
    if (i % 11 < 9) c.rect(x - Math.round(r / 2), y - Math.round(r / 2), 2, 2, '#d38c56');
    if (r > 3) c.rect(x + Math.round(r / 3 + Math.sin(i / 5)), y, 2, 2, '#372035');
  }
}
c.ellipse(80, 97, 66, 12, '#15152986');
for (const s of [-1, 1]) {
  root(
    [
      [80, 89],
      [80 + 24 * s, 81],
      [80 + 47 * s, 96],
      [80 + 65 * s, 96],
      [80 + 78 * s, 103],
    ],
    11,
  );
  root(
    [
      [80, 92],
      [80 + 11 * s, 99],
      [80 + 22 * s, 100],
      [80 + 37 * s, 110],
    ],
    9,
  );
  root(
    [
      [80, 86],
      [80 + 8 * s, 76],
      [80 + 11 * s, 62],
    ],
    12,
  );
}
c.ellipse(80, 83, 17, 6, ink);
c.ellipse(80, 83, 12, 4, '#882880');
c.ellipse(80, 83, 7, 2, pink);
c.save(path + 'root-stump.png');
for (const s of [-1, 1]) {
  const twig = (x, y) => [80 + x * s, y];
  root([twig(18, 89), twig(45, 70), twig(48, 47), twig(63, 31), twig(61, 16)], 10);
  root([twig(45, 66), twig(64, 64), twig(72, 52)], 6);
  root([twig(13, 87), twig(26, 61), twig(15, 39), twig(30, 21), twig(31, 8)], 12);
  stroke(c, [twig(11, 87), twig(24, 60), twig(14, 39), twig(27, 24)], '#58e4d3', 2);
}
root(
  [
    [81, 88],
    [76, 64],
    [87, 46],
    [78, 27],
    [85, 5],
  ],
  15,
);
root(
  [
    [79, 90],
    [67, 76],
    [72, 60],
    [95, 47],
    [110, 27],
  ],
  9,
);
stroke(
  c,
  [
    [78, 88],
    [70, 76],
    [75, 60],
    [88, 52],
    [92, 47],
  ],
  '#76ffdf',
  2,
);
for (let i = 0; i < 28; i++)
  c.rect(36 + Math.floor(rand() * 90), 20 + Math.floor(rand() * 60), 2, 2, '#bcffe1');
c.save(path + 'root-crown.png');
const wolf = new PixelCanvas(256, 64);
wolf.png = PNG.sync.read(readFileSync(path + 'ashen-howl.png'));
for (const [i, dy] of [0, -1, 7, 0].entries()) {
  const x = i * 64;
  const vein = (points, col, w = 1) =>
    stroke(
      wolf,
      points.map(([a, b]) => [x + a, b + dy]),
      col,
      w,
    );
  for (const [a, b] of [
    [20, 17],
    [27, 13],
    [34, 10],
    [41, 13],
  ]) {
    const spike = [
      [a, b + 4],
      [a - 6, b - 1],
      [a - 9, b - 9],
    ];
    vein(spike, ink, 5);
    vein(spike, '#573464', 3);
    vein(spike, pink);
    vein(
      [
        [a - 4, b],
        [a - 2, b - 6],
      ],
      ink,
      3,
    );
    vein(
      [
        [a - 4, b],
        [a - 2, b - 6],
      ],
      '#b779d4',
    );
  }
  vein(
    [
      [35, 13],
      [31, 21],
      [34, 27],
      [29, 35],
      [26, 32],
      [25, 40],
    ],
    '#552045',
    3,
  );
  vein(
    [
      [36, 13],
      [32, 21],
      [35, 27],
      [30, 35],
      [27, 32],
      [26, 40],
    ],
    pink,
  );
  vein(
    [
      [47, 15],
      [52, 17],
    ],
    '#661242',
    3,
  );
  vein(
    [
      [49, 16],
      [53, 17],
    ],
    pink,
    2,
  );
  vein(
    [
      [51, 17],
      [53, 17],
    ],
    white,
  );
  vein(
    [
      [52, 23],
      [53, 28],
      [54, 23],
    ],
    white,
  );
}
wolf.save(path + 'rootbound-howl.png');
