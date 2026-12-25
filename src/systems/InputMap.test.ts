import { EventEmitter } from 'eventemitter3';
import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import { InputMap } from './InputMap';
import { GameEvent } from '../events';

// Use Phaser's event emitter without booting a renderer in Node.
vi.mock('phaser', () => ({
  default: {
    Core: { Events: { BLUR: 'blur', HIDDEN: 'hidden' } },
    Scenes: { Events: { PAUSE: 'pause', SLEEP: 'sleep', SHUTDOWN: 'shutdown' } },
    Input: {
      Events: { POINTER_DOWN: 'pointerdown', POINTER_MOVE: 'pointermove' },
      Keyboard: {
        Events: { ANY_KEY_DOWN: 'keydown' },
        KeyCodes: { D: 68, A: 65, SPACE: 32, TAB: 9 },
        JustDown: (key: { fresh: boolean }) => {
          const down = key.fresh;
          key.fresh = false;
          return down;
        },
      },
    },
  },
}));

function createMap(gameEvents = new EventEmitter()) {
  const events = new EventEmitter();
  const codes: Record<string, number> = { D: 68, A: 65, SPACE: 32, TAB: 9 };
  const keys: Record<number, { keyCode: number; isDown: boolean; fresh: boolean; reset(): void }> =
    {};
  const keyboard = Object.assign(new EventEmitter(), {
    keys,
    addKey(name: string) {
      const keyCode = (codes[name] ??= 100 + Object.keys(codes).length);
      return (keys[keyCode] ??= {
        keyCode,
        isDown: false,
        fresh: false,
        reset() {
          this.isDown = this.fresh = false;
        },
      });
    },
  });
  const pointer = {
    x: 40,
    y: 30,
    button: 0,
    leftButtonDown: () => true,
    rightButtonDown: () => false,
  };
  const input = Object.assign(new EventEmitter(), { keyboard, activePointer: pointer });
  const map = new InputMap({
    events,
    game: { events: gameEvents },
    input,
    cameras: { main: { getWorldPoint: (x: number, y: number) => ({ x, y }) } },
  } as unknown as Phaser.Scene);
  const down = (event: { keyCode: number; repeat?: boolean }) => {
    const key = keys[event.keyCode];
    if (key.isDown) return;
    key.fresh = key.isDown = true;
    keyboard.emit('keydown', event);
  };
  return {
    map,
    events,
    down,
    up: (code: number) => keys[code].reset(),
    click: (button = 0) => input.emit('pointerdown', { ...pointer, button }),
    move: () => input.emit('pointermove', pointer),
  };
}

describe('input across frames and scene changes', () => {
  it('aims an ability at the cursor until the player attacks from the keyboard', () => {
    const { map, move, down } = createMap();
    expect(map.mouseAimFor('ability1')).toBeNull();
    move();
    expect(map.mouseAimFor('ability1')).toEqual({ x: 40, y: 30 });
    down({ keyCode: 32 });
    map.update();
    expect(map.mouseAimFor('ability1')).toBeNull();
  });

  it('ignores right-clicks and keeps left-click attacks', () => {
    const { map, events, click } = createMap();
    click(2);
    map.update();
    expect(map.justPressed('ability1')).toBe(false);
    expect(map.justPressed('attack')).toBe(false);
    click();
    map.update();
    expect(map.justPressed('attack')).toBe(true);
    events.emit('shutdown');
  });

  it('clears movement before a browser menu can swallow key releases', () => {
    const game = new EventEmitter();
    const { map, events, down, click } = createMap(game);
    down({ keyCode: 68 });
    click();
    game.emit(GameEvent.InputInterrupted);
    map.update();
    expect(map.moveVector().x).toBe(0);
    expect(map.justPressed('attack')).toBe(false);
    down({ keyCode: 65 });
    expect(map.moveVector().x).toBe(-1);
    events.emit('shutdown');
    expect(game.listenerCount(GameEvent.InputInterrupted)).toBe(0);
  });

  it('delivers a quick press once even if released before the frame', () => {
    const { map, events, down, up } = createMap();
    const event = { keyCode: 32 };
    down(event);
    up(32);
    map.update();
    expect(map.justPressed('attack')).toBe(true);
    expect(map.isHeld('attack')).toBe(false);
    map.update();
    expect(map.justPressed('attack')).toBe(false);
    events.emit('shutdown');
  });

  it('keeps continuous movement until release without repeating the press', () => {
    const { map, events, down, up } = createMap();
    down({ keyCode: 68 });
    map.update();
    expect(map.justPressed('right')).toBe(true);
    down({ keyCode: 68, repeat: true });
    map.update();
    expect(map.justPressed('right')).toBe(false);
    expect(map.moveVector()).toEqual({ x: 1, y: 0 });
    up(68);
    expect(map.moveVector()).toEqual({ x: 0, y: 0 });
    events.emit('shutdown');
  });

  it('keeps Shift+Tab in the game when sprinting into the inventory', () => {
    const { map, events, down, up } = createMap();
    const tab = { keyCode: 9, shiftKey: true, preventDefault: vi.fn() };
    down(tab);
    up(9);
    map.update();
    expect(tab.preventDefault).toHaveBeenCalledOnce();
    expect(map.justPressed('inventory')).toBe(true);
    const shortcut = { ...tab, ctrlKey: true, preventDefault: vi.fn() };
    down(shortcut);
    expect(shortcut.preventDefault).not.toHaveBeenCalled();
    events.emit('shutdown');
  });

  it.each(['blur', 'hidden', 'pause', 'sleep'])(
    'drops old input on %s and accepts fresh presses',
    (boundary) => {
      const game = new EventEmitter();
      const { map, events, down, click } = createMap(game);
      const right = { keyCode: 68 };
      down(right);
      click();
      expect(map.moveVector().x).toBe(1);
      expect(map.isHeld('attack')).toBe(true);
      (boundary === 'blur' || boundary === 'hidden' ? game : events).emit(boundary);
      map.update();
      expect(map.moveVector().x).toBe(0);
      expect(map.isHeld('attack')).toBe(false);
      expect(map.justPressed('attack')).toBe(false);
      down(right); // Phaser can replay queued DOM events within the same frame.
      down({ keyCode: 68, repeat: true });
      down({ keyCode: 65 });
      map.update();
      expect(map.moveVector().x).toBe(-1);
      expect(map.justPressed('right')).toBe(false);
      click();
      expect(map.isHeld('attack')).toBe(true);
      events.emit('shutdown');
    },
  );

  it('keeps the world listening after a menu closes and removes listeners on shutdown', () => {
    const game = new EventEmitter();
    const world = createMap(game);
    createMap(game).events.emit('shutdown');
    world.down({ keyCode: 68 });
    game.emit('blur');
    expect(world.map.moveVector().x).toBe(0);
    world.events.emit('shutdown');
    expect(game.listenerCount('blur')).toBe(0);
    expect(game.listenerCount('hidden')).toBe(0);
  });
});
