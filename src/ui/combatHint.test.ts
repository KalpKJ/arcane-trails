import { expect, it } from 'vitest';
import { combatHint } from './combatHint';

it('only offers the second action when it can be used', () => {
  expect(combatHint(false)).toContain('Space');
  expect(combatHint(false)).not.toContain('ability');
  expect(combatHint(true)).toContain('R ability');
  expect(combatHint(true)).not.toContain('Right-click');
});
