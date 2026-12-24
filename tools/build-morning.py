#!/usr/bin/env python3
"""Turn the PixelLab export of the hero in his pyjamas into the two sheets the opening uses.

    python tools/build-morning.py <pyjamas.zip> [plain-clothes.zip]

With a second export it also writes player-plain.png, what he wears until he has a class.

morning.png is an ordinary walking sheet. waking.png is the "wake" clip: one 64x80 cell per
frame, on the canvas src/scenes/world/wakeAtHome.ts lays over the bed. The clip was drawn on
the spot, so the walk from the mattress to the floor is added here.
"""

import importlib.util
import sys
import zipfile
from io import BytesIO
from pathlib import Path

from PIL import Image

here = Path(__file__).parent
spec = importlib.util.spec_from_file_location("sheets", here / "build-character-sheets.py")
sheets = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sheets)

OUT = here.parent / "public/assets/sprites"
CELL = (64, 80)
# Top-left of the lying figure, and the boots of the standing one: the "bedside" spawn.
PILLOW = (2, 12)
FEET = (44, 77)
# The first frame in which he is off the mattress.
OFF_BED = 6

# The first wake frame that looks at the camera.
FACES_US = 9
SKIN, SHADED, EYE = (218, 151, 103, 255), (176, 106, 76, 255), (46, 24, 34, 255)


def open_eyes(image, left, top, right, bottom):
    """Redraw the eyes of a face turned to the camera.

    Scaling the figure to fit runs the brow and the eyes together into one dark bar, which
    reads as a mask. The cheeks survive it: six skin pixels between two of outline. The eyes
    go in the row above them and the brow in the row above that.
    """
    dark = lambda p: p[3] > 50 and sum(p[:3]) < 110
    skin = lambda p: p[3] > 50 and sum(p[:3]) > 260
    for y in range(top + 5, min(top + 9, bottom)):
        for x in range(left, right - 7):
            row = [image.getpixel((x + i, y)) for i in range(8)]
            if not (dark(row[0]) and dark(row[7]) and all(map(skin, row[1:7]))):
                continue
            for i, tone in enumerate((SHADED, EYE, SKIN, SKIN, EYE, SHADED), 1):
                image.putpixel((x + i, y - 1), tone)
                if i in (2, 3, 4, 5):
                    image.putpixel((x + i, y - 2), SHADED)
            return
    raise SystemExit(f"no face found near {left},{top}")


def lift_brow(image, left, top, right):
    """On the dressed figure the eyes survive the scaling; it is the brow that goes solid."""
    dark = lambda p: p[3] > 50 and sum(p[:3]) < 110
    for y in range(top + 5, top + 9):
        xs = [x for x in range(left, right) if dark(image.getpixel((x, y)))]
        if len(xs) < 8 or not any(sum(image.getpixel((x, y + 1))[:3]) > 380 for x in xs):
            continue
        for x in range(min(xs) + 2, max(xs) - 1):
            image.putpixel((x, y), SHADED)
        return
    raise SystemExit(f"no brow found near {left},{top}")


def plain(path):
    sheets.main([path, str(OUT), "player-plain", "--walk", "walk"])
    sheet = Image.open(OUT / "player-plain.png").convert("RGBA")
    for x in range(0, sheet.width, sheets.CELL):
        box = sheet.crop((x, 0, x + sheets.CELL, 14)).getbbox()
        lift_brow(sheet, x + 18, box[1], x + 30)
    sheet.save(OUT / "player-plain.png")


def main(path, dressed=None):
    if dressed:
        plain(dressed)
    sheets.main([path, str(OUT), "morning", "--walk", "walk"])
    walk = Image.open(OUT / "morning.png").convert("RGBA")
    for x in range(0, walk.width, sheets.CELL):
        box = walk.crop((x, 0, x + sheets.CELL, sheets.CELL)).getbbox()
        open_eyes(walk, x + box[0], box[1], x + box[2], box[3])
    walk.save(OUT / "morning.png")

    archive = zipfile.ZipFile(path)
    names = sorted(archive.namelist())
    read = lambda name: Image.open(BytesIO(archive.read(name))).convert("RGBA")
    body = [read(n) for n in names if "/animations/walk/" in n]
    body += [read(n) for n in names if n.split("/")[-1][:-4] in sheets.ROWS and "/rotations/" in n]
    # The same scale as the walk, or he would grow as he got up.
    scale, _ = sheets.fit_scale(body)
    wake = [sheets.shrink(read(n), scale) for n in names if "/animations/wake/" in n]

    first, last = wake[0].getbbox(), wake[-1].getbbox()
    bed = (PILLOW[0] - first[0], PILLOW[1] - first[1])
    floor = (FEET[0] - round((last[0] + last[2]) / 2), FEET[1] + 1 - last[3])
    out = Image.new("RGBA", (CELL[0] * len(wake), CELL[1]))
    for i, frame in enumerate(wake):
        t = max(0, (i - OFF_BED + 1) / (len(wake) - OFF_BED))
        at = tuple(round(a + (b - a) * t) for a, b in zip(bed, floor))
        cell = Image.new("RGBA", CELL)
        cell.paste(frame, at)
        if cell.getbbox()[2] - cell.getbbox()[0] < frame.getbbox()[2] - frame.getbbox()[0]:
            raise SystemExit(f"wake frame {i} does not fit its cell")
        if i >= FACES_US:
            open_eyes(cell, *cell.getbbox())
        out.paste(cell, (i * CELL[0], 0))
    out.save(OUT / "waking.png")
    print(f"waking.png {len(wake)} frames")


if __name__ == "__main__":
    main(*sys.argv[1:3])
