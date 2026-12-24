import { PLAYER } from '../data/player';
import { CLIPS } from '../data/visuals';

/** Zero-based footfall phase shared by a turn and a change of gait. */
export function stride(index: number, from: number, to: number) {
  return Math.floor(((index % from) * to) / from);
}

export function releaseMs(ability: boolean) {
  return ((ability ? 3 : 2) * 1000) / CLIPS.attack.fps;
}

/** Hold the draw for a special, then spend the remainder of the same clip following through. */
export function attackPose(age: number, ability: boolean) {
  const release = releaseMs(ability);
  if (age < release) return age < 1000 / CLIPS.attack.fps ? 0 : 1;
  const follow = CLIPS.attack.columns - 2;
  return (
    2 +
    Math.min(
      follow - 1,
      Math.floor((follow * (age - release)) / (PLAYER.attackRecoveryMs - release)),
    )
  );
}

/** Short push and long brake. The integral of the two linear segments is one. */
export function dashFactor(t: number) {
  return Math.max(0, t < 0.2 ? 0.6 + 2 * t : (1 - t) / 0.8) / 0.56;
}
export const staggerFactor = (t: number) => Math.max(0, 1 - t) ** 2;
export const arcHeight = (t: number) => 4 * t * (1 - t) * 42;
export const rushLength = (speed: number, durationMs: number) => (speed * durationMs) / 1000;

/** Test the shot against the torso and feet, without enlarging ground collisions. */
export function hitsSprite(
  point: { x: number; y: number },
  radius: number,
  feet: { left: number; right: number; top: number; bottom: number },
  torso: number,
  overhang = 0,
) {
  const dx = Math.max(feet.left - overhang - point.x, 0, point.x - feet.right - overhang);
  const dy = Math.max(feet.top - torso - point.y, 0, point.y - feet.bottom);
  return dx * dx + dy * dy <= radius * radius;
}
