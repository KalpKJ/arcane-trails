#!/usr/bin/env python3
"""Build every state of the great Whisperroot from the three pictures of it.

    python tools/build-whisperroot.py

tools/whisperroot/ holds the same root alive, just shattered, and long dead. This adds what the
game needs to move between them: the light on its own, so it can pulse while the root lives and
drain away once it is cut, and the shattered root with that light gone and the bark turning grey.
"""

from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
OUT = HERE.parent / "public/assets/sprites"


def lit(pixel):
    """The turquoise running through it, and nothing else: greener than red, and blue."""
    r, g, b, a = pixel
    return a > 0 and g > 110 and b > 110 and min(g, b) - r > 40


def light_of(image):
    out = Image.new("RGBA", image.size)
    for y in range(image.height):
        for x in range(image.width):
            if lit(image.getpixel((x, y))):
                out.putpixel((x, y), image.getpixel((x, y)))
    return out


def drained(image):
    """The same wood with nothing in it. Sparks in the air go; veins become dry cracks."""
    out = Image.new("RGBA", image.size)
    solid = lambda x, y: (
        0 <= x < image.width
        and 0 <= y < image.height
        and image.getpixel((x, y))[3] > 0
        and not bright(image.getpixel((x, y)))
    )
    bright = lambda p: lit(p) or (p[3] > 0 and min(p[:3]) > 200)
    for y in range(image.height):
        for x in range(image.width):
            pixel = image.getpixel((x, y))
            if pixel[3] == 0:
                continue
            if bright(pixel):
                near = sum(solid(x + i, y + j) for i in range(-3, 4) for j in range(-3, 4))
                if near >= 12:
                    out.putpixel((x, y), (38, 30, 44, 255))
                continue
            r, g, b, _ = pixel
            grey = (r * 3 + g * 4 + b * 2) / 9
            mix = lambda v, tint: round(v * 0.28 + grey * tint * 0.72)
            out.putpixel((x, y), (mix(r, 1.0), mix(g, 0.97), mix(b, 1.1), 255))
    return out


def main():
    read = lambda name: Image.open(HERE / f"whisperroot/{name}.png").convert("RGBA")
    living, cut, dead = read("living"), read("cut"), read("dead")
    for name, image in {
        "root-living": living,
        "root-living-light": light_of(living),
        "root-cut": cut,
        "root-spent": drained(cut),
        "root-dead": dead,
    }.items():
        image.save(OUT / f"{name}.png")
        print(name, image.size, image.getbbox())


if __name__ == "__main__":
    main()
