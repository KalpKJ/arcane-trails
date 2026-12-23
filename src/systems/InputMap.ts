import Phaser from 'phaser';
import { normalize, type Vec2 } from '../utils/vector';
import { DEFAULT_BINDINGS, type Action, type KeyBindings } from './bindings';
import { settings } from './settings';

export { DEFAULT_BINDINGS, type Action, type KeyBindings };

/** Mouse buttons that also trigger actions. Mouse presses aim at the cursor. */
const MOUSE_BUTTONS: Partial<Record<Action, 'left' | 'right'>> = {
  attack: 'left',
  ability1: 'right',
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
  private readonly pendingKeys = new Set<number>();
  private readonly seenDowns = new WeakSet<KeyboardEvent>();
  private readonly heldMouse = new Set<Action>();
  private readonly pendingMousePresses = new Set<Action>();
  private readonly mousePressedThisFrame = new Set<Action>();

  constructor(private readonly scene: Phaser.Scene) {
    if (!scene.input.keyboard) throw new Error('Keyboard input is not available');
    this.setBindings(settings.get().bindings);

    // Follow key remapping from the settings screen without restarting the scene.
    const unsubscribe = settings.subscribe((next) => this.setBindings(next.bindings));

    // Phaser 4.2 can remove other scenes' shared resetKeys handler when a menu
    // shuts down. Own the reset for the full lifetime of this input map.
    const gameEvents = scene.game.events;
    const keyboard = scene.input.keyboard;
    gameEvents.on(Phaser.Core.Events.BLUR, this.reset, this);
    gameEvents.on(Phaser.Core.Events.HIDDEN, this.reset, this);
    scene.events.on(Phaser.Scenes.Events.PAUSE, this.reset, this);
    scene.events.on(Phaser.Scenes.Events.SLEEP, this.reset, this);
    keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.onKeyDown, this);

    // Right-click is an ability, so don't open the browser menu.
    scene.input.mouse?.disableContextMenu();
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubscribe();
      gameEvents.off(Phaser.Core.Events.BLUR, this.reset, this);
      gameEvents.off(Phaser.Core.Events.HIDDEN, this.reset, this);
      scene.events.off(Phaser.Scenes.Events.PAUSE, this.reset, this);
      scene.events.off(Phaser.Scenes.Events.SLEEP, this.reset, this);
      keyboard.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.onKeyDown, this);
      scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
    });
  }

  /** Points every action at its keys. Unknown key names fall back to the defaults. */
  setBindings(bindings: KeyBindings): void {
    const keyboard = this.scene.input.keyboard;
    if (!keyboard) return;
    const codes = Phaser.Input.Keyboard.KeyCodes as Record<string, number>;
    this.keys.clear();
    for (const action of ACTIONS) {
      const names = bindings[action].filter((name) => name in codes);
      const usable = names.length > 0 ? names : DEFAULT_BINDINGS[action];
      this.keys.set(
        action,
        usable.map((name) => keyboard.addKey(name, true)),
      );
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    // Phaser leaves modified shortcuts to the browser. Sprint + inventory
    // would move focus out of the game before the next update.
    if (
      event.keyCode === Phaser.Input.Keyboard.KeyCodes.TAB &&
      event.shiftKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey &&
      this.keys.get('inventory')?.some((key) => key.keyCode === event.keyCode)
    )
      event.preventDefault();

    // For bound keys Phaser emits this only on an up-to-down transition. After a
    // reset, OS repeats and same-frame replays must not begin a new hold.
    if (event.repeat || this.seenDowns.has(event)) {
      this.scene.input.keyboard?.keys[event.keyCode]?.reset();
      return;
    }
    this.seenDowns.add(event);
    // Key.onUp clears JustDown, so save the edge even for a sub-frame tap.
    this.pendingKeys.add(event.keyCode);
  }

  /** Snapshot one-shot presses for this frame. */
  update(): void {
    this.pressedThisFrame.clear();
    this.mousePressedThisFrame.clear();

    for (const [action, keys] of this.keys) {
      if (keys.some((key) => this.pendingKeys.has(key.keyCode))) this.pressedThisFrame.add(action);
    }
    this.pendingKeys.clear();

    for (const action of this.pendingMousePresses) {
      this.pressedThisFrame.add(action);
      this.mousePressedThisFrame.add(action);
    }
    this.pendingMousePresses.clear();
  }

  /** True while any key (or mouse button) for the action is held down. */
  isHeld(action: Action): boolean {
    return this.isKeyHeld(action) || this.isMouseHeld(action);
  }

  justPressed(action: Action): boolean {
    return this.pressedThisFrame.has(action);
  }

  /** Unit-length movement direction from the movement keys, or (0, 0). */
  moveVector(): Vec2 {
    const x = Number(this.isKeyHeld('right')) - Number(this.isKeyHeld('left'));
    const y = Number(this.isKeyHeld('down')) - Number(this.isKeyHeld('up'));
    return normalize({ x, y });
  }

  /**
   * The world position of the cursor if the mouse is what is triggering `action` this frame,
   * otherwise null (keyboard attacks aim where the player is facing).
   */
  mouseAimFor(action: Action): Vec2 | null {
    if (!this.mousePressedThisFrame.has(action) && !this.isMouseHeld(action)) return null;
    const pointer = this.scene.input.activePointer;
    // Convert from screen space every time: the camera may have moved since the last mouse event.
    const point = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return { x: point.x, y: point.y };
  }

  /** Release all keys, e.g. when the game is paused so nothing stays "held". */
  reset(): void {
    for (const keys of this.keys.values()) keys.forEach((key) => key.reset());
    this.pressedThisFrame.clear();
    this.pendingKeys.clear();
    this.heldMouse.clear();
    this.pendingMousePresses.clear();
    this.mousePressedThisFrame.clear();
  }

  private isKeyHeld(action: Action): boolean {
    return this.keys.get(action)?.some((key) => key.isDown) ?? false;
  }

  private isMouseHeld(action: Action): boolean {
    const button = MOUSE_BUTTONS[action];
    // Phaser shares the pointer across scenes. Require a press in this scene
    // since its last reset, even if the browser never sent a mouse-up.
    if (!button || !this.heldMouse.has(action)) return false;
    const pointer = this.scene.input.activePointer;
    return button === 'left' ? pointer.leftButtonDown() : pointer.rightButtonDown();
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    for (const [action, button] of Object.entries(MOUSE_BUTTONS) as [Action, string][]) {
      if (pointer.button !== (button === 'left' ? 0 : 2)) continue;
      this.heldMouse.add(action);
      this.pendingMousePresses.add(action);
    }
  }
}
