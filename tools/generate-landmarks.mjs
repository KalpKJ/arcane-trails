// Original Willowbrook pixel art, in design pixels. Props anchor on their lower edge.
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';
import { grid, ObjectLayer, T, writeMap } from './lib/tiled.mjs';
const rand = seededRandom(751),
  pick = (n) => Math.floor(rand() * n);
const ink = '#251e30',
  wood = '#603831',
  bark = '#915035',
  oak = '#be7741',
  gold = '#ffce69',
  cream = '#fff4c1';
const stone = ['#423c51', '#68607a', '#88819a', '#b4adad', '#e0d5bd'];
let c;
const r = (...args) => c.rect(...args),
  e = (...args) => c.ellipse(...args);
const save = (name) => c.save('public/assets/sprites/' + name + '.png');
function plank(x, y, w, h) {
  r(x, y, w, h, ink);
  r(x + 1, y + 1, w - 2, h - 2, wood);
  r(x + 1, y + 1, w - 3, h - 4, bark);
  r(x + 1, y + 1, w - 3, 1, oak);
  for (let i = 0; i < (w * h) / 38; i++) r(x + 1 + pick(w - 4), y + 2 + pick(h - 4), 2, 1, wood);
}
function basin(x, y, w, h, depth) {
  for (let i = depth; i >= 0; i--)
    e(x, y + i, w, h, i === depth ? ink : stone[i > depth - 3 ? 0 : 1]);
  for (let a = -w + 2; a < w; a += 9) {
    const top = y + Math.round(h * Math.sqrt(1 - (a / w) ** 2));
    r(x + a, top, 1, depth - 1, stone[0]);
    r(x + a + 1, top, 1, depth - 3, stone[2]);
  }
  for (const [i, col] of [ink, stone[4], stone[3], stone[1], ink].entries())
    e(x, y, w - i, h - i, col);
  for (let i = 0; i < 16; i++) {
    const t = (i * Math.PI) / 8;
    r(Math.round(x + (w - 2) * Math.cos(t)), Math.round(y + (h - 2) * Math.sin(t)), 2, 1, stone[1]);
  }
}
c = new PixelCanvas(72, 72);
e(36, 52, 36, 20, '#201d3455');
basin(36, 46, 33, 17, 7);
e(36, 47, 29, 12, '#22779b');
e(36, 49, 28, 10, '#48bfc4');
for (let i = 0; i < 70; i++)
  e(12 + pick(48), 44 + pick(11), 1 + pick(3), 0.8, ['#9bf6e6', '#329cb1'][pick(2)]);
for (const [y, w, h] of [
  [47, 10, 4],
  [43, 7, 4],
  [38, 5, 8],
  [31, 8, 3],
]) {
  e(36, y, w, 3, ink);
  r(36 - w + 1, y - h, w * 2 - 2, h, stone[1]);
  r(37 - w, y - h, w, h, stone[3]);
  r(38 - w, y - h, 2, h, stone[4]);
  e(36, y - h, w, 2, stone[2]);
}
basin(36, 22, 17, 8, 5);
e(36, 22, 13, 4, '#65e5e5');
for (const side of [-1, 1]) {
  for (let i = 0; i < 16; i++) {
    const x = 36 + side * i,
      y = 21 - i + Math.floor((i * i) / 14);
    r(x, y, 2, 3, '#3cadd0');
    r(x, y, 1, 1, '#ebffff');
  }
  for (let i = 0; i < 26; i++) {
    const x = 36 + side * (15 + Math.round(Math.sqrt(i) * 1.6));
    r(x, 23 + i, 3, 1, '#47b1d1');
    r(x + 1, 23 + i, 1, 1, '#d6ffff');
  }
  e(37 + side * 23, 49, 5, 2, '#b6ffff');
}
e(36, 17, 4, 6, '#38abd3');
e(35, 15, 2, 4, '#ceffff');
save('spring');
c = new PixelCanvas(112, 38);
plank(0, 6, 112, 32);
r(3, 8, 106, 25, '#48242b');
for (let i = 0; i < 360; i++) r(4 + pick(103), 9 + pick(22), 2, 1, [wood, bark][pick(2)]);
for (let j = 0; j < 2; j++)
  for (let i = 0; i < 9; i++) {
    const x = 9 + 12 * i,
      y = 17 + j * 12 - pick(3);
    e(x, y + 2, 6, 2, '#331f24');
    for (let k = -1; k <= 1; k++) {
      const a = x + k * 3,
        b = y - 4 + pick(4);
      e(a, b, 3, 4, '#194437');
      e(a, b - 1, 2, 3, j ? '#6eb657' : '#87ad44');
      r(a - 1, b - 4, 2, 2, '#cae670');
      if (!k || pick(4) === 0) {
        r(a, b - 7, 2, 5, j ? '#e4a5f8' : '#ffd363');
        r(a, b - 7, 2, 2, cream);
      }
    }
  }
