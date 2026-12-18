from PIL import Image
import os
import sys

SRC = r"C:\dev\arcane-trails\characters"
OUT = r"C:\dev\arcane-trails\public\assets\sprites"

def rot(folder, name):
    return Image.open(os.path.join(SRC, folder, "Idle", "rotations", name + ".png")).convert("RGBA")

def pose(src, sx=1.0, sy=1.0, dy=0):
    """Rescale the creature by (sx, sy), keeping its horizontal centre and the ground it
    stands on, then nudge it dy pixels. Nearest-neighbour, so it stays pixel art."""
    bb = src.getbbox()
    content = src.crop(bb)
    w, h = content.size
    nw, nh = max(1, round(w * sx)), max(1, round(h * sy))
    scaled = content.resize((nw, nh), Image.NEAREST)
    out = Image.new("RGBA", src.size, (0, 0, 0, 0))
    cx = (bb[0] + bb[2]) / 2
    out.paste(scaled, (round(cx - nw / 2), round(bb[3] - nh) + dy), scaled)
    return out

def sheet(frames, path):
    f = frames[0].size[0]
    out = Image.new("RGBA", (f * len(frames), frames[0].size[1]), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        out.paste(fr, (i * f, 0), fr)
    out.save(path)
    print("wrote", os.path.basename(path), out.size, f"({len(frames)} frames of {f}px)")

# The Ashen Howl boss is built from one east-facing picture rather than a character export,
# so it takes the picture's path:  python tools/build-enemy-sheets.py <ashen-howl.png>
if len(sys.argv) > 1:
    howl = Image.open(sys.argv[1]).convert("RGBA")
    sheet(
        [pose(howl, 1.0, 0.96, dy=-1), howl, pose(howl, 1.06, 0.84), pose(howl, 1.10, 0.90, dy=-4)],
        os.path.join(OUT, "ashen-howl.png"),
    )
    raise SystemExit

# Slime: Rest, Squash (wind-up), Stretch (mid-hop). A blob, so one facing is enough.
s = rot("STYLE_16-bit_Slime", "south")
sheet([s, pose(s, 1.14, 0.76), pose(s, 0.88, 1.20)], os.path.join(OUT, "slime.png"))

# Wolf: RunA, RunB, Crouch, Leap. Drawn facing east; the game flips it for west.
w = rot("STYLE_16-bit_Wolf", "east")
sheet([pose(w, 1.0, 0.96, dy=-1), w, pose(w, 1.07, 0.82), pose(w, 1.12, 0.90, dy=-3)],
      os.path.join(OUT, "wolf.png"))

# Mire Heart boss: Rest, Squash (gathering), Stretch (slam / rising).
b = rot("STYLE_16-bit_MireHeart", "south")
sheet([b, pose(b, 1.09, 0.85), pose(b, 0.93, 1.13)], os.path.join(OUT, "mire-heart.png"))
