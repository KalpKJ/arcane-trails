#!/usr/bin/env python3
"""Build the Arcanist and Hunter sheets from their PixelLab frames in characters/.

    python tools/build-heroes.py

player-<class>.png          48x48 cells: stand, step A, step B. Idle and menus.
player-<class>-walk.png     8 columns, player-<class>-run.png 8, player-<class>-attack.png 6.

The three action sheets use 64x64 cells, because a raised bow or a levelled staff reaches past
48. BootScene trims them back to the same 48x48 body, so every sheet lines up. Rows are down,
left, right, up.

Right is always left, mirrored. Drawn separately the staff went behind him one way and not the
other, and a hero who changes hands when he turns round is worse than one who is left-handed.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).parent.parent
OUT = ROOT / "public/assets/sprites"
CELL, BODY = 64, 48
GROUND = 58  # First clear row under the boots: 42 in a 48px cell, 16 lower in a 64px one.
VIEWS = ["south", "west", "north"]
CLEAR = (0, 0, 0, 0)
INK = (0, 0, 0, 255)
WOOD, WOOD_DARK = (102, 57, 40, 255), (52, 28, 26, 255)

# The clip each view comes from, and the frames to use where not all of them are wanted.
# An attack is: wind up, full draw (held until the shot leaves), release, then recover.
ARCANIST = {
    "walk": {v: ("walk", range(8)) for v in VIEWS},
    "run": {"south": ("run", range(8)), "west": ("run", range(8)), "north": ("run2", range(8))},
    "attack": {
        "south": ("attack2", [1, 4, 3, 4, 1, 0]),
        "west": ("attack", [1, 2, 3, 4, 0, 5]),
        "north": ("attack2", [0, 3, 3, 3, 3, 0]),
    },
}
HUNTER = {
    "walk": {v: ("walk", range(8)) for v in VIEWS},
    "run": {v: ("run", range(8)) for v in VIEWS},
    "attack": {
        "south": ("attack", [1, 3, 2, 2, 1, 0]),
        "west": ("attack2", [1, 3, 4, 4, 5, 0]),
        "north": ("attack2", [1, 2, 2, 3, 1, 0]),
    },
}
# Rows taken out of the legs so the hood keeps a clear row above it in every view.
SHORTEN = {"arcanist": {}, "hunter": {"south": 2, "west": 3, "north": 1}}


def frames(folder):
    return [Image.open(p).convert("RGBA") for p in sorted(folder.glob("*.png"))]


def near(pixel, colour, tolerance=30):
    return pixel[3] and all(abs(a - b) <= tolerance for a, b in zip(pixel, colour))


def is_crystal(p):
    """Cyan, white or the deep teal round it, and none of the robe's blues."""
    r, g, b, a = p
    return a and b > 80 and b - r > 60 and g > r + 55 and (g > 130 or b < 160) or min(p) > 235


def edit(image, change):
    image = image.copy()
    px = image.load()
    for y in range(image.height):
        for x in range(image.width):
            result = change(x, y, px[x, y])
            if result:
                px[x, y] = result
    return image


def no_halo(image):
    """The glow came as a flat grey-blue disc. The game lights the crystal itself."""
    glow = (115, 158, 172), (122, 147, 155)
    return edit(image, lambda x, y, p: any(near(p, g, 6) for g in glow) and CLEAR)


