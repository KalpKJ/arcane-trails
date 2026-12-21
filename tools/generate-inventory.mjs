// The inventory portrait is made of transparent, registered layers. One pixel
// here is two design pixels on the character. All hands and grips meet at y=36.
import { format } from 'prettier';
import { writeFileSync } from 'node:fs';
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';
const out = 'public/assets/sprites/inventory';
const ink = '#120f23',
  gold = '#f5bb5a',
  light = '#ffedac',
  bronze = '#ab592e';
const frames = {};
const atlas = new PixelCanvas(56 * 5, 64 * 5);
let c;
function layer(id, draw) {
  c = new PixelCanvas(56, 64);
  draw();
  const i = Object.keys(frames).length,
    x = (i % 5) * 56,
    y = Math.floor(i / 5) * 64;
  if (y >= atlas.height) throw new Error('Increase inventory atlas height for ' + id);
  frames[id] = { frame: { x, y, w: 56, h: 64 } };
  const data = Buffer.from(c.png.data);
  for (let r = 0; r < 64; r++)
    data.copy(atlas.png.data, ((y + r) * atlas.width + x) * 4, r * 224, (r + 1) * 224);
}
function line(x, y, X, Y, col, w = 1) {
  const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1);
  for (let i = 0; i <= n; i++)
    c.rect(Math.round(x + ((X - x) * i) / n), Math.round(y + ((Y - y) * i) / n), w, w, col);
}
const common = {
  x: ink,
  n: '#281b31',
  r: '#593045',
  b: '#88442c',
  a: '#cb753b',
  t: gold,
  y: light,
  w: '#fff5dc',
  s: '#ffce91',
  f: '#da8053',
  d: '#78404b',
};
const azure = { D: '#1e214e', S: '#293b88', M: '#345bd2', H: '#5b9df4', L: '#97e7fc' };
const pine = { D: '#142a36', S: '#1c5049', M: '#30825d', H: '#67b967', L: '#c2ed88' };
const clothes = {
  'travellers-tunic': { D: '#512d3c', S: '#985734', M: '#d59251', H: '#f1c676', L: '#ffe8b2' },
  'leather-armour': { D: '#341e2e', S: '#6a3730', M: '#ae5732', H: '#db8841', L: '#ffe588' },
  'forest-cloak': pine,
  'ashen-mantle': { D: '#332a49', S: '#544a6b', M: '#8c839c', H: '#c3b8bf', L: '#fff1d7' },
};
for (const [id, p] of Object.entries(clothes))
  layer(id, () => {
    const cloak = id === 'forest-cloak' || id === 'ashen-mantle',
      leather = id === 'leather-armour';
    // Separate boot silhouettes and plated cuffs.
    for (const flip of [false, true]) {
      c.pattern(
        flip ? 28 : 16,
        41,
        [
          '...xnnnnnnxx',
          '...xnrbbbnxx',
          '....xnbabnx.',
          '....xnrrrnx.',
          '...xnnnnnnx.',
          '...xabbabnx.',
          '...xttbtnnx.',
          '...xnrbrbnx.',
          '...xnbabrnx.',
          '...xnrbbbnx.',
          '...xnbbrbnx.',
          '...xabbbrnx.',
          '..xabbbrnnx.',
          '.xahhbrnnnx.',
          'xahbbbrnnnx.',
          'xnnnnnnnnnx.',
          'xxxxxxxxxxx.',
        ],
        { ...common, h: '#f2ac54' },
        flip,
      );
      if (cloak)
        c.pattern(
          flip ? 33 : 8,
          23,
          [
            '..........xxxxx',
            '.........xHMMMS',
            '........xHMMSMS',
            '........xMMSSMS',
            '.......xHMMSMMS',
            '.......xMMSMMMS',
            '......xHMMSMSMS',
            '......xMMSMSSSD',
            '.....xHMMSMSSSD',
            '.....xMMSMMSSSD',
            '....xMMSSMMSSSD',
            '....xMSMSMMSSDD',
            '....xMSSMMSMSDD',
            '...xMMSSMMSMSDD',
            '...xMSSMMSSMSDD',
            '..xMMSSMMSSMSDD',
            '..xMSSMMMSSMSDD',
            '..xMSHMMSMSMSDD',
            '.xMSHMMSMMSMSDD',
            '.xMSMMSSMMSMSDD',
            'xMSMMSSMMSSMSDD',
            'xMSSSSMMSSSMSDD',
            'xSSSHMMSSSMSSDD',
            'xSSMMMSSSMMSSDD',
            '.xMMSxSSMMSDDDx',
            '.xSSxxMMSDDxx..',
            '..xx..xDDxx....',
            '......xxx......',
          ],
          { ...common, ...p },
          flip,
        );
      c.pattern(
        flip ? 28 : 14,
        21,
        [
          '......xxxxxxxx',
          '....xxHMMMMMSS',
          '...xLHHHHMMSDD',
          '..xLHMMHMMSSDM',
          '..xHHMMMSSSDMM',
          '..xHMMSSSDMHMM',
          '..xMSSSxDMHMMM',
          '..xSMMDxSMHMMM',
          '..xHMMSxSMHMMM',
          '.xSHMSDxDSMMMS',
          '.xSSDDxxDSMMMS',
          '.xxxxxxxDSSMMS',
          'xBAABnx.xDSMMM',
          'xabbBnx.xDSSMM',
          'xbbrnnx.xnnnnn',
          'xnrrnnx.xbbabb',
          'xnrrrrx.xnnnnn',
          'xnrbbnx.xDSSMM',
          '.xrrnx.xDMSHMM',
          '..xxx..xDMSHMM',
          '......xDMMSSHM',
          '......xDMMSSMM',
          '.....xDSMMSSSM',
          '.....xDSSMSSSS',
          '.....xHHDSSSSD',
          '......xxHHDDDx',
          '........xxxxxx',
        ],
        { ...common, ...p, A: gold, B: bronze },
        flip,
      );
    }
    c.rect(26, 35, 4, 3, ink);
    c.rect(26, 35, 4, 2, gold);
    c.rect(27, 35, 2, 1, bronze);
    if (leather) {
      for (const y of [28, 31]) {
        c.rect(22, y, 12, 2, p.D);
        c.rect(23, y, 10, 1, p.H);
        c.rect(24, y, 2, 1, gold);
        c.rect(31, y, 1, 1, gold);
      }
      for (const x of [16, 34]) {
        c.rect(x, 25, 6, 2, p.S);
        c.rect(x, 25, 6, 1, gold);
        c.set(x + 1, 24, light);
      }
    } else if (cloak) {
      for (const flip of [false, true])
        c.pattern(
          flip ? 28 : 15,
          21,
          [
            '.......xxxSSS',
            '....xxHHHMMSS',
            '..xxLHHHHHMMM',
            '.xLHMMHHHMMSS',
            'xHHMMMMMMSSSD',
            'xMMMSSMMSSDDD',
            'xSSSSDSSDDDDx',
            'xDDDDxDDxxx..',
            '.xxxx.xx.....',
          ],
          { ...common, ...p },
          flip,
        );
    } else {
      line(33, 25, 23, 34, common.r, 2);
      line(34, 25, 24, 34, common.a);
    }
  });