save('herbs');
c = new PixelCanvas(88, 68);
for (let x = 4; x < 84; x += 8) plank(x, 23, 8, 45);
plank(3, 60, 82, 8);
plank(2, 24, 84, 8);
for (let i = 0; i < 4; i++) plank(28 + 8 * i, 32, 8, 36);
for (const y of [36, 55]) {
  r(28, y, 32, 4, ink);
  r(29, y, 30, 1, stone[2]);
  for (const x of [30, 56]) r(x, y + 1, 2, 2, stone[3]);
}
for (let y = 0; y < 5; y++)
  for (let x = 8 - y * 2; x < 80 + y * 2; x += 9) {
    r(x, 3 + y * 5, 10, 8, ink);
    r(x + 1, 4 + y * 5, 8, 5, ['#35504a', '#48614c', '#5d7150'][pick(3)]);
    r(x + 1, 8 + y * 5, 8, 1, '#869352');
  }
plank(6, 0, 76, 6);
r(40, 40, 8, 11, ink);
r(42, 41, 4, 6, stone[3]);
r(43, 42, 2, 4, wood);
r(39, 45, 10, 8, ink);
r(40, 46, 8, 6, gold);
r(43, 47, 2, 4, ink);
for (const x of [8, 68])
  for (let i = 0; i < 18; i++)
    e(x + pick(11), 29 + pick(19), 2, 2, ['#354934', '#6a9038', '#98af45'][pick(3)]);
save('shack');
c = new PixelCanvas(54, 54);
basin(27, 38, 25, 11, 5);
for (const x of [6, 42]) plank(x, 9, 6, 30);
plank(2, 16, 50, 7);
for (let i = 0; i < 7; i++) r(19 + i * 2, 15, 1, 9, gold);
r(26, 22, 1, 20, oak);
plank(21, 32, 12, 10);
r(21, 38, 12, 2, stone[2]);
for (let y = 0; y < 3; y++)
  for (let x = 5 - 2 * y; x < 48 + 2 * y; x += 7) {
    r(x, 2 + y * 4, 8, 6, ink);
    r(x + 1, 3 + y * 4, 6, 4, '#a74737');
    r(x + 1, 6 + y * 4, 6, 1, '#ed8d46');
  }
plank(4, 0, 46, 5);
save('well');
for (const running of [false, true]) {
  c = new PixelCanvas(22, 17);
  c.pattern(
    0,
    0,
    [
      '............####.....',
      '..........##oooo##...',
      '.........#boowwooo#..',
      '.........#bboowowo#..',
      '...##....#bboowokw#..',
      '..#ww#...#bbbowwww##.',
      '..#wo#####bbowwwwwkk#',
      '...#oooooo#rrrwwwww#.',
      '...#ooooooo#rrr###...',
      '...#ooowooowwyw#.....',
      '...#oowwwwwwwww#.....',
      '....#oww####www#.....',
      ...(running
        ? ['..##ow#....#wwww##...', '..#ww#......####ww#..', '...##...........##...']
        : ['....#ow#....#ww#.....', '....#ww#....#ww#.....', '....####....####.....']),
    ],
    { '#': ink, o: '#dc8234', w: cream, b: '#7c3f2a', k: '#161223', r: '#df4230', y: gold },
  );
  save(running ? 'pip-run' : 'pip');
}

// A flooded cistern. The water surrounds a narrow raised causeway.
c = new PixelCanvas(480, 270);
r(0, 0, 480, 270, '#070918');
for (let j = 0; j < 9; j++)
  for (let i = 0; i < 15; i++) {
    const x = 54 + i * 26 - (j % 2) * 13,
      y = j * 12;
    r(x, y, 25, 11, ['#212338', '#26283c', '#313147'][pick(3)]);
    r(x + 2, y, 22, 1, '#424357');
    for (let k = 0; k < 8; k++) r(x + pick(23), y + pick(10), 2, 1, '#161930');
  }
for (let i = 0; i < 110; i++) {
  const x = 55 + pick(360);
  for (let j = 0, n = pick(40); j < n; j += 3)
    e(x + pick(4), j, 3, 4, pick(3) ? '#10262d' : '#25504b');
}
r(48, 105, 384, 165, '#0a2032');
for (let i = 0; i < 900; i++)
  r(52 + pick(362), 106 + pick(164), 2 + pick(11), 1, ['#0d2f41', '#144454', '#081b2f'][pick(3)]);
const obstacles = grid(30, 17, T.WALL),
  objects = new ObjectLayer();
