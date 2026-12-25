import type Phaser from 'phaser';

/**
 * Puts a body back under its sprite after a teleport. `reset()` alone leaves it at the frame's
 * corner, and catching it up without this moves the sprite by the body's offset after the step.
 */
export function settleBody(body: Phaser.Physics.Arcade.Body): void {
  body.updateFromGameObject();
  body.prev.copy(body.position);
  body.prevFrame.copy(body.position);
}