for (const [id, p] of [
  ['hunter', pine],
  ['arcanist', azure],
])
  layer(id, () => {
    const hunter = id === 'hunter';
    if (hunter) {
      line(12, 14, 33, 35, ink, 3);
      line(13, 15, 33, 35, common.a);
      c.pattern(
        10,
        12,
        ['xx......', 'xax.xx..', 'xytxytx.', 'xtaxatx.', '.xbtabx.', '..xrbtx.', '...xxx..'],
        common,
      );
    } else {
      for (const flip of [false, true])
        c.pattern(
          flip ? 28 : 15,
          37,
          [
            '......xHMDSMM',
            '......xHMDSMM',
            '......xHMDSMM',
            '.....xHMDSMMM',
            '.....xHMDSMMH',
            '....xHMDSMMHH',
            '....xHMDSMMHt',
            '...xHMDSMMHtx',
            '...xHMDSMHtx.',
            '..xHMDSMStx..',
            '..xHMDSMtx...',
            '.xHMDSStx....',
            '.xHMDSStx....',
            'xHMMSSStx....',
            'xMSSttttx....',
            'xtttxxxx.....',
            '.xxx.........',
          ],
          { ...common, ...p },
          flip,
        );
    }
    // Lined hood, illuminated edge, face and scarf.
    for (const flip of [false, true])
      c.pattern(
        flip ? 28 : 16,
        1,
        [
          '..........xx',
          '........xxHH',
          '.......xLHMM',
          '.....xxLHMMM',
          '....xLHHMMMM',
          '...xLHHMMMMS',
          '...xHHMMMSSM',
          '..xHHMMSSMHH',
          '..xHMMSSMHtt',
          '.xHMMSMMttnx',
          '.xHMMSMtnxnr',
          '.xMMSMtnxnrb',
          'xHMSMtnxnbas',
          'xHMSMtxdbfss',
          'xMSSMtxnfsss',
          'xMSMMtxnfsss',
          'xMSSStxnfsss',
          'xSMSMtxnfsss',
          'xSMSStxnrfss',
          'xMSSSStxnrff',
          '.xMMSSStxnrn',
          '.xSSSSSMMxxx',
          '..xxDSSMMHHM',
          '....xxDSSSMM',
          '......xxDDSS',
          '........xxxx',
        ],
        { ...common, ...p },
        flip,
      );
    for (const x of [24, 30]) {
      c.rect(x, 15, 2, 3, ink);
      c.set(x, 15, common.w);
      c.set(x, 17, hunter ? '#31734d' : '#4250b8');
    }
    c.rect(27, 19, 2, 1, common.d);
    if (!hunter)
      c.pattern(24, 7, ['...yy...', '..yttt..', '.ytHHLt.', '..tMLt..', '...tt...'], {
        ...common,
        ...p,
      });
    else
      c.pattern(35, 5, ['.....xtx', '....xLyx', '...xLHx.', '..xLHx..', '.xLHx...', 'xttx....'], {
        ...common,
        ...p,
      });
  });
