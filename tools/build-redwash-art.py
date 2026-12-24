#!/usr/bin/env python3
"""Build the Redwash creatures from their PixelLab character exports.

    python tools/build-redwash-art.py <thresher.zip> <rootling.zip>

Rows are down, left, right, up, and every frame stands on its creature's own ground line.
thresher.png: 64x64 frames. Column 0 asleep, 1 standing, 2 to 5 running.
rootling.png: 32x32 frames. Column 0 standing, 1 to 4 running. A fifth row is digging, from
column 1, always seen from the front.
The props in public/assets/redwash were trimmed from one PixelLab object sheet and need no build.
"""

import sys
import zipfile
from io import BytesIO
from pathlib import Path

from PIL import Image

OUT = Path(__file__).parent.parent / "public/assets/sprites"
ROWS = ["south", "west", "east", "north"]
# How much of the sleeping beast is under the mud.
SUNK = 14


def load(path):
    archive = zipfile.ZipFile(path)
    names = sorted(archive.namelist())
    read = lambda name: Image.open(BytesIO(archive.read(name))).convert("RGBA")
    stand = {d: read(next(n for n in names if n.endswith(f"rotations/{d}.png"))) for d in ROWS}
    clip = lambda name, d: [read(n) for n in names if f"/{name}/{d}/" in n]
    return stand, clip


def place(frame, size, ground):
    """Centre a frame's drawing in a cell with its lowest pixel on the ground line."""
    box = frame.getbbox()
    art = frame.crop(box)
    if art.width > size:
        # Only ever a tail or a tusk, a pixel or two at full stretch.
        spare = (art.width - size) // 2
        art = art.crop((spare, 0, spare + size, art.height))
    cell = Image.new("RGBA", (size, size))
    cell.paste(art, ((size - art.width) // 2, ground + 1 - art.height))
    return cell


def asleep(frame, size, ground):
    """The standing beast, let down into the mud, with a lip where it goes under."""
    cell = Image.new("RGBA", (size, size))
    cell.paste(frame.crop((0, 0, size, ground + 1 - SUNK)), (0, SUNK))
    for x in range(size):
        if any(cell.getpixel((x, y))[3] for y in range(ground - 3, ground + 1)):
            cell.putpixel((x, ground), (44, 16, 22, 255))
            cell.putpixel((x, ground + 1), (78, 26, 32, 255))
    return cell


def sheet(rows, size, path):
    out = Image.new("RGBA", (size * max(map(len, rows)), size * len(rows)))
    for y, row in enumerate(rows):
        for x, frame in enumerate(row):
            if frame:
                out.paste(frame, (x * size, y * size))
    out.save(path)
    print(path.name, out.size)


def main(thresher, rootling):
    stand, clip = load(thresher)
    rows = []
    for d in ROWS:
        up = place(stand[d], 64, 54)
        rows.append([asleep(up, 64, 54), up, *(place(f, 64, 54) for f in clip("charge", d))])
    sheet(rows, 64, OUT / "thresher.png")

    stand, clip = load(rootling)
    rows = [
        [place(stand[d], 32, 29), *(place(f, 32, 29) for f in clip("scurry", d))] for d in ROWS
    ]
    rows.append([None, *(place(f, 32, 29) for f in clip("dig", "south"))])
    sheet(rows, 32, OUT / "rootling.png")


if __name__ == "__main__":
    main(*sys.argv[1:3])
