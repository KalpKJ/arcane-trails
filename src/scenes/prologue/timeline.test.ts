import { describe, it, expect } from 'vitest';
import { BLAST, BLACK, MORNING, RETURN, DURATION, captionAt, captions } from './timeline';

describe('New Game cinematic', () => {
  it('leaves a full second of black between the blast and the bedroom', () => {
    expect(MORNING - BLACK).toBe(1);
    expect(captionAt(BLAST - 0.01)?.[2]).toContain('misery');
    for (let frame = BLAST * 30; frame <= MORNING * 30; frame++)
      expect(captionAt(frame / 30)).toBeUndefined();
  });
  it('can seek in either direction without overlapping subtitles', () => {
    let previous = 0;
    for (const cue of captions) {
      const [start, end] = cue;
      expect(start).toBeGreaterThanOrEqual(previous);
      expect(end).toBeGreaterThan(start);
      expect(captionAt(end)).not.toBe(cue);
      expect(captionAt(start)).toBe(cue);
      previous = end;
    }
    expect(previous).toBeLessThanOrEqual(RETURN);
    expect(RETURN).toBeLessThan(DURATION);
  });
});