def no_specks(image):
    """Drop anything loose. Sparks are the game's to draw, along the way the shot goes."""
    seen, px = set(), image.load()
    for start in ((x, y) for y in range(image.height) for x in range(image.width)):
        if start in seen or not px[start][3]:
            continue
        island, queue = {start}, [start]
        while queue:
            x, y = queue.pop()
            for at in ((x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                inside = 0 <= at[0] < image.width and 0 <= at[1] < image.height
                if inside and at not in island and px[at][3]:
                    island.add(at)
                    queue.append(at)
        seen |= island
        if len(island) < 40:
            for at in island:
                px[at] = CLEAR
    return image


def shaft(image, x0, y0, x1, y1):
    """A length of staff, two pixels of wood between two of ink."""
    for y in range(y0, y1 + 1):
        x = round(x0 + (x1 - x0) * (y - y0) / max(1, y1 - y0))
        for dx, ink in enumerate((INK, WOOD, WOOD_DARK, INK)):
            image.putpixel((x - 1 + dx, y), ink)


def strike_down(image, frame):
    """Clean the splash off, and give the crystal a staff to be on the end of."""
    image = edit(image, lambda x, y, p: y >= 51 and CLEAR)
    hands = {
        (x, y): image.getpixel((x, y))
        for y in range(29, 37)
        for x in range(18, 41)
        if image.getpixel((x, y))[0] > 200 and image.getpixel((x, y))[2] > 90
    }
    shaft(image, 31 if frame == 3 else 32, 27, 28, 43 if frame == 3 else 42)
    for at, p in hands.items():
        image.putpixel(at, p)
    return image


def strike_left(image):
    """It was drawn with a crystal on both ends. The back one becomes a plain gold cap."""
    image = edit(
        image, lambda x, y, p: x >= 41 and 20 <= y <= 37 and (x >= 46 or is_crystal(p)) and CLEAR
    )
    ends = [
        (x, y)
        for y in range(20, 38)
        for x in range(41, image.width - 1)
        if image.getpixel((x, y))[3]
        and image.getpixel((x, y))[:3] != INK[:3]
        and not image.getpixel((x + 1, y))[3]
    ]
    for x, y in ends:
        image.putpixel((x + 1, y), INK)
    return image


def strike_up(image, stand, lift):
    """The staff goes up in front of him, so from behind all there is to see is its head."""
    staff = no_halo(stand).crop((3, 0, 10, 15))
    under = Image.new("RGBA", image.size, CLEAR)
    top = 13 - lift
    for y in range(top + 15, 24):
        under.paste(staff.crop((0, 14, 7, 15)), (29, y))
    under.paste(staff, (29, top))
    under.alpha_composite(image)
    return under


def arrow_up(image):
    """The string is drawn and nothing was on it."""
    for y, inks in enumerate([(None, (226, 232, 238, 255), None)] + [((198, 208, 218, 255),) * 3]):
        for dx, ink in enumerate(inks):
            if ink:
                image.putpixel((30 + dx, 2 + y), ink)
    for y in range(4, 10):
        image.putpixel((31, y), (176, 116, 62, 255))
    return image


def clean(hero, action, view, frame, image):
    if hero == "arcanist":
        image = no_halo(image)
        if action == "run" and view == "south":
            # The hem lights up as it lifts, which turned both shins cyan.
            image = edit(
                image,
                lambda x, y, p: 18 <= x <= 39 and y >= 34 and near(p, (30, 225, 240)) and (55, 116, 188, 255),
            )
        if action == "attack":
            if view == "south" and frame in (3, 4):
                image = strike_down(image, frame)
            if view == "west" and frame in (2, 3, 4):
                image = strike_left(image)
        image = no_specks(image)
    return image


def without_rows(image, rows):
    """Take whole rows out and close the gap downwards, so the boots stay where they are."""
    out = Image.new("RGBA", image.size, CLEAR)
    y = image.height - 1
    for source in range(image.height - 1, -1, -1):
        if source in rows:
            continue
        out.paste(image.crop((0, source, image.width, source + 1)), (0, y))
        y -= 1
    return out


def place(image, ground, shorten):
    """Centre the canvas in the cell and stand the drawing on the ground line.

    The canvas is the anchor, not the drawing: centring on the pixels makes the whole body jump
    sideways whenever a weapon swings.
    """
    bottom = image.getbbox()[3]
    # A leg thrown towards the camera is drawn lower. Shorten it rather than lift the body.
    cut = max(0, shorten + bottom - ground)
    rows = {bottom - 4 - 2 * i for i in range(cut)}
    image = without_rows(image, rows)
    cell = Image.new("RGBA", (CELL, CELL), CLEAR)
    cell.paste(image, ((CELL - image.width) // 2, GROUND - bottom))
    return cell


def build(hero, plan):
    source = ROOT / "characters" / f"{hero.title()}_Costume"
    shorten = SHORTEN[hero]
    stands = {v: Image.open(source / "rotations" / f"{v}.png").convert("RGBA") for v in VIEWS}
    ground = {v: s.getbbox()[3] for v, s in stands.items()}

    def cells(action, view):
        name, order = plan[action][view]
        clip = frames(source / name / view)
        margin = (clip[0].height - stands[view].height) // 2
        out = []
        for i, frame in enumerate(order):
            image = clip[frame]
            if (hero, action, view, frame) == ("arcanist", "walk", "north", 2):
                # A sparkle round the crystal in this one frame blinks on every step. The next
                # frame holds the same staff head, one pixel over.
                image.paste(clip[3].crop((16, 6, 26, 20)), (15, 6))
            image = clean(hero, action, view, frame, image)
            if action == "attack" and view == "north":
                if hero == "arcanist" and frame == 3:
                    image = strike_up(image, stands["north"], (8, 13, 10, 5)[i - 1])
                if hero == "hunter" and i == 1 and frame == 2:
                    image = arrow_up(image.copy())
            out.append(place(image, ground[view] + margin, shorten.get(view, 0)))
        return out

    def rows(by_view):
        west = by_view["west"]
        east = [c.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for c in west]
        return [by_view["south"], west, east, by_view["north"]]

    def save(suffix, grid, size):
        out = Image.new("RGBA", (size * len(grid[0]), size * 4), CLEAR)
        inset = (CELL - size) // 2, CELL - size
        for y, row in enumerate(grid):
            for x, cell in enumerate(row):
                box = (inset[0], inset[1], inset[0] + size, inset[1] + size)
                out.paste(cell.crop(box), (x * size, y * size))
        out.save(OUT / f"player-{hero}{suffix}.png")

    walks = {v: cells("walk", v) for v in VIEWS}
    stand = {
        v: place(clean(hero, "stand", v, 0, stands[v]), ground[v], shorten.get(v, 0))
        for v in VIEWS
    }
    save("", rows({v: [stand[v], walks[v][0], walks[v][4]] for v in VIEWS}), BODY)
    save("-walk", rows(walks), CELL)
    save("-run", rows({v: cells("run", v) for v in VIEWS}), CELL)
    save("-attack", rows({v: cells("attack", v) for v in VIEWS}), CELL)


if __name__ == "__main__":
    build("arcanist", ARCANIST)
    build("hunter", HUNTER)
