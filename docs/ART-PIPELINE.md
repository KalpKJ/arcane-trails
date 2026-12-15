# Art Pipeline — what each tool is for, and the master prompts

Read this **before** generating anything. The short version: ChatGPT cannot make our sprite
sheets, but it can make our cutscenes, and knowing which is which saves a wasted day.

---

## 1. The honest verdict on AI image tools

| tool                                  | good for                                                                      | do NOT use for                                              |
| ------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------- |
| **PixelLab** (`pixellab.ai`)          | character sprites, 4/8-direction rotations, walk and run cycles, **tilesets** | big painterly scenes                                        |
| **ChatGPT image generation**          | **cutscene stills, backdrops, concept art, mood frames, palette exploration** | sprite sheets, tilesets, anything that must tile or animate |
| **pixelcore** (installed agent skill) | lit scenes composed in code; its _critic_ is genuinely useful                 | anything quick                                              |

### Why ChatGPT cannot do sprite sheets

This is not pessimism, it is the current state of the art and it is well documented. Image models
optimise for **one convincing output**; a sprite sheet needs **many outputs that stay consistent
with each other**. In practice you get:

- the character's proportions, colours and gear drifting between frames
- left/right limb confusion (the model reads "left leg" as the leg on the left of the image)
- repeated or missing poses when asked for a full sheet
- soft anti-aliased edges and background halos where you need hard pixels and clean alpha
- no fixed pixel grid — you get a 1024px illustration _of_ pixel art, not pixel art

Retrying 2–3 times fixes individual hallucinations but not the consistency problem. **Keep using
PixelLab for anything the engine loads as a sprite sheet.**

### What ChatGPT is genuinely better at

The prologue. It is one-off painterly scenes — a burning tree, a dragon filling the sky, a figure
lit from inside — where there is no grid to respect, no animation, and no second frame to match.
That is exactly where an image model is strong and PixelLab is weak.

So the division of labour is:

- **PixelLab** → everything in `public/assets/sprites/` and `public/assets/tilesets/`
- **ChatGPT** → the prologue cutscene frames, plus concept art to brief PixelLab with

---

## 2. The post-processing step (do not skip this)

A raw ChatGPT image is **not** usable. It is 1024×1024, anti-aliased, with hundreds of colours.
It has to be reduced to our resolution and our palette, or it will look like a photograph pasted
into a pixel game.

```powershell
python tools/pixelize.py in.png out.png --width 480 --colors 32
```

That script (in this repo) downscales to the target width with nearest-neighbour and quantises to
a limited palette. Then open the result in **Pixelorama** (free, in-browser at
`pixellab.ai/editor`, or the desktop app) or **Krita** and hand-fix:

1. Hard-clean the edges — AI leaves soft halos that read as blur at 1×.
2. Kill stray single pixels. Marks should be 2px or more; lone pixels under 1% of the frame.
3. Check it at **1× on a dark background**, not zoomed in. Most problems only show at true size.

**Rule of thumb:** if a generation comes back glossy, high-contrast or with a wide colour range,
regenerate rather than fixing it. Mismatched art is far more noticeable than missing art.

---

## 3. The master style block

**Paste this at the end of every image prompt.** It is pulled from the game's actual hex values,
so output lands in our palette instead of near it.

```
STYLE: 16-bit SNES-era pixel art, hand-painted, flat limited palette, hard pixel edges,
no anti-aliasing, no soft gradients, no modern digital glow.
PALETTE: muted forest greens #436f2e #55903e #3a7330, warm browns #956f45 #ad8457 #4a321f,
cool stone greys #6f675f #9a9088 #c2bcce, deep purple-black darks #0d0b14 #1a1420 #2a2438,
warm lumen glow #ffe6b0 #e8c46a, cold magic accent #9fe8ff.
MOOD: eerie, mystical, old and quiet. Lit by few sources, mostly dark, never cheerful.
Low saturation. Darker and duller than feels right.
COMPOSITION: clear depth planes - foreground, midground, far background - each one flat step
paler than the one in front. 70% calm, 30% detail, and the calm is never empty.
```

