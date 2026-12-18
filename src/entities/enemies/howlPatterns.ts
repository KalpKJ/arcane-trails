import type { Vec2 } from '../../utils/vector';

export const CLAW_ARC = Math.PI * 0.39;
export const HOWL_GAP = 0.48;
export const WAVE_SPEED = 132;
export const PACK_SPEED = 238;
export const LANE_WIDTH = 24;

export function insideArc(origin: Vec2, target: Vec2, direction: number, halfAngle: number) {
  const x = target.x - origin.x,
    y = target.y - origin.y;
  return (
    x * Math.cos(direction) + y * Math.sin(direction) >= Math.hypot(x, y) * Math.cos(halfAngle)
  );
}

// Sweep the distance travelled since the previous frame so a stalled frame cannot skip a hit.
export function crossed(previous: number, current: number, value: number, padding: number) {
  return (
    value >= Math.min(previous, current) - padding && value <= Math.max(previous, current) + padding
  );
}
