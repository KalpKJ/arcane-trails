#!/usr/bin/env python3
"""Lay out the Redwash creatures and props from their PixelLab pictures.

    python tools/build-redwash-art.py <source-dir>

thresher.png: 64x48 frames. 0 asleep, 1 standing, 2 to 5 running.
rootling.png: 32x32 frames. 0 crouched, 1 to 4 running, 5 to 8 digging.
Props are trimmed to their own size, so each stands on its bottom edge.
"""

import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).parent.parent / "public/assets"
PROPS = "ribs stag skulls tree reeds arch lamp stone satchel cloth cart sign fungus boulder antlers gate".split()
# How much of the sleeping beast is under the mud.
SUNK = 13


def main(source):
    read = lambda name: Image.open(Path(source) / f"{name}.png").convert("RGBA")
    asleep = Image.new("RGBA", (64, 48))
    lying = read("bs5")
    asleep.paste(lying.crop((0, 0, 64, 47 - SUNK)), (0, SUNK))
    # A lip of mud where it goes under.
    for x in range(64):
        if any(asleep.getpixel((x, y))[3] for y in range(43, 47)):
            asleep.putpixel((x, 46), (44, 16, 22, 255))
            asleep.putpixel((x, 47), (78, 26, 32, 255))
    strip([asleep, *(read(f"bw{i}") for i in range(5))], ROOT / "sprites/thresher.png")
    strip(
        [read("run0"), *(read(f"run{i}") for i in range(1, 5)), *(read(f"dig{i}") for i in range(1, 5))],
        ROOT / "sprites/rootling.png",
    )
    for i, name in enumerate(PROPS):
        image = read(f"p{i}")
        image.crop(image.getbbox()).save(ROOT / f"redwash/{name}.png")


def strip(frames, path):
    w, h = frames[0].size
    out = Image.new("RGBA", (w * len(frames), h))
    for i, frame in enumerate(frames):
        out.paste(frame, (i * w, 0))
    out.save(path)
    print(path.name, out.size)


if __name__ == "__main__":
    main(sys.argv[1])
