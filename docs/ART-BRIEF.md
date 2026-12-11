# Art Brief — Prologue and Cave

Exact prompts, sizes, colours and file names. Everything here drops straight into the repo.

---

## First: can PixelLab make the cutscene?

**No, and it shouldn't.** PixelLab generates _images_ — characters, rotations, animations,
tilesets. It has no cutscene, timeline or video tool. The "bring your scenes to life" line on
its front page is the animated-environment generator, not a storytelling editor.

**The cutscene is built in Phaser.** That is the right answer anyway, and it's free:

| Part                                      | Where it comes from     |
| ----------------------------------------- | ----------------------- |
| The still images (dragon, tree, figures)  | PixelLab                |
| Panning, zooming, fading, shaking, timing | Phaser, written in code |
| The glitched text, the voice lines        | Phaser                  |

So you are not making a video. **You are making about eight still images**, and I animate them.
A cutscene made this way is also skippable, re-timeable and translatable, which a baked video
is not.

### Free tools if you want to touch up what PixelLab gives you

- **Pixelorama** — free, open source, and PixelLab is built into it at
  <https://www.pixellab.ai/editor>. Use this one; it's the path of least friction.
- **Krita** or **GIMP** — free desktop editors, good for scaling and recolouring.
- **Piskel** (<https://www.piskelapp.com>) — free browser sprite editor, good for quick frame edits.
- **LibreSprite** — free fork of Aseprite if you want the Aseprite workflow without paying.

Avoid paying for anything. The budget is still zero.

### Where to navigate in PixelLab

| You want                                        | Go to                                                                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Big single images (dragon, tree, backgrounds)   | **Create page** — <https://www.pixellab.ai/create>, use the **PixFlux** model (it handles medium to extra-large) |
| Small images (icons, props, 48×48 figures)      | **Create page**, use the **BitForge** model                                                                      |
| A character with 4/8 directions and walk cycles | **Characters page** — <https://www.pixellab.ai/create-character>                                                 |
| Tilesets (cave, bedroom)                        | **Create page**, tileset tools                                                                                   |
| Editing or fixing a generation                  | **In-browser editor** — <https://www.pixellab.ai/editor>                                                         |

---

## Paste this palette into every prompt

The game already has a look. Keeping new art inside it matters more than any single asset
being pretty. Copy this block into the end of every prompt below:

```
Palette: muted forest greens #436f2e #55903e #3a7330, warm browns #956f45 #ad8457 #4a321f,
cool stone greys #6f675f #9a9088 #c2bcce, deep purple-black darks #0d0b14 #1a1420 #2a2438,
warm lumen glow #ffe6b0 #e8c46a, cold magic accent #9fe8ff.
Low saturation, limited palette, hard pixel edges, no anti-aliasing, no dithering gradients,
no outlines lighter than #1a1420.
```

**Always add:** `transparent background` for anything that isn't a full-screen backdrop.

---

## The assets

Design resolution is **480×270**. Tiles are **16×16**. Character frames are **48×48**.
Everything goes in `public/assets/sprites/` unless noted.

### 1. Ashling, the dragon — `ashling.png`

The single most important image in the game. It is scenery, not an enemy: it fills the sky.

- **Size: 256 × 160**, two separate generations (wings up, wings down). I'll combine them.
- **Model:** PixFlux on the Create page.

> Side view of an enormous ancient pixel art dragon descending, wings spread wide and filling
> the frame, long neck lowered toward the viewer, jaws parting with warm light building in the
> throat. Charcoal-black scales with dull ember-orange cracks running between them, like cooling
> lava. Tattered leathery wings, bone visible through thin membrane. Not armoured, not shiny —
> old, burnt and enormous. Seen from slightly below so it looks huge. 16-bit SNES pixel art,
> side-on, transparent background.
> [palette block]

Second generation, identical wording except: `wings swept down and back mid-beat, head turned
away, mouth closed`.

### 2. The Heartwood — `heartwood.png` and `heartwood-burning.png`

- **Size: 240 × 220** each. Full backdrop element, not transparent for the burning one.
- **Model:** PixFlux.

> A colossal ancient tree alone on open ground, trunk as wide as a cathedral, roots breaking
> the surface in thick coils around its base. Faint warm light glowing from inside the bark
> seams and from the roots, as if lit from within. Deep green canopy, heavy and still. Dawn
> light, calm, sacred, nothing threatening. 16-bit SNES pixel art, front view, flat top-down-ish
> RPG perspective.
> [palette block]

Burning version — same prompt with this replacing the last two sentences:

> The same tree, now split and burning. Half the canopy gone, the trunk cracked open and glowing
> fierce orange from the inside out, embers rising, thick black smoke. The glow inside the roots
> has gone out and the roots are grey. Night, lit only by the fire.

### 3. The vessel — `vessel.png`

The person who dies in the prologue. **Not** the player character — fifty years earlier.
The rule from `WORLD.md`: **they fight with light, not with a weapon.** That's what makes the
player's misreading of the scene fair.

- **Size: 96 × 96**, two poses, separate generations.
- **Model:** BitForge.

> Pose A: Standing figure seen from behind at three-quarter angle, worn travelling cloak, no
> weapon of any kind, both hands open and raised slightly, with pale warm light gathering around
> the palms and leaking from under the collar and sleeves as if the body is full of it. Hair lit
> from within. Exhausted posture but standing straight. 16-bit SNES pixel art, transparent
> background.
> [palette block]

> Pose B: The same figure on one knee, head down, light pouring out of the chest and cracks of
> light across the shoulders, about to break apart. No weapon. 16-bit SNES pixel art, transparent
> background.
> [palette block]

### 4. The Master — `master-silhouette.png`

Silhouette only. You never see him, which is the whole point, and it costs almost nothing.

- **Size: 64 × 112**. Flat fill, no interior detail.

> Full-body silhouette of a tall thin robed figure standing still, long coat or robe to the
> floor, hood up, shoulders square, arms at sides. Pure flat black fill #0d0b14, absolutely no
> interior detail, no face, no highlights. Only a single thin rim of warm #ffe6b0 light along
> the left edge. 16-bit pixel art, transparent background.

### 5. Cave tileset — `public/assets/tilesets/cave.png`

**This is the whole fix for "the cave doesn't look like a cave."** I checked: the Hollow's
_layout_ is already good — carved rooms and corridors, wall faces drawn where a wall meets open
floor below it, moss and cracked-floor variation, boulders and stalagmites for cover. It reads
badly purely because the eight cave tiles are still programmer-drawn placeholders. New tile art
is the only thing that changes it, so this one is worth doing early.

- **Size: 16×16 tiles** in a strip. The generator expects exactly these eight, in this order,
  replacing the placeholders of the same names:
  `cave floor, moss floor, cave wall (top), wall face (front of a wall), boulder, cave mouth,
cracked floor, stalagmite`
- **Model:** Create page tileset tools, chaining off the floor tile as the base.

> Top-down 16x16 RPG cave tileset. Damp stone floor in cool grey-brown, rough uneven rock walls
> with a darker face and a lighter top edge, scattered pebbles, shallow water puddles reflecting
> faint light. One tile is a cluster of glowing crystals giving off warm #ffe6b0 light, one tile
> is a thick tree root breaking through the stone with light glowing in its seams. Seamless,
> tileable, hard pixel edges, no anti-aliasing.
> [palette block]

### 6. Bedroom interior tileset — `public/assets/tilesets/interior.png`

For the cut to the ordinary morning.

- **Size: 16×16 tiles.** Ask for:
  `wooden floor, wooden wall, window with morning light, bed (4 tiles), small table, rug, door`

> Top-down 16x16 RPG cottage interior tileset, warm worn wooden floorboards and plank walls,
> a shuttered window with pale morning light coming through, a simple low bed with a rough
> blanket, a small side table, a woven rug. Humble, lived-in, poor but warm. Seamless, tileable,
> hard pixel edges.
> [palette block]

### 7. Miscellaneous people — silhouettes

Your call to use silhouettes is a good one, and it is also the correct one for the prologue,
because figures you can't see can't contradict anything you decide later.

- **Size: 32 × 48** each. One generation, ask for four in a row.

> Four full-body pixel art silhouettes of ordinary villagers standing and watching, different
> heights and builds, one holding a staff, one with a child. Pure flat black fill #0d0b14, no
> interior detail, no faces. 16-bit pixel art, transparent background.

---

## The cutscene shot list

What I need from you is only the images above. This is how I'll use them, so you can picture it
while you generate:

| #   | Shot                                  | Assets                   | What I do in code                                                                                    |
| --- | ------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------- |
| 1   | Black, one line of text               | —                        | Fade up text, hold, fade out                                                                         |
| 2   | The Heartwood burning, wide           | `heartwood-burning`      | Slow push in, ember particles, firelight flicker on the whole scene                                  |
| 3   | The vessel, small, standing before it | `vessel` A + silhouettes | Player has control, can walk, attacks do nothing                                                     |
| 4   | Ashling descends                      | `ashling` ×2             | Slide down from above frame, alternate wing frames, heavy screen shake, the tree goes dark behind it |
| 5   | The Master speaks                     | `master-silhouette`      | Steps in at the edge, glitched text block                                                            |
| 6   | The vessel breaks                     | `vessel` B               | White flash, light bleeds out of the figure, cut to black                                            |
| 7   | A bedroom, morning                    | `interior` tiles         | Hard cut, no fade, birdsong, full control                                                            |

**Generate in this order** if you want to see something working soonest: Ashling first, then the
burning Heartwood, then the vessel. Those three alone are enough for me to build shots 2–4, and
that is the part of the prologue that sells the game.

---

## One rule for all of it

If a generation comes back glossy, high-contrast, heavily anti-aliased or with a big colour
range, throw it away and regenerate rather than fixing it in the editor. Mismatched art is far
more noticeable than missing art, and our existing sprites are muted and flat. When in doubt,
**darker and duller than you think.**
