// The walking sheet uses the same feet anchor as the armoured characters.
import { PixelCanvas } from './lib/pixel-canvas.mjs';
const ink = '#211824',
  hair = '#533027',
  shine = '#975235',
  skin = '#efa66b',
  shadow = '#b56242',
  lit = '#ffca89',
  blue = '#32537c',
  navy = '#203251';
let sheet = new PixelCanvas(144, 192);
const rect = (...args) => sheet.rect(...args);
function head(x, y, dir, asleep = false) {
  const side = dir === 1 ? -1 : dir === 2 ? 1 : 0;
  sheet.ellipse(x, y, 6, 6, ink);
  sheet.ellipse(x, y, 5, 5, dir === 3 ? hair : skin);
  rect(x - 5, y - 5, 10, 4, hair);
  rect(x - 4, y - 6, 7, 2, ink);
  rect(x - 3, y - 5, 5, 1, shine);
  rect(x - 4, y - 4, 2, 2, shine);
  rect(x - 1, y - 3, 2, 3, hair);
  if (dir === 3) {
    rect(x - 5, y - 1, 10, 4, hair);
    return;
  }
  for (const s of [-1, 1]) {
    if (!side || s === side) rect(x + s * (side ? 3 : 2) - 1, y + 1, 2, asleep ? 1 : 2, ink);
    if (!side || s !== side) rect(x + (s === 1 ? 3 : -5), y - 2, 2, 3, hair);
  }
  rect(x - 1 + side, y + 4, 2, 1, shadow);
}
// A stroke between joints keeps the silhouette continuous while sitting up.
function limb(a, b, width, col) {
  const n = Math.max(1, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  for (let i = 0; i <= n; i++) {
    const x = Math.round(a[0] + ((b[0] - a[0]) * i) / n),
      y = Math.round(a[1] + ((b[1] - a[1]) * i) / n);
    rect(x - Math.floor(width / 2), y - Math.floor(width / 2), width, width, col);
  }
}
function pose(x, y, dir, step, lean = 0, sit = 0, asleep = false) {
  const side = dir === 1 ? -1 : dir === 2 ? 1 : 0;
  const dx = -Math.sin(lean),
    dy = Math.cos(lean);
  const joint = (u, v) => [Math.round(x + u * dy - v * dx), Math.round(y + u * dx + v * dy)];
  const w = side ? 2 : 3;
  for (const s of [-1, 1]) {
    const foot = joint(
      s * w + side * s * step * 4 + sit * 6,
      12 + (side ? 0 : step * s * 2) - sit * 7,
    );
    const knee = joint(s * w + side * s * step * 2 + sit * 5, 5 - sit * 4);
    limb(knee, foot, 5, ink);
    limb(knee, foot, 3, s === 1 ? skin : shadow);
    limb(joint(s * w, -1), knee, 6, ink);
    limb(joint(s * w, -1), knee, 4, s > 0 ? blue : navy);
  }
  limb(joint(0, -8), joint(0, -2), 10, ink);
  limb(joint(0, -8), joint(0, -2), 8, skin);
  limb(joint(-3, -8), joint(-3, -3), 2, shadow);
  limb(joint(-3, 0), joint(3, 0), 4, navy);
  limb(joint(-4, -2), joint(3, -2), 1, '#6994ad');
  for (const s of [-1, 1]) {
    if (side && s !== side) continue;
    const a = joint(side ? 0 : s * 5, -10);
    const b = joint((side ? 0 : s * 6) - side * s * step * 4, 0 - sit * 3);
    limb(a, b, 5, ink);
    limb(a, b, 3, shadow);
    limb(a, joint(side ? 0 : s * 6, -6), 3, skin);
    limb(b, b, 3, lit);
  }
  head(...joint(0, -16), dir, asleep);
}
for (let d = 0; d < 4; d++)
  for (const [i, step] of [0, -1, 1].entries())
    pose(24 + i * 48, 27 + d * 48 + (step ? 1 : 0), d, step);
sheet.save('public/assets/sprites/morning.png');
// Anchor the hips to the mattress, then swing the legs over the edge and stand.
sheet = new PixelCanvas(64 * 8, 80 * 8);
const keys = [
  [0, 132, 116, 1.57, 0],
  [9, 132, 115, 1.57, 0],
  [16, 132, 116, 1.57, 0],
  [21, 132, 116, 1.39, 0.3],
  [28, 133, 116, 0.54, 1],
  [32, 134, 116, 0.08, 1],
  [36, 140, 123, 0, 0.55],
  [39, 144, 130, 0, 0.25],
  [42, 145, 131, 0, 0.25],
  [46, 146, 130, 0, 0.26],
  [51, 148, 134, 0.17, 0.3],
  [56, 151, 147, 0.05, 0.18],
  [59, 152, 156, 0, 0.12],
  [63, 152, 155, 0, 0],
];
for (let i = 0; i < 64; i++) {
  const k = keys.findIndex((a) => a[0] >= i),
    a = keys[Math.max(0, k - 1)],
    b = keys[k];
  const t = (i - a[0]) / (b[0] - a[0] || 1);
  const at = (j) => a[j] + (b[j] - a[j]) * t;
  pose(
    (i % 8) * 64 + Math.round(at(1)) - 108,
    Math.floor(i / 8) * 80 + Math.round(at(2)) - 92,
    i < 35 ? 2 : 0,
    0,
    at(3),
    at(4),
    i < 15,
  );
}
sheet.save('public/assets/sprites/waking.png');
