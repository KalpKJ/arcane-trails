#!/usr/bin/env python3
"""Cut the two class scenes into the halves of the class select stage.

    python tools/build-class-art.py

Each half is drawn on a stage 60px wider than the screen, so the pair can slide towards
whichever class is chosen without uncovering an edge. The cut between them leans; its two ends
are CUT in src/scenes/ClassSelectScene.ts and have to match.
"""

from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
OUT = HERE.parent / "public/assets/class"
STAGE = (540, 270)
TOP, BOTTOM = 284, 254
NUDGE = 34


def main():
    for name, left in (("arcanist", True), ("hunter", False)):
        art = Image.open(HERE / f"class/{name}.png").convert("RGBA")
        out = Image.new("RGBA", STAGE)
        at = 0 if left else STAGE[0] - art.width - NUDGE
        out.paste(art.crop((0, 0, art.width, STAGE[1])), (at, 0))
        # The hunter stands clear of their own name, and the dark at the edge carries on.
        edge = art.crop((art.width - 1, 0, art.width, STAGE[1]))
        for x in range(at + art.width, STAGE[0]):
            out.paste(edge, (x, 0))
        for y in range(STAGE[1]):
            cut = round(TOP + (BOTTOM - TOP) * y / (STAGE[1] - 1))
            for x in range(STAGE[0]):
                if (x >= cut) == left:
                    out.putpixel((x, y), (0, 0, 0, 0))
        out.save(OUT / f"{name}.png")
        print(name, out.getbbox())


if __name__ == "__main__":
    main()