// Staves. The palm covers the grip on the topmost layer.
for (const [i, id] of ['apprentice-staff', 'oak-staff', 'crystal-staff', 'elder-staff'].entries())
  layer(id, () => {
    const shaft = [
      ['#73422d', '#e6b769'],
      ['#522734', '#ab6032'],
      ['#5e5683', '#a5efff'],
      ['#482338', '#a5603c'],
    ][i];
    c.rect(10, 14, 4, 44, ink);
    c.rect(11, 14, 2, 43, shaft[0]);
    c.rect(11, 15, 1, 41, shaft[1]);
    for (const y of [17, 19, 31, 39, 54]) {
      c.rect(10, y, 4, 2, bronze);
      c.rect(10, y, 3, 1, gold);
      c.set(11, y, light);
    }
    const heads = [
      [
        '.....xx.....',
        '....xytx....',
        '....xtax....',
        '....xtax....',
        '....xtax.xx.',
        '...xytaxxax.',
        '...xttaabx..',
        '..xbtbbbx...',
        '..xabbaax...',
        '...xtttx....',
      ],
      [
        '.....xxxx...',
        '...xxaaabx..',
        '..xatabbabx.',
        '.xatbxxbbbx.',
        '.xabxabxbbx.',
        '.xabbaxnbbx.',
        '..xaabbbnx..',
        '...xbbbbx...',
        '..xabaax....',
        '.xaxabbx....',
      ],
      [
        '.....xx.....',
        '....xwwx....',
        '...xwLLHx...',
        '...xwLHHx...',
        '..xwLLHHMx..',
        '..xLLHHMMx..',
        '..xLHHMMMx..',
        'x.xHHMMSSx.x',
        'xtxxMMSDxxax',
        'xtaxSSDxaatx',
        '.xtaxxaatx..',
        '..xataatx...',
        '...xttax....',
      ],
      [
        '....x..x....',
        '..x.xyyx.x..',
        '.xaywwwytax.',
        '.xtwyyyytax.',
        'xtywytttttax',
        'xatytttttaax',
        'xaattttaaabx',
        'xbbaaaabbbnx',
        '.xtbxxnrbatx',
        '.xatbbbbtax.',
        '..xbttttax..',
        '...xabaax...',
        '....xtax....',
      ],
    ][i];
    c.pattern(6, 17 - heads.length, heads, { ...common, ...azure });
    if (i >= 2) {
      c.pattern(
        9,
        51,
        ['..ww..', '.wLLw.', '..HH..', '..MM..'],
        i === 2 ? { ...common, ...azure } : { ...common, L: gold, H: common.a, M: bronze },
      );
    }
  });
