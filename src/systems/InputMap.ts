import Phaser from 'phaser';
import { normalize, type Vec2 } from '../utils/vector';

/** Every game action the player can trigger. Gameplay code reads actions, never raw keys. */
export type Action = 'up' | 'down' | 'left' | 'right' | 'attack' | 'dodge' | 'interact' | 'pause';

export type KeyBindings = Record<Action, string[]>;

/** Default keyboard bindings. Key names are Phaser KeyCodes names (e.g. 'W', 'UP', 'SPACE'). */
export const DEFAULT_BINDINGS: KeyBindings = {
  up: ['W', 'UP'],
  down: ['S', 'DOWN'],
  left: ['A', 'LEFT'],
  right: ['D', 'RIGHT'],
  attack: ['J'],
  dodge: ['SPACE', 'SHIFT'],
  interact: ['E'],
  pause: ['ESC', 'P'],
};

const ACTIONS = Object.keys(DEFAULT_BINDINGS) as Action[];

/**
 * Translates keyboard and mouse input into game actions.
 * Call `update()` once per frame before reading `justPressed`, so every reader
 * in that frame sees the same result.
 */
export class InputMap {
  private readonly keys = new Map<Action, Phaser.Input.Keyboard.Key[]>();
  private readonly pressedThisFrame = new Set<Action>();
  private pendingMouseAttack = false;
  private lastAttackFromMouse = false;

  constructor(
    private readonly scene: Phaser.Scene,
    bindings: KeyBindings = DEFAULT_BINDINGS,
  ) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is not available');

    for (const action of ACTIONS) {
      this.keys.set(
        action,
        bindings[action].map((name) => keyboard.addKey(name, true)),
      );
    }

    // Right-click will be used for abilities, so don't open the browser menu.
    scene.input.mouse?.disableContextMenu();
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
    });
  }

  /** Snapshot one-shot presses for this frame. */
  update(): void {
    this.pressedThisFrame.clear();
    for (const [action, keys] of this.keys) {
      // Check every key (no short-circuit) so each key's JustDown state is consumed.
      const pressed = keys.map((key) => Phaser.Input.Keyboard.JustDown(key));
      if (pressed.some(Boolean)) this.pressedThisFrame.add(action);
    }

    this.lastAttackFromMouse = false;
    if (this.pendingMouseAttack) {
      this.pressedThisFrame.add('attack');
      this.lastAttackFromMouse = true;
      this.pendingMouseAttack = false;
    }
  }

  isDown(action: Action): boolean {
    return this.keys.get(action)?.some((key) => key.isDown) ?? false;
  }

  justPressed(action: Action): boolean {
    return this.pressedThisFrame.has(action);
  }

  /** Unit-length movement direction from the movement keys, or (0, 0). */
  moveVector(): Vec2 {
    const x = Number(this.isDown('right')) - Number(this.isDown('left'));
    const y = Number(this.isDown('down')) - Number(this.isDown('up'));
    return normalize({ x, y });
  }

  /** If this frame's attack came from the mouse, the world position that was clicked. */
  mouseAimPoint(): Vec2 | null {
    if (!this.lastAttackFromMouse) return null;
    const pointer = this.scene.input.activePointer;
    return { x: pointer.worldX, y: pointer.worldY };
  }

  /** Release all keys, e.g. when the game is paused so nothing stays "held". */
  reset(): void {
    for (const keys of this.keys.values()) keys.forEach((key) => key.reset());
    this.pressedThisFrame.clear();
    this.pendingMouseAttack = false;
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (pointer.leftButtonDown()) this.pendingMouseAttack = true;
  }
}
