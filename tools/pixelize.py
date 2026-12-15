#!/usr/bin/env python3
"""Turn a high-resolution AI image into something that can sit in a pixel-art game.

An image model gives you a 1024px illustration *of* pixel art: anti-aliased, hundreds of
colours, no fixed grid. This reduces it to a real pixel grid and a limited palette, which is
the difference between art that belongs in the game and art that looks pasted on.

    python tools/pixelize.py in.png out.png --width 480 --colors 32

It is a starting point, not a finish: open the result in Pixelorama or Krita and hand-clean the
edges and stray pixels. See docs/ART-PIPELINE.md.

Needs Pillow:  pip install pillow
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is not installed. Run: pip install pillow")


def pixelize(src: Path, dst: Path, width: int, colors: int, upscale: int) -> None:
    img = Image.open(src).convert("RGBA")
    height = round(img.height * width / img.width)

    # Box-filter down first: averaging over the block it replaces keeps detail that a straight
    # nearest-neighbour sample would simply miss, and the quantise step hardens it again.
    small = img.resize((width, height), Image.Resampling.BOX)

    # Quantise the colour, keeping alpha out of it so edges stay clean.
    rgb = small.convert("RGB").quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = rgb.convert("RGBA")
    out.putalpha(small.getchannel("A"))

    if upscale > 1:
        out = out.resize((width * upscale, height * upscale), Image.Resampling.NEAREST)

    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst)
    print(f"{src.name} {img.width}x{img.height} -> {dst} {width}x{height} at {colors} colours", end="")
    print(f", written at {upscale}x" if upscale > 1 else "")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("src", type=Path, help="the generated image")
    p.add_argument("dst", type=Path, help="where to write the result")
    p.add_argument("--width", type=int, default=480, help="target width in real pixels (default: 480, the game's)")
    p.add_argument("--colors", type=int, default=32, help="palette size (default: 32)")
    p.add_argument("--upscale", type=int, default=1, help="write it back out at Nx for inspection (default: 1)")
    a = p.parse_args()

    if a.width < 8:
        sys.exit("--width must be at least 8")
    if not 2 <= a.colors <= 256:
        sys.exit("--colors must be between 2 and 256")
    if not a.src.exists():
        sys.exit(f"no such file: {a.src}")

    pixelize(a.src, a.dst, a.width, a.colors, a.upscale)


if __name__ == "__main__":
    main()