---

## 4. Master prompts

### 4.1 The prologue — Ashling descending

> An enormous ancient dragon descending out of a night sky, side view, wings spread wide and
> filling the frame, long neck lowered toward the viewer, jaws parting with furnace light building
> in the throat. Charcoal-black scales with dull ember-orange cracks between them like cooling
> lava. Tattered leathery wings with bone visible through thin membrane. Not armoured, not shiny —
> old, burnt, and enormous. Seen from slightly below so it reads as vast. Nothing else in frame.
>
> `[STYLE BLOCK]`

Generate a second with: `wings swept down and back mid-beat, head turned away, mouth closed.`

### 4.2 The prologue — the Heartwood burning

> A colossal ancient tree alone on open ground at night, trunk as wide as a cathedral, split open
> and burning from the inside out. Fierce orange light pours from the crack and lights the bark
> around it; the rest of the tree stays dark. Half the canopy is gone, the other half still heavy
> with deep green leaves. Thick roots break the surface around its base, grey and dead. Embers
> rising, black smoke. The only light in the picture is the fire.
>
> `[STYLE BLOCK]`

Also generate the **intact** version for contrast — same tree, dawn, whole, faint warm light
glowing from inside the bark seams and from the roots. Calm, sacred, nothing threatening.

### 4.3 The prologue — the vessel

The person who dies in the prologue. **They fight with light, not a weapon** — that rule is what
makes the player's misreading of the scene fair, so do not give them a sword or a staff.

> A lone figure seen from behind at three-quarter angle, standing before a vast fire, worn
> travelling cloak, no weapon of any kind. Both hands open and raised slightly, pale warm light
> gathering around the palms and leaking out from under the collar and sleeves as if the body is
> full of it. Hair lit from within. Exhausted posture but standing straight. Small in frame
> against something enormous.
>
> `[STYLE BLOCK]`

### 4.4 The cave (concept, to brief PixelLab's tileset)

> The inside of a vast underground hollow, damp stone, rough uneven rock walls, shallow water
> puddles reflecting faint light. Thick tree roots break through the stone from above, and light
> glows faintly in their seams. A cluster of warm glowing crystals on the floor is the only real
> light source, and it pools on the wet rock around it. Everything beyond its reach is near black.
> Still, old, and not safe.
>
> `[STYLE BLOCK]`

Use the result as a **reference image** when generating the actual 16×16 tiles in PixelLab —
don't try to cut tiles out of it.

### 4.5 The Lantern Sepulchre (far future, for mood)

> A buried city of pale stone, lit from inside by its own dead: human figures standing and walking
> in the streets, each one glowing faintly from within, faces blank. Lantern posts long dead. The
> architecture is beautiful and far older than anything above ground. Nothing is attacking. It is
> going about its business and that is what is wrong with it.
>
> `[STYLE BLOCK]`

---

## 5. Asking ChatGPT for frames, not pictures

Two habits make the output far more usable:

1. **Name the aspect ratio and say it is one frame of a game.** Add:
   `A single 16:9 frame from a 2D pixel-art game, 480x270 internal resolution, no text, no UI,
no border, no watermark.`
2. **Iterate with edits, not new prompts.** Once a generation is close, ask for changes to _that
   image_ ("make the fire narrower and the bark darker") rather than regenerating. You keep the
   composition instead of rolling the dice again.

---

## 6. What to do first

1. **Cave tileset** in PixelLab, using §4.4 as the reference. Biggest visual return we have.
2. **Ashling** (§4.1), because it unblocks the prologue and it is the shot that sells the game.
3. **The burning Heartwood** (§4.2).

Everything else can wait. Put finished assets in `public/assets/sprites/` or
`public/assets/tilesets/`, add the source to `CREDITS.md`, and open a PR on an `art/` branch.
