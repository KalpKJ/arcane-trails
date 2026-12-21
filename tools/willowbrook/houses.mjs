// Bespoke elevations share the same sill line, door centre and chimney anchor.
import { Brush, palette, seededRandom, out, ink } from './paint.mjs';
const [bark, beam, cedar, honey, gold, cream] = palette(
  '4b2830 744032 a95a37 e49651 ffcc6e fff1b2',
);
function house(name, tiles, colours) {
  const w = tiles * 16,
    door = Math.floor(tiles / 2) * 16 + 8;
  const c = new Brush(w, 106),
    rand = seededRandom(w);
  const n = (k) => Math.floor(rand() * k);
  const roof = palette(colours);
  const guild = name === 'guild';
  // Dressed stone footing under a limewashed timber frame.
  c.box(3, 54, w - 6, 52, '#f0be7a');
  c.rect(4, 60, w - 8, 10, '#b57150');
  c.rect(5, 70, w - 10, 2, '#d89055');
  for (let i = 0; i < w / 2; i++) c.rect(5 + n(w - 10), 73 + n(19), 2 + n(4), 1, '#e6a663');
  for (let j = 0; j < 2; j++) {
    for (let x = 3; x < w - 4;) {
      const y = 93 + j * 6,
        b = Math.min(w - x - 3, x === 3 && j ? 6 : 10 + n(5));
      c.box(x, y, b, 7, n(3) ? '#8c6960' : '#71525a');
      c.rect(x + 1, y + 1, b - 2, 2, '#ba9272');
      c.rect(x + 1, y + 1, Math.min(4, b - 2), 1, '#e1b785');
      x += b;
    }
  }
  function post(x, y, h) {
    c.box(x, y, 6, h, beam);
    c.rect(x + 1, y + 1, 2, h - 2, cedar);
    c.rect(x + 1, y + 2, 1, h - 5, honey);
    for (const v of [y + 4, y + h - 6]) {
      c.box(x - 1, v, 8, 4, bark);
      c.rect(x + 1, v + 1, 2, 1, gold);
    }
  }
  for (const x of [5, door - 23, door + 18, w - 11]) {
    const dir = x < door ? 1 : -1;
    c.line(x, 78, x + dir * 14, 64, bark, 5);
    c.line(x + 1, 78, x + dir * 14 + 1, 64, cedar, 2);
    post(x, 60, 38);
  }
  function windowAt(x) {
    c.box(x - 10, 68, 20, 24, bark);
    c.box(x - 8, 69, 16, 21, '#ed8539');
    c.rect(x - 6, 71, 11, 16, '#ffc563');
    c.rect(x - 5, 72, 9, 11, cream);
    c.rect(x - 1, 70, 2, 19, bark);
    c.rect(x - 8, 77, 16, 2, bark);
    for (const u of [x - 14, x + 9]) {
      c.box(u, 70, 5, 18, roof[1]);
      for (let y = 72; y < 87; y += 4) c.rect(u + 1, y, 3, 2, roof[3]);
    }
    c.box(x - 14, 89, 28, 6, beam);
    c.rect(x - 12, 90, 24, 1, honey);
    for (let i = -12; i < 11; i += 2) {
      const y = 86 + n(4);
      c.rect(x + i, y, 3, 4, '#305138');
      c.rect(x + i - 1, y, 3, 2, '#7aaf48');
      if (n(3) > 0) c.flower(x + i, y - 1, n(2) ? '#e95056' : '#fff8d7');
    }
  }
  windowAt(26);
  windowAt(w - 26);
  if (guild) {
    windowAt(58);
    windowAt(w - 59);
  }
  // Each tile has a lit lip, a broken corner and a darker overlap.
  for (let row = 0; row < 9; row++) {
    const y = 9 + row * 6,
      inset = 11 - row;
    c.rect(inset - 2, y, w - 2 * inset + 4, 10, ink);
    for (let x = inset; x < w - inset;) {
      const b = Math.min(x === inset && row % 2 ? 5 : 10, w - inset - x);
      const k = n(5) === 0 ? 1 : 2;
      c.rect(x, y + 1, b, 7, roof[0]);
      c.rect(x + 1, y + 1, b - 1, 5, roof[k]);
      c.rect(x + 1, y + 4, b - 2, 2, roof[k + 1]);
      c.rect(x + 1, y + 6, b - 2, 1, roof[1]);
      c.rect(x + 1, y + 2, 1 + n(2), 3, roof[3]);
      if (n(3) === 0) c.rect(x + 2, y + 5, 3, 1, roof[4]);
      x += b;
    }
  }
  c.box(8, 7, w - 16, 6, roof[2]);
  c.rect(10, 8, w - 20, 2, roof[4]);
  for (let x = 10; x < w - 11; x += 11) c.rect(x, 8, 2, 4, roof[0]);
  c.box(1, 64, w - 2, 5, bark);
  c.rect(2, 64, w - 4, 2, cedar);
  for (let x = 3; x < w - 4; x += 9) c.rect(x, 66, 4, 3, beam);
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 0 : w - 5;
    c.line(edge - side * 9, 8, edge, 63, ink, 5);
    c.line(edge + 1 - side * 9, 9, edge + 1, 63, cedar, 3);
    c.line(edge + 1 - side * 9, 9, edge + 1, 63, honey);
  }
  // Chimney with a flared coping and brick returns.
  c.box(15, 3, 14, 24, '#81505a');
  for (let y = 5; y < 25; y += 4) {
    c.rect(16, y, 11, 3, '#b46c4c');
    c.rect(16, y, 8, 1, '#efad74');
    c.rect(y % 8 === 1 ? 20 : 24, y, 1, 3, bark);
  }
  c.box(12, 1, 20, 6, '#ac7962');
  c.rect(13, 2, 18, 2, '#fcd299');
  c.rect(14, 26, 16, 2, bark);
  function gable(x, y, r) {
    for (let j = 0; j <= r; j++) {
      c.rect(x - j, y + j, j * 2 + 1, 1, bark);
      if (j > 4) c.rect(x - j + 4, y + j, j * 2 - 7, 1, j % 4 === 0 ? beam : cedar);
    }
    for (const side of [-1, 1]) {
      c.line(x - 3, y - 3, x + side * (r + 3) - 3, y + r, ink, 7);
      c.line(x - 2, y - 2, x + side * (r + 3) - 2, y + r + 1, beam, 5);
      c.line(x - 1, y - 2, x + side * (r + 3) - 1, y + r + 1, honey, 2);
    }
    c.box(x - r - 3, y + r + 2, r * 2 + 7, 5, beam);
    c.rect(x - r - 2, y + r + 3, r * 2 + 4, 1, honey);
  }
  for (const x of guild ? [44, w - 43] : [w - 31]) {
    gable(x, 22, 14);
    c.box(x - 5, 27, 11, 12, gold);
    c.rect(x, 28, 1, 10, bark);
    c.rect(x - 4, 32, 9, 1, bark);
  }
  // Recessed arch and stone threshold aligned with the actual exit tile.
  c.ellipse(door, 79, 18, 17, ink);
  c.rect(door - 18, 78, 36, 27, ink);
  c.ellipse(door, 79, 15, 15, beam);
  c.rect(door - 15, 78, 30, 25, beam);
  for (let i = -12; i <= 12; i += 4) {
    const y = 80 - Math.floor(Math.sqrt(169 - i * i));
    c.rect(door + i - 1, y, 3, 103 - y, i < 2 ? '#93482e' : cedar);
    c.rect(door + i - 1, y + 1, 1, 99 - y, honey);
  }
  for (const y of [84, 96])
    for (const x of [door - 14, door + 7]) {
      c.rect(x, y, 8, 2, ink);
      c.set(x + 3, y, gold);
    }
  c.rect(door - 1, 69, 2, 34, bark);
  c.box(door + 3, 89, 4, 4, gold);
  c.box(door - 17, 101, 34, 5, '#917567');
  c.rect(door - 16, 102, 32, 2, '#ecc69a');
  gable(door, 27, 32);
  for (const dir of [-1, 1]) {
    const x = door + dir * 23;
    c.box(x - 3, 70, 7, 11, bark);
    c.rect(x - 2, 72, 5, 6, gold);
    c.rect(x - 1, 72, 3, 5, cream);
    c.rect(x - 1, 68, 2, 4, ink);
    c.rect(x - 4, 71, 9, 1, ink);
  }
  // Gold kite crest at the Guild, round loft windows on the houses.
  if (guild) {
    for (let s = 11; s > 0; s--) {
      const col = s === 11 ? ink : s > 8 ? gold : s < 4 ? cream : '#1e5160';
      for (let y = -s; y <= s; y++)
        c.rect(door - s + Math.abs(y), 48 + y, s * 2 + 1 - Math.abs(y) * 2, 1, col);
    }
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++) c.rect(door + d * (14 + i * 4) - 2, 46 + i, 4, 8 - i * 2, gold);
      const u = door + d * 25;
      c.box(u - 5, 81, 11, 18, '#186069');
      c.rect(u - 4, 96, 9, 2, gold);
      c.line(u, 84, u, 93, gold);
      c.rect(u - 3, 88, 7, 1, gold);
    }
  } else {
    c.ellipse(door, 49, 10, 10, bark);
    c.ellipse(door, 49, 8, 8, gold);
    c.ellipse(door, 49, 6, 6, cream);
    c.rect(door - 1, 41, 2, 16, beam);
    c.rect(door - 8, 48, 16, 2, beam);
  }
  if (name === 'shop') {
    for (let j = 0; j < 10; j++) {
      const x = door - 35 + j * 7;
      const col = j % 2 ? '#ffeaba' : '#ed6140';
      c.rect(x, 60, 7, 10, ink);
      c.rect(x, 61, 7, 7, col);
      c.rect(x + 1, 67, 5, 3, col);
    }
  }
  // Ivy cascades over the masonry, leaving the doorway clear.
  for (const x of [4, w - 13]) {
    for (let j = 0; j < 18; j++) {
      const u = x + n(9),
        y = 59 + n(name === 'garden' ? 30 : 17);
      c.rect(u - 1, y, 4, 5, '#2e5038');
      c.rect(u - 2, y - 1, 4, 3, '#608339');
      c.rect(u - 2, y - 1, 3, 1, '#a8c14b');
    }
    for (let j = 0; j < 14; j++) {
      const u = x - 2 + n(13),
        y = 96 + n(8);
      c.rect(u, y, 3, 105 - y, '#2c503b');
      c.rect(u, y, 2, 3, '#8ab648');
      if (j % 4 === 0) c.flower(u, y, gold);
    }
  }
  c.save(out + name + '.png');
}
house('guild', 12, '4f2432 8d3330 b8432e e36338 ff9951');
house('home', 8, '443043 773934 ab4730 e57939 ffb04f');
house('shop', 9, '27263b 374169 46618a 688caa 99c8cd');
house('weaver', 8, '3d293f 613856 914a64 bd6a75 fdaf88');
house('garden', 8, '21343e 28514f 327068 55a078 9ec982');
