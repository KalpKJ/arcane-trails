// Run from a disposable development checkpoint while World is active.
// See docs/qa/phase-4.md. Nothing imports this module in the shipped game.
const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function checkCollisions(game) {
  const world = game.scene.keys.World;
  if (!world?.scene.isActive()) throw new Error('Enter a map first');
  const layers = world.children.list.filter((obj) => obj.layer?.data && obj.tilemap);
  const { width, height, tileWidth, tileHeight } = layers[0].tilemap;
  const blocked = (x, y) => layers.some((layer) => layer.getTileAt(x, y)?.collides);
  const probe = world.physics.add.image(0, 0, '__WHITE').setVisible(false);
  const body = probe.body;
  body.setSize(world.player.body.width, world.player.body.height);
  const failures = [];
  let tests = 0;
  // Start a pixel short of the face and advance two pixels. Separation should
  // permit at most the first pixel. Check the normal, not the rendered outline.
  function hit(cx, cy, halfWidth, halfHeight, dx, dy, targets, label) {
    const x = cx - dx * (halfWidth + body.halfWidth + 1);
    const y = cy - dy * (halfHeight + body.halfHeight + 1);
    body.resetFlags();
    body.position.set(x - body.halfWidth, y - body.halfHeight);
    body.prev.copy(body.position);
    body.velocity.set(dx * 120, dy * 120);
    body.update(1 / 60);
    const contact = world.physics.collide(probe, targets);
    const travel =
      (body.position.x + body.halfWidth - x) * dx + (body.position.y + body.halfHeight - y) * dy;
    if (!contact || travel > 1.001) failures.push({ label, x, y, dx, dy, travel });
    tests++;
  }
  try {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (!blocked(x, y)) continue;
        for (const [dx, dy] of directions) {
          if (
            x - dx < 0 ||
            x - dx >= width ||
            y - dy < 0 ||
            y - dy >= height ||
            blocked(x - dx, y - dy)
          )
            continue;
          hit(
            (x + 0.5) * tileWidth,
            (y + 0.5) * tileHeight,
            tileWidth / 2,
            tileHeight / 2,
            dx,
            dy,
            layers,
            'tile',
          );
        }
      }
    }
    const tileFaces = tests;
    for (const obj of [...world.chests, ...world.dungeon.solids, ...world.npcs]) {
      if (!obj.body?.enable) continue;
      const { center, halfWidth, halfHeight } = obj.body;
      for (const [dx, dy] of directions) {
        hit(
          center.x,
          center.y,
          halfWidth,
          halfHeight,
          dx,
          dy,
          obj,
          obj.def?.id ?? obj.texture?.key ?? 'solid',
        );
      }
    }
    return { map: world.variant, tileFaces, objectFaces: tests - tileFaces, failures };
  } finally {
    probe.destroy();
  }
}
