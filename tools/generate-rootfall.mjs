// The curse on the Ashen Howl. The roots themselves come from build-whisperroot.py. Keep the existing hand-drawn Howl poses as the base layer.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { PixelCanvas } from './lib/pixel-canvas.mjs';
const path = 'public/assets/sprites/';
const ink = '#19142b',
  pink = '#fc74df',
  white = '#fff7da';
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
