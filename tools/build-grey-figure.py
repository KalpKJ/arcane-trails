#!/usr/bin/env python3
"""Turn the hooded figure's PixelLab "channel" clip into the strip the glade plays.

    python tools/build-grey-figure.py <char.zip>

One row of eight 62x62 frames, feet on row 51. Frame 0 is him standing; 1 to 7 are the spell.
The character was drawn carrying an axe, which he no longer uses, so it is cut out here: each
box is the corner of a frame, right of x and below y, that holds nothing but the axe.
"""

import sys
import zipfile
from io import BytesIO
from pathlib import Path

from PIL import Image

AXE = [(37, 44), (40, 44), (39, 43), (42, 42), (42, 41), (42, 41), (42, 41), (43, 40)]
# The same reduction build-character-sheets.py applies to a 46px figure.
SIZE = 62


def main(path):
    archive = zipfile.ZipFile(path)
    names = sorted(n for n in archive.namelist() if "/channel/" in n and n.endswith(".png"))
    if len(names) != len(AXE):
        raise SystemExit(f"expected {len(AXE)} channel frames, found {len(names)}")
    out = Image.new("RGBA", (SIZE * len(names), SIZE))
    for i, (name, (left, top)) in enumerate(zip(names, AXE)):
        frame = Image.open(BytesIO(archive.read(name))).convert("RGBA")
        frame.paste((0, 0, 0, 0), (left, top, frame.width, frame.height))
        out.paste(frame.resize((SIZE, SIZE), Image.NEAREST), (i * SIZE, 0))
    target = Path(__file__).parent.parent / "public/assets/sprites/grey-figure-channel.png"
    out.save(target)
    print(f"{target.name} {out.width}x{out.height}")


if __name__ == "__main__":
    main(sys.argv[1])
