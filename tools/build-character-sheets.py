#!/usr/bin/env python3
"""Turn a PixelLab character export (ZIP) into the game's character sprite sheets.

    python tools/build-character-sheets.py <char.zip> <out-dir> <basename>
        [--walk NAME] [--run NAME] [--attack NAME:COLS]

Writes <basename>.png (144x192: stand, step A, step B) and, when the export has them,
<basename>-run.png (8 columns) and <basename>-attack.png (COLS columns). Rows are
down, left, right, up - PixelLab's south, west, east, north.

A direction the export never animated falls back to its idle rotation, repeated across
the row. That is deliberate: a character who only ever walks towards or away from the
camera needs no side walk, and the engine still wants all four rows.

Alignment: every frame is placed on its own, with the character's feet planted on y=41 -
the ground line the rest of the cast stands on - and its legs centred on x=24, the centre
of the collision body. Pasting a whole 48x48 source frame into a 48x48 cell at a shared
offset clips the head at the top and spills the other side into the neighbouring cell;
anchoring on the full bounding box instead of the legs lets a swinging axe or staff drag
the whole body sideways through the cycle.
"""

import sys
import zipfile
from io import BytesIO
from pathlib import Path

from PIL import Image

CELL = 48
GROUND_Y = 41
CENTRE_X = 24
ROWS = ["south", "west", "east", "north"]


def steps(frames):
    """The two opposite mid-strides of a walk cycle.

    Quarter and three-quarters through. Sampling a run cycle here instead puts a full
    sprint pose on anything that plays the walk, which is what made the class-select
    cards look like they were sprinting on the spot.
    """
    n = len(frames)
    return frames[n // 4], frames[3 * n // 4]


def footing(content):
    """Horizontal centre of the character's legs, in content coordinates.

    The bottom rows are legs and boots only: in a stride one foot leads and the other
    trails, so their mean stays put while the bounding box does not.
    """
    band = content.crop((0, max(0, content.height - 12), content.width, content.height))
    xs = [x for x in range(band.width) for y in range(band.height) if band.getpixel((x, y))[3] > 0]
    return sum(xs) / len(xs) if xs else content.width / 2


# Rows between the top of the cell and the ground line: all the body has to live in. 
HEADROOM = GROUND_Y + 1


def fit_scale(frames):
    """How much every frame has to shrink for the tallest of them to fit the cell.

    PixelLab draws a character at whatever size it likes - these came back 43 to 47 px
    against the 42 rows between the top of the cell and the ground line. Cropping the
    overflow takes it off the TOP, which is the head, so the whole character is scaled
    down instead, by one factor for all of its frames so it does not pulse as it walks.
    """
    tallest = max((f.getbbox()[3] - f.getbbox()[1]) for f in frames if f.getbbox())
    return min(1.0, HEADROOM / tallest), tallest


def shrink(frame, scale):
    if scale >= 1.0:
        return frame
    size = (max(1, round(frame.width * scale)), max(1, round(frame.height * scale)))
    return frame.resize(size, Image.NEAREST)


def place(frame):
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    bb = frame.getbbox()
    if not bb:
        return cell
    content = frame.crop(bb)
    if content.width > CELL or content.height > CELL:
        raise SystemExit(f"frame content {content.width}x{content.height} does not fit {CELL}px")
    x = min(max(round(CENTRE_X - footing(content)), 0), CELL - content.width)
    # getbbox's lower edge is exclusive, so the last occupied row is GROUND_Y when
    # y = GROUND_Y - height + 1. Getting this wrong plants everyone one row off the line.
    y = GROUND_Y - content.height + 1
    if y < 0:
        # Only a prop should ever reach here - an axe swung above the head. The figure
        # itself is scaled to fit before this point, so nothing of the body is lost.
        content = content.crop((0, -y, content.width, content.height))
        y = 0
    cell.paste(content, (x, min(y, CELL - content.height)), content)
    return cell


def sheet(frames_by_row, cols):
    out = Image.new("RGBA", (CELL * cols, CELL * len(ROWS)), (0, 0, 0, 0))
    for row, direction in enumerate(ROWS):
        for col, frame in enumerate(frames_by_row[direction]):
            out.paste(place(frame), (col * CELL, row * CELL))
    return out


def main(argv):
    zip_path, out_dir, base = argv[:3]
    options = dict(walk="walking", run=None, attack=None)
    rest = argv[3:]
    while rest:
        options[rest[0].lstrip("-")] = rest[1]
        rest = rest[2:]

    archive = zipfile.ZipFile(zip_path)
    read = lambda name: Image.open(BytesIO(archive.read(name))).convert("RGBA")
    state = sorted({n.split("/")[0] for n in archive.namelist() if "/" in n})[0]
    idles = {d: read(f"{state}/rotations/{d}.png") for d in ROWS}

    def clip(anim, direction):
        prefix = f"{state}/animations/{anim}/{direction}/"
        return [read(n) for n in sorted(n for n in archive.namelist() if n.startswith(prefix))]

    # One scale for the whole character, measured on the body poses: a raised axe in an
    # attack frame is allowed to crop, the figure under it is not.
    walks = {d: clip(options["walk"], d) for d in ROWS}
    scale, tallest = fit_scale(list(idles.values()) + [f for fs in walks.values() for f in fs])
    note = "" if scale >= 1.0 else f"  scaled to {scale:.3f} (tallest frame was {tallest}px)"

    out = Path(out_dir)
    walk = {
        d: [shrink(f, scale) for f in [idles[d], *steps(walks[d] or [idles[d]] * 4)]] for d in ROWS
    }
    sheet(walk, 3).save(out / f"{base}.png")
    written = [f"{base}.png 144x192"]

    for key, cols in (("run", 8), ("attack", None)):
        name = options[key]
        if not name:
            continue
        if ":" in name:
            name, cols = name.split(":")
            cols = int(cols)
        clips = {d: clip(name, d) for d in ROWS}
        cols = cols or max(len(c) for c in clips.values())
        rows = {d: (clips[d] or [idles[d]] * cols)[:cols] for d in ROWS}
        for d in ROWS:
            rows[d] = [shrink(f, scale) for f in rows[d]]
            rows[d] = rows[d] + [rows[d][-1]] * (cols - len(rows[d]))
        suffix = f"{base}-{key}.png"
        sheet(rows, cols).save(out / suffix)
        written.append(f"{suffix} {cols * CELL}x192")
    print("   ".join(written) + note)


if __name__ == "__main__":
    main(sys.argv[1:])
