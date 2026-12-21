#!/usr/bin/env python3
"""Turn the 32x32 PixelLab item art into the two sizes the game draws.

    python tools/build-item-icons.py <source-dir> [out-dir]

Writes <name>.png at 32 px for the inventory, where there is room for the art as
drawn, and <name>-small.png at 20 px for the item lying on the ground, where 32 px
is nearly as tall as the chest it fell out of.

Nearest-neighbour halving to 16 px was the obvious route and it does not work: it
drops every other pixel, which costs 11-22% of them and turns the arrowheads and
the arrow into mush. Area-averaging keeps the silhouette but invents colours that
were never in the palette, so each pixel is snapped back onto the colours the
source actually used. The result reads as the same object at a smaller size.
"""

import sys
from pathlib import Path

from PIL import Image

INVENTORY = 32
GROUND = 20
# Below this, an averaged edge pixel is treated as background rather than a faint fringe.
ALPHA_FLOOR = 110


def palette_of(image):
    return list({pixel for pixel in image.getdata() if pixel[3] > 0})


def resize(image, size):
    """Area-average down to `size`, then force every pixel back onto the source palette."""
    out = image.resize((size, size), Image.BOX)
    pixels = out.load()
    palette = palette_of(image)
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = pixels[x, y]
            if a < ALPHA_FLOOR:
                pixels[x, y] = (0, 0, 0, 0)
                continue
            near = min(palette, key=lambda c: (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2)
            pixels[x, y] = (near[0], near[1], near[2], 255)
    return out


def main(argv):
    source = Path(argv[0])
    out = Path(argv[1] if len(argv) > 1 else "public/assets/sprites/items")
    out.mkdir(parents=True, exist_ok=True)
    for path in sorted(source.glob("*.png")):
        image = Image.open(path).convert("RGBA")
        if image.size != (INVENTORY, INVENTORY):
            raise SystemExit(f"{path.name} is {image.size}, expected {INVENTORY}x{INVENTORY}")
        image.save(out / path.name)
        resize(image, GROUND).save(out / f"{path.stem}-small.png")
        print(f"{path.stem}: {INVENTORY}px and {GROUND}px")


if __name__ == "__main__":
    main(sys.argv[1:])
