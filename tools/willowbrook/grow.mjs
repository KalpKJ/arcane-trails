import { strip, palette, seededRandom } from './paint.mjs';
import { oak } from './oak.mjs';
const leaves = [
  '173d39 1e5743 2e7047 488c47 6eaa47 9cc94c d9e675',
  '183742 195043 206748 328654 53a753 86c354 c4df71',
  '2d3940 245444 447344 699446 92b843 bfd956 f9e982',
].map(palette);

for (let i = 0; i < 3; i++) strip('oak' + i, 56, 72, 5, (c, f) => oak(c, f, i, leaves[i]));
for (let type = 0; type < 4; type++)
  strip('tuft' + type, 20, 14, 5, (c, f) => {
    const rand = seededRandom(187 + type),
      n = (k) => Math.floor(rand() * k);
    c.ellipse(10, 11, 8, 2, '#274b4180');
    for (let j = 0; j < (type === 0 ? 5 : 8); j++) {
      const x = 4 + n(13),
        h = 2 + n(type === 0 ? 4 : 6),
        y = 10 + n(3),
        u = x + Math.round(((f - 2) * h) / 7) + n(5) - 2;
      c.line(x, y, u, y - h + 1, '#346b42', 2);
      c.line(x, y - 1, u, y - h, '#b2d655');
      if (type > 1 && j % 3 === 1)
        c.flower(u, y - h, ['#ffe486', '#fffadc', '#ff9376'][Math.floor(j / 3)]);
    }
  });
for (let type = 0; type < 2; type++)
  strip('garden' + type, 112, 44, 5, (c, f) => {
    const rand = seededRandom(400 + type),
      n = (k) => Math.floor(rand() * k);
    c.box(0, 12, 112, 32, '#8c5038');
    for (let x = 1; x < 110; x += 11) {
      c.box(x, 37, 11, 7, '#9c5b3e');
      c.rect(x + 1, 38, 9, 2, '#d79751');
      c.set(x + 2, 40, '#4a2f2c');
    }
    for (let j = 0; j < 2; j++) {
      const y = 18 + j * 15;
      c.rect(2, y - 4, 108, 8, '#5b3730');
      for (let i = 0; i < 10; i++) {
        const x = 6 + i * 11;
        c.ellipse(x, y + 3, 6, 3, '#432933');
        for (let k = 0; k < 9; k++) {
          const h = 4 + n(8),
            u = x + n(9) - 4 + Math.round(((f - 2) * h) / 10);
          c.line(x, y + 3, u, y - h, '#234a3a', 2);
          c.ellipse(u, y - h + 2, 2, 4, type ? '#408150' : '#609631');
          c.line(u - 2, y - h, u, y - h + 3, type ? '#8ccd79' : '#b8d851');
          if (k % 4 === 0) {
            c.rect(u, y - h - 2, 2, 5, type ? '#98429c' : '#df7233');
            c.rect(u - 1, y - h - 1, 2, 3, type ? '#d588fa' : '#ffce52');
            c.set(u, y - h - 2, '#fff1c4');
          }
        }
      }
    }
  });
