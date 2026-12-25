import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EFFECTS } from '../src/data/effects.ts';

describe('effect sheets', () => {
  it.each(Object.entries(EFFECTS))('%s matches its painted strip', (key, sheet) => {
    // A PNG states its size in the header, at bytes 16 and 20.
    const png = readFileSync(`public/assets/effects/${key}.png`);
    const [width, height] = sheet.frame;
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width * sheet.frames, height]);
    expect(sheet.anchor[0]).toBeLessThan(width);
    expect(sheet.anchor[1]).toBeLessThan(height);
  });
});