for (const [i, id] of ['short-bow', 'longbow', 'ashwood-bow', 'heartwood-bow'].entries())
  layer(id, () => {
    const h = [17, 22, 20, 23][i];
    const col = ['#e6a457', '#a0542c', '#f7ecbe', '#bc8540'][i];
    for (const sign of [-1, 1]) {
      const y = 36 + sign * h;
      line(38, y, 38, 36, ink, 2);
      line(39, y, 39, 36, i === 2 ? '#abdf92' : '#e3d2ad');
      for (const [width, color] of [
        [4, ink],
        [2, col],
      ]) {
        const o = width / 2;
        line(39 - o, y - o, 48 - o, 36 + sign * 8 - o, color, width);
        line(48 - o, 36 + sign * 8 - o, 48 - o, 36 + sign * 2 - o, color, width);
      }
      line(39, y, 43, y - sign * 5, i === 3 ? '#86ce58' : light);
      c.rect(46, 36 + sign * 6, 4, 2, i >= 2 ? '#83c84c' : gold);
      if (i === 3) {
        for (const n of [10, 14, 17])
          c.pattern(47 - (n - 10), 36 + sign * n - 2, ['..xHHL', '..xMHx', '.xMSx.', 'xxx...'], {
            ...common,
            ...pine,
          });
      }
    }
    c.rect(44, 32, 5, 9, ink);
    c.rect(45, 33, 3, 7, bronze);
    for (const y of [33, 38]) c.rect(44, y, 5, 1, gold);
  });
for (const id of ['hunter', 'arcanist'])
  layer(id + '-hands', () => {
    for (const flip of [false, true])
      c.pattern(
        flip ? 35 : 8,
        32,
        [
          '...xxx..x...',
          '..xrrnxxax..',
          '.xssssxbaax.',
          '.xsfsssxbbx.',
          '.xfffsxrrnx.',
          '..xddxnnrx..',
          '...xx.xxx...',
        ],
        common,
        flip,
      );
  });
// Small accessories are displayed as distinct pins on the chest harness.
const pins = {
  'copper-ring': ['..ttt..', '.tyaat.', 'ta...ab', 'ta...ab', 'ab...ba', '.baaaa.', '..bbb..'],
  'ember-ring': ['..xyy..', '.xyttx.', 'xtaaabx', 'xbx.xbx', 'xn...nx', '.xnnnx.', '..xxx..'],
  'swift-charm': ['w.....w', 'ww...ww', '.wwtww.', '..tyt..', '..xtx..', '...x...'],
  'barbed-arrowheads': ['.w...w.', 'www.www', 'wMtMtMw', '.bt.tb.', '..b.b..', '...b...'],
  'ember-sigil': ['...t...', '..tyt..', '.tywyt.', 'tywwyyt', '.tyyyt.', '..ata..', '...a...'],
  'sinew-string': ['.tyyyt.', 'tw...tt', 't.....a', 'a.....t', 'ta...at', '.tyyyt.', '..a.a..'],
  'channelling-rune': ['.HHHHH.', 'HLwwLLH', 'HLHwMLH', 'HMMwHHM', 'HMwHHHM', 'HSwMMHM', '.SMMMS.'],
  'root-fletching': ['....LLH', '..LLHHM', '.LHHLMM', 'LHHLMM.', 'HHLM...', 'tM.....', 't......'],
  'whisper-lens': ['..tyt..', '.twLLt.', 'twwLLHt', 'twLLHHt', 'tLLHHMt', '.tHHMt.', '..tat..'],
};
for (const [id, pattern] of Object.entries(pins))
  layer(id, () => {
    line(22, 24, 27, 28, bronze);
    line(33, 24, 28, 28, gold);
    c.ellipse(28, 29, 4.7, 4.7, ink);
    c.pattern(25, 25, pattern, { ...common, ...(id === 'root-fletching' ? pine : azure) });
  });
atlas.save(out + '.png');
writeFileSync(
  out + '.json',
  await format(JSON.stringify({ frames }), { parser: 'json', printWidth: 100 }),
);

