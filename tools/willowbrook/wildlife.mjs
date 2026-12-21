import { strip, ink } from './paint.mjs';
strip('swallow', 20, 16, 5, (c, f) => {
  const h = [1, 5, 9, 14, 15][f];
  for (const [x, y] of [
    [9, 7],
    [7, 8],
  ]) {
    c.line(x, y, x - 4, h, ink, 2);
    c.line(x + 1, y, x - 1, h, ink, 2);
    c.line(x - 1, h, x - 3, h, '#547699');
  }
  c.line(0, 6, 6, 8, ink);
  c.line(1, 11, 7, 8, ink);
  c.ellipse(10, 9, 6, 3, '#252844');
  c.ellipse(12, 10, 4, 2, '#f7dc9f');
  c.ellipse(14, 7, 3, 3, ink);
  c.set(15, 6, '#fff7dd');
  c.rect(16, 7, 3, 1, '#ff9341');
  c.line(6, 8, 10, 8, '#4f7393');
});
strip('robin', 16, 13, 3, (c, f) => {
  const h = [4, 6, 10][f];
  c.line(1, 4, 5, 7, ink, 2);
  c.ellipse(7, 8, 5, 4, ink);
  c.ellipse(8, 8, 4, 3, '#ff8653');
  c.ellipse(6, 7, 3, 2, '#835340');
  c.ellipse(10, h, 3, 3, ink);
  c.rect(12, h, 3, 1, '#ffc756');
  c.set(11, h - 1, '#ffffe3');
  c.rect(6, 11, 1, 2, ink);
  c.rect(9, 11, 1, 2, ink);
});
for (let kind = 0; kind < 2; kind++)
  strip('butterfly' + kind, 14, 12, 4, (c, f) => {
    const w = [1, 3, 5, 4][f];
    for (const dir of [-1, 1]) {
      const x = 7 + dir * Math.ceil(w * 0.6);
      c.ellipse(x, 4, Math.ceil(w * 0.6), 4, ink);
      c.ellipse(x, 8, Math.ceil(w * 0.5), 2, ink);
      c.ellipse(x, 4, Math.max(1, Math.ceil(w * 0.6) - 1), 3, kind ? '#ff984b' : '#5ae2ee');
      c.rect(x - 1, 7, 2, 2, kind ? '#ffcf47' : '#5199e8');
      c.set(x, 3, '#fffde6');
    }
    c.rect(6, 3, 2, 6, ink);
  });
strip('bee', 8, 7, 2, (c, f) => {
  c.rect(1, 3, 6, 3, ink);
  c.rect(2, 3, 2, 3, '#ffca34');
  c.rect(5, 3, 1, 3, '#ffca34');
  c.rect(1, 1 + f, 3, 2, '#fffde6');
  c.rect(5, f, 2, 3, '#dfffff');
});
strip('smoke', 26, 23, 6, (c, i) => {
  const r = 2 + i;
  for (const [x, y, s] of [
    [10, 12, r],
    [16, 10, r],
    [13, 14, r],
    [12, 8, r - 1],
  ]) {
    c.ellipse(x, y, s, s, '#ddd2bd');
    c.ellipse(x - 1, y - 2, s - 1, s - 1, '#fff4d9');
  }
});
strip('ledger', 16, 13, 4, (c, f) => {
  for (const x of [0, 7]) {
    c.box(x, 3, 9, 10, '#963e2c');
    c.rect(x + 1, 3, 6, 7, '#ffe6a6');
    for (const y of [5, 7]) c.rect(x + 2, y, 4, 1, '#b08454');
  }
  const x = 8 + [5, 2, -2, -5][f];
  c.line(7, 9, x, 8, '#f5ca7c');
  c.line(7, 3, x, 1, '#ffe7a9');
  for (let i = 0; i < 6; i++) c.line(7, 3 + i, x, 2 + i, '#fff5cf');
  c.rect(0, 8, 3, 3, '#ecab7a');
  c.rect(13, 8, 3, 3, '#ecab7a');
});

// Paint translucent streaks once instead of issuing hundreds of draw calls per tree.
strip('sun', 128, 144, 1, (c) => {
  for (const [dx, w] of [
    [0, 5],
    [11, 14],
    [31, 4],
  ]) {
    for (let j = 0; j < 72; j++) {
      const alpha = Math.round(48 * Math.sin((j * Math.PI) / 72))
        .toString(16)
        .padStart(2, '0');
      c.rect(dx + Math.floor(j * 0.96), 2 * j, w + Math.floor(j / 7), 2, '#fff0a5' + alpha);
    }
  }
});
