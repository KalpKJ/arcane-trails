import { describe, expect, it } from 'vitest';
import { Pathfinder } from './pathfinding';

const maze = (rows: string[]) =>
  new Pathfinder(rows[0]?.length ?? 0, rows.length, (x, y) => rows[y]?.[x] === '.');
const at = (x: number, y: number) => ({ x: x * 16 + 8, y: y * 16 + 8 });

describe('Pathfinder', () => {
  it('goes straight when the way is clear', () => {
    const route = maze(['.....', '.....', '.....']).route(at(0, 1), at(4, 1));
    expect(route).toMatchObject({ clear: true, towards: at(4, 1), distance: 64 });
  });

  it('walks round water and gets there', () => {
    const paths = maze(['.....', '.###.', '.###.', '.....']);
    let here = at(0, 0);
    const goal = at(4, 3);
    for (let i = 0; i < 400 && Math.hypot(goal.x - here.x, goal.y - here.y) > 6; i++) {
      const route = paths.route(here, goal);
      expect(route).not.toBeNull();
      const { towards } = route!;
      const d = Math.hypot(towards.x - here.x, towards.y - here.y) || 1;
      here = {
        x: here.x + ((towards.x - here.x) / d) * 2,
        y: here.y + ((towards.y - here.y) / d) * 2,
      };
    }
    expect(Math.hypot(goal.x - here.x, goal.y - here.y)).toBeLessThanOrEqual(6);
  });

  it('says so when there is no way across', () => {
    expect(maze(['..#..', '..#..']).route(at(0, 0), at(4, 0))).toBeNull();
  });

  it('measures again when the target moves', () => {
    const paths = maze(['.....']);
    expect(paths.route(at(0, 0), at(4, 0))?.distance).toBe(64);
    expect(paths.route(at(0, 0), at(1, 0))?.distance).toBe(16);
  });
});