// Moonlit woodland behind the paper doll. Transparent margins leave room for the sockets.
c = new PixelCanvas(208, 150);
const rand = seededRandom(8205);
const range = (min, max) => min + Math.floor(rand() * (max - min + 1));
const sky = [
  '#191932',
  '#212248',
  '#292d59',
  '#33396c',
  '#3b4d85',
  '#45649a',
  '#5784ac',
  '#77aabb',
  '#a9ceca',
  '#ebd49d',
];
for (let y = 0; y < 150; y++) {
  for (let x = 0; x < 208; x++) {
    const d = Math.hypot(x - 104, y - 71);
    const level = Math.floor(Math.min(y / 15, 8) + Math.max(0, (60 - d) / 15) + rand() * 0.23);
    c.set(x, y, sky[Math.min(level, 9)]);
  }
}
for (let i = 0; i < 85; i++) {
  const x = range(24, 184),
    y = range(9, 83);
  c.set(x, y, rand() < 0.4 ? '#fff5c8' : '#8f9de0');
  if (i % 11 === 0) {
    line(x - 1, y, x + 1, y, '#a0aed9');
    line(x, y - 2, x, y + 2, '#a0aed9');
    c.set(x, y, light);
  }
}
for (let i = 0; i < 40; i++) c.rect(range(36, 151), range(47, 99), range(3, 26), 1, '#7591c2');
for (const [r, col] of [
  [47, '#435a8e'],
  [42, '#607bad'],
  [37, '#8ebcce'],
  [33, '#d2f3ec'],
  [31, '#f5f2cc'],
])
  c.ellipse(104, 61, r, r, col);

for (let j = 0; j < 3; j++) {
  const tone = ['#56619a', '#384679', '#272e5b'][j];
  for (let x = 0; x < 208; x++) {
    const y = Math.floor(
      93 +
        j * 12 +
        Math.sin(x * 0.123 + j) * 7 +
        Math.sin(x * 0.31) * 2 -
        Math.abs(104 - x) * 0.3 +
        rand() * 2,
    );
    c.rect(x, y, 1, 150 - y, tone);
  }
}
function pineTree(x, base, h, col) {
  c.rect(x, base - h, 2, h, col);
  for (let y = 1; y < h; y += 3) {
    const w = 1 + Math.floor(y * 0.18);
    for (let a = -w; a <= w; a++)
      c.rect(
        x + a,
        base - h + y + Math.floor(Math.abs(a) * 0.7) - range(0, 2),
        1,
        range(3, 6),
        col,
      );
  }
}
for (let i = 0; i < 45; i++) pineTree(range(30, 180), 136, range(15, 49), '#202649');
for (const [x, h] of [
  [64, 43],
  [150, 56],
  [41, 82],
  [170, 91],
  [51, 76],
  [161, 69],
  [72, 32],
  [140, 28],
  [81, 31],
  [130, 26],
])
  pineTree(x, 137, h, '#13192f');
const rim = (x, y) => Math.hypot(x - 104, Math.min(0, y - 75));
for (let x = 0; x < 208; x++)
  for (let y = 0; y < 150; y++) {
    const d = rim(x, y);
    if (d > 69 || y > 139) c.set(x, y, '#00000000');
    else if (d > 68) c.set(x, y, '#936a41');
    else if (d > 65) c.set(x, y, '#211c32');
    else if (d > 64) c.set(x, y, '#f5c76c');
    else if (y > 127) c.set(x, y, '#141627');
  }
for (const [y, w, col] of [
  [142, 66, '#0b0c17'],
  [139, 65, '#53415a'],
  [138, 65, '#26223a'],
  [136, 62, '#b7804a'],
  [135, 62, '#3b3457'],
  [133, 60, '#2b2543'],
  [131, 57, '#ffd37d'],
  [130, 57, '#544366'],
  [130, 50, '#302943'],
  [129, 44, '#916849'],
  [129, 43, '#45395c'],
  [128, 34, '#292038'],
])
  c.ellipse(104, y, w, 7, col);
for (let i = 0; i < 23; i++) {
  const a = (i * Math.PI * 2) / 23;
  c.rect(103 + Math.round(47 * Math.cos(a)), 129 + Math.round(6 * Math.sin(a)), 2, 1, gold);
}
c.save(out + '-arch.png');
