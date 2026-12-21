// The inventory portrait is made of transparent, registered layers. Hands and grips meet at y=36.
import { format } from 'prettier';
import { writeFileSync } from 'node:fs';
import { PixelCanvas, seededRandom } from './lib/pixel-canvas.mjs';
const out = 'public/assets/sprites/inventory';
const ink = '#120f23',
  gold = '#f5bb5a',
  light = '#ffedac',
  bronze = '#ab592e';
const frames = {};
const atlas = new PixelCanvas(56 * 5, 64 * 7);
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
    for (const flip of [false, true]) {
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
          '.....xHHHHHHHH',
          '......xxxxxxxx',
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
const steel = { D: '#293044', S: '#505973', M: '#8794ac', H: '#c3cfda', L: '#f5eed5' };
const leather = clothes['leather-armour'];
for (const [id, p] of [
  ['linen-pants', leather],
  ['ranger-pants', pine],
])
  layer(id, () => {
    for (const flip of [false, true]) {
      c.pattern(
        flip ? 28 : 17,
        39,
        [
          '..xxxxxxxxx',
          '..xMMMMMMSx',
          '..xHMMSSSSx',
          '..xHMMSSSDx',
          '..xMMSSSSDx',
          '..xHMMSSSDx',
          '..xMMSSSDx.',
          '..xSMMMSSx.',
          '..xSSSSSDx.',
          '..xxxxxxxx.',
        ],
        { ...common, ...p },
        flip,
      );
      if (id === 'ranger-pants') {
        const x = flip ? 30 : 20;
        c.rect(x, 43, 6, 3, steel.S);
        c.rect(x, 43, 6, 1, steel.H);
        c.set(x + 3, 44, gold);
      }
    }
  });
for (const [id, p] of [
  ['walking-boots', leather],
  ['windstep-boots', pine],
])
  layer(id, () => {
    for (const flip of [false, true]) {
      c.pattern(
        flip ? 28 : 16,
        46,
        [
          '...xxxxxxxxx',
          '...xHHMMMSDx',
          '...xMSMSDDDx',
          '...xMMSSSDx.',
          '...xMMSSDDx.',
          '...xHMMMSSx.',
          '...xMMSSSDx.',
          '..xHMMMSSDx.',
          '.xHMMSSSSDx.',
          'xHMMSSSSDDx.',
          'xDDDDDDDDDx.',
          'xxxxxxxxxxx.',
        ],
        { ...common, ...p },
        flip,
      );
      if (id === 'windstep-boots')
        c.pattern(
          flip ? 30 : 15,
          46,
          ['ww.....', 'ytw....', '.tywt...', '..tyyyyt', '....t...'],
          common,
          flip,
        );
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
      // Short robe panels leave the boots and knee pads visible.
      for (const flip of [false, true])
        c.pattern(
          flip ? 28 : 15,
          37,
          [
            '......xHMDSMM',
            '......xHMDMMt',
            '.....xHMDSMt.',
            '.....xHMDSMt.',
            '....xHMDSMt..',
            '....xHMDSt...',
            '...xHMDSSt...',
            '...xHMStt....',
            '..xHMSt......',
            '..xttt.......',
            '..xx.........',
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
// This layer replaces the coloured hood above the face, leaving the class scarf visible.
layer('iron-helm', () => {
  for (const flip of [false, true]) {
    c.pattern(
      flip ? 28 : 16,
      1,
      [
        '.........xxx',
        '......xxxMLt',
        '....xxHHMMHt',
        '...xLHMMMMMt',
        '..xHHMMMMMSt',
        '..xHMMSSMMSt',
        '.xHHMMSSSMSt',
        '.xHMMSSSSSSt',
        '.xMMSSSSSSSt',
        'xHHHHHHHHHHt',
        'xMSSSSSSSSSt',
        'xStSSSxxxxxt',
        'xMMSSx.....x',
        'xSMSDx......',
        'xHMSDx......',
        'xHMSDx......',
        'xMMSDx......',
        'xMSDx.......',
        'xSSDx.......',
        '.xxx........',
      ],
      { ...common, ...steel },
      flip,
    );
  }
  // Cover the tips of the hunter's feather with an upright red plume.
  c.pattern(
    32,
    3,
    [
      '.......xx',
      '.....xxrx',
      '....xrbbx',
      '...xrbax.',
      '..xrbax..',
      '.xrbax...',
      'xrbbx....',
      'xrrx.....',
      'xxx......',
    ],
    common,
  );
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
for (const id of ['hand-wraps', 'iron-gauntlets'])
  layer(id, () => {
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
        id === 'hand-wraps'
          ? { ...common, s: '#ecd3aa', f: '#b18052' }
          : { ...common, s: steel.H, f: steel.M, d: steel.S, a: steel.H, b: steel.M, r: steel.D },
        flip,
      );
    if (id === 'iron-gauntlets')
      for (const x of [14, 36]) {
        c.rect(x, 32, 5, 5, steel.S);
        c.rect(x, 32, 5, 2, steel.H);
        c.rect(x, 35, 5, 1, gold);
      }
  });
layer('copper-ring', () => {
  c.rect(10, 33, 3, 5, ink);
  c.rect(10, 34, 3, 3, '#ee7635');
  c.set(11, 34, light);
});
layer('ember-ring', () => {
  c.ellipse(11, 35, 3, 3, ink);
  c.ellipse(11, 35, 2, 2, '#e83c24');
  c.rect(10, 33, 2, 2, light);
});
// Small accessories are displayed as distinct pins on the chest harness.
const pins = {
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

// A quiet treeline in the same muted colours as the pause menu.
c = new PixelCanvas(112, 94);
const rand = seededRandom(8205);
for (let y = 0; y < 94; y++)
  for (let x = 0; x < 112; x++) {
    const d = Math.hypot((x - 56) / 56, (y - 51) / 46);
    if (d <= 1) c.set(x, y, d > 0.93 ? '#161928' : d > 0.78 ? '#1d2336' : '#242b41');
  }
for (let i = 0; i < 25; i++) {
  const x = 14 + Math.floor(rand() * 84),
    h = 8 + Math.floor(rand() * 23),
    y = 72 + Math.floor(rand() * 7);
  for (let n = 0; n < h; n++) {
    const w = Math.floor(n * 0.21);
    c.rect(x - w, y - h + n, 1 + w * 2, 1, '#141727');
  }
}
for (const [y, w, col] of [
  [80, 48, '#101321'],
  [81, 39, '#282838'],
  [81, 31, '#171727'],
])
  c.ellipse(56, y, w, 5, col);
c.save(out + '-arch.png');

// The shop, pickups and bag share these silhouettes. Render both icon sizes
// on the pixel grid from the same 16px pattern.
function icon(id, p, rows) {
  for (const size of [20, 32]) {
    const k = size === 32 ? 2 : 1;
    const art = new PixelCanvas(size, size);
    const palette = { ...common, ...p };
    const y0 = Math.floor((size - rows.length * k) / 2);
    rows.forEach((row, y) => {
      const x0 = Math.floor((size - row.length * k) / 2);
      [...row].forEach((ch, x) => art.rect(x0 + x * k, y0 + y * k, k, k, palette[ch]));
    });
    art.save('public/assets/sprites/items/' + id + (size === 32 ? '' : '-small') + '.png');
  }
}
icon('trail-hood', pine, [
  '.....xxx.....',
  '....xHHMx....',
  '...xLHMMMx...',
  '..xHHMMSMMx..',
  '.xHMMSHHSMx..',
  '.xMSSMttHMx..',
  'xMMSHtxxtMMMx',
  'xMSMtxxnxtMSx',
  'xMSMxnnnnxMSx',
  'xMSMxnnnnxSSx',
  '.xMMtxnnxtSx.',
  '.xSSStxxtSSx.',
  '..xMMMtMMMx..',
  '...xxxxxxx...',
]);
icon('iron-helm', steel, [
  '......xx......',
  '...xxxytxxx...',
  '..xLHHytMMMx..',
  '.xLHMMytMMSSx.',
  '.xHMMMytMMSSx.',
  'xHHHHHHHHHHHHx',
  'xMtSSSytSSStMx',
  'xMxxxxytxxxxMx',
  'xMSx..yt..xMSx',
  'xMSx..tt..xMSx',
  'xSSx..xx..xSSx',
  '.xSx......xSx.',
  '..xx......xx..',
]);
for (const [id, p] of [
  ['linen-pants', leather],
  ['ranger-pants', pine],
])
  icon(id, p, [
    'xxxxxxxxxxxx',
    'xMMSHttHSMMx',
    'xHMMSSSSMMMx',
    'xHMMMSSMMMxx',
    'xHMMSSDSMMMx',
    'xMMMSxxDMMMx',
    'xMMSDx.xMMSx',
    id === 'ranger-pants' ? 'xLttMx.xLttx' : 'xHMSDx.xMMSx',
    'xMMSDx.xMSSx',
    'xMSDx..xMSSx',
    'xMSDx..xMSSx',
    'xHMMx..xMMMx',
    'xxxxx..xxxxx',
  ]);
for (const [id, p] of [
  ['walking-boots', leather],
  ['windstep-boots', pine],
])
  icon(id, p, [
    '..xxxxxx.......',
    '..xHHMMx.......',
    '..xMMSSx.xxxxxx',
    '..xMtSSx.xHHMMx',
    '..xMMSSx.xHMSSx',
    '..xMSSDx.xMtSSx',
    '.xHMSSDx.xMMSSx',
    'xHMSSSDx.xMSSDx',
    'xSSSDDDxxHMSSDx',
    'xxxxxxxxHMSSSDx',
    '.......xSSSSDDx',
    '.......xxxxxxxx',
  ]);
for (const [id, p] of [
  ['hand-wraps', clothes['travellers-tunic']],
  ['iron-gauntlets', steel],
])
  icon(id, p, [
    '.....xxxx......',
    '...xxHMMxx.....',
    '..xHMMMSMx.....',
    '..xMHSMSDx.....',
    'xxMSMMMSDx.x...',
    'xHxMMSSDx.xMx..',
    'xMHMMSSDx.xHMx.',
    '.xHMSSDx.xMMMSx',
    '..xtttx.xHMSSSx',
    '..xMSMx.xHMMSSx',
    '..xxxxx.xMMSSDx',
    '.........xtttx.',
    '.........xMSMx.',
    '.........xxxxx.',
  ]);