for (let j = 6; j < 15; j++) {
  const width = j < 11 ? 5 : 3;
  for (let i = 15 - width; i < 15 + width; i++) {
    if (j >= 8 || i < 13 || i >= 17) obstacles[j][i] = T.EMPTY;
    const x = i * 16,
      y = j * 16;
    r(x, y, 16, 16, '#151729');
    r(x + 1, y, 15, 14, ['#3c4053', '#45495a', '#3a4152'][pick(3)]);
    r(x + 2, y, 13, 1, '#62657a');
    for (let k = 0; k < 6; k++) r(x + 1 + pick(12), y + pick(14), 3, 1, '#303747');
    if (i === 15 - width || i === 14 + width)
      for (let k = 0; k < 6; k++)
        e(x + pick(14), y + pick(12), 3, 2, ['#183b40', '#316257'][pick(2)]);
  }
}
for (let i = 0; i < 4; i++) r(219, 210 + i * 7, 42, 3, '#c09462');
for (const x of [218, 258]) r(x, 207, 4, 32, wood);
const basalt = ['#101022', '#272639', '#474859', '#69747b', '#95a39a'];
for (const [y, w] of [
  [119, 32],
  [110, 28],
  [104, 30],
]) {
  r(240 - w, y, 2 * w, 9, ink);
  r(241 - w, y + 1, 2 * w - 2, 7, basalt[2]);
  r(241 - w, y + 1, 2 * w - 2, 2, basalt[4]);
}
// Broken pinions, a chipped crown and a split down the hood.
for (const side of [-1, 1]) {
  for (let i = 0; i < 8; i++) {
    const x = 240 + side * (20 + i * 4),
      y = 76 - i * 5 + (side > 0 && i > 3 ? 24 + pick(8) : 0);
    for (let j = 0; j < 25; j++) {
      const a = x - side * Math.floor(j / 3);
      r(a - 4, y + j, 9, 1, basalt[0]);
      r(a - 3, y + j, 6, 1, basalt[2]);
      r(a - 3, y + j, 2, 1, basalt[3]);
    }
  }
}
for (let y = 0; y < 72; y++) {
  const w = y < 12 ? 5 + y : y < 26 ? 16 : y < 36 ? 22 : 16 + Math.floor((y - 36) / 5);
  for (let x = -w; x <= w; x++) {
    const fold = Math.floor((Math.abs(x) * 18) / w) % 6;
    c.set(
      240 + x,
      34 + y,
      basalt[Math.abs(x) === w ? 0 : y < 28 ? (x < 0 ? 3 : 2) : fold < 2 ? 1 : fold < 5 ? 2 : 3],
    );
  }
}
for (let i = 0; i < 450; i++)
  e(
    225 + pick(30),
    40 + pick(64),
    1 + pick(2),
    1,
    ['#255551', '#703f36', '#343143', '#497668'][pick(4)],
  );
e(240, 52, 11, 12, basalt[1]);
e(240, 53, 9, 9, basalt[0]);
for (let i = -2; i <= 2; i++) {
  const h = i === 2 ? 3 : 9 + pick(8);
  r(237 + i * 6, 41 - h, 5, h, basalt[2]);
  r(237 + i * 6, 41 - h, 2, h, basalt[4]);
}
r(225, 40, 30, 3, basalt[3]);
for (let j = 0; j < 52; j++)
  r(241 + Math.round(Math.sin(j / 3) * 3) + Math.floor(j / 6), 34 + j, 2, 1, '#090d1e');
for (const side of [-1, 1]) {
  r(238 + 5 * side, 51, 4, 2, '#ff5aba');
  r(239 + 5 * side, 51, 2, 1, '#fff0ec');
  for (let i = 0; i < 16; i++)
    e(240 + side * (18 - i), 69 + i, 4, 4, i < 13 ? basalt[3] : basalt[4]);
}
for (let i = -6; i <= 6; i++)
  r(
    240 - Math.floor((6 - Math.abs(i)) / 2),
    78 + i,
    1 + 2 * Math.floor((6 - Math.abs(i)) / 2),
    1,
    '#ff66be',
  );
for (let i = 0; i < 18; i++) e(269 + pick(26), 109 + pick(24), 2 + pick(4), 2, basalt[1 + pick(3)]);
c.save('public/assets/interiors/old-well.png');
objects.point('start', 'spawn', 14.5, 11);
objects.point('curse', 'light', 14.5, 4.5, { radius: 128 });
objects.rect('ladder', 'exit', 13, 13, 4, 2, {
  targetMap: 'willowbrook',
  targetSpawn: 'from-old-well',
});
writeMap('old-well', {
  ground: grid(30, 17, T.EMPTY),
  obstacles,
  objects,
  properties: { displayName: 'The old well', dark: 'true' },
});
