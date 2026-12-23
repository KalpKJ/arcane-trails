import { it, expect, vi } from 'vitest';
import { Lighting } from '../src/systems/Lighting';
import { EventEmitter } from 'node:events';

vi.mock('../src/config', () => ({
  GAME_WIDTH: 480,
  GAME_HEIGHT: 270,
  OVERLAY_ORIGIN: { x: 0, y: 0 },
}));
vi.mock('phaser', () => ({
  default: {
    Renderer: { Events: { RESTORE_WEBGL: 'restore' } },
    GameObjects: {
      Image: class {
        width = 128;
        setPosition(x, y) {
          this.x = x;
          this.y = y;
          return this;
        }
        setScale(scale) {
          this.scaleX = scale;
          return this;
        }
        destroy() {}
      },
    },
  },
}));

it('redraws darkness only when the visible mask changes or WebGL is restored', () => {
  const renderer = new EventEmitter();
  const layer = Object.assign(new EventEmitter(), {
    setOrigin() {
      return this;
    },
    setScrollFactor() {
      return this;
    },
    setDepth() {
      return this;
    },
    clear: vi.fn(),
    fill: vi.fn(),
    erase: vi.fn(),
    render: vi.fn(),
  });
  const lighting = new Lighting({ renderer, add: { renderTexture: () => layer } });
  const camera = { worldView: { x: 0, y: 0, right: 480, bottom: 270 } };
  const draw = (...lights) => lighting.update(camera, lights);
  draw();
  draw();
  expect(layer.render).toHaveBeenCalledTimes(1);
  const lamp = { x: 100, y: 100, radius: 60 };
  draw(lamp);
  draw({ ...lamp, x: 100.2 }, { ...lamp, x: -100 });
  expect(layer.render).toHaveBeenCalledTimes(2);
  camera.worldView.x++;
  draw(lamp);
  lamp.radius++;
  draw(lamp);
  draw(lamp, { ...lamp, y: 32 });
  draw(lamp);
  expect(layer.render).toHaveBeenCalledTimes(6);
  renderer.emit('restore');
  draw(lamp);
  expect(layer.render).toHaveBeenCalledTimes(7);
  layer.emit('destroy');
  expect(renderer.listenerCount('restore')).toBe(0);
});
