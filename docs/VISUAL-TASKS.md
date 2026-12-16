# Visual tasks

Everything the game still needs drawn, in priority order, with the exact specs each asset has
to meet. Kalp and Claude are on bugs and mechanisms; this list is the art side.

Read `docs/ART-PIPELINE.md` first — it says which tool to use for what and why ChatGPT cannot
make sprite sheets. Master style block and per-scene prompts live there too.

---

## The character sheet spec (read once, applies to every person and animal)

Every character in the game uses the same layout. Get this wrong and the engine will load it
without complaining and animate garbage.

|             |                                                                     |
| ----------- | ------------------------------------------------------------------- |
| **File**    | PNG, transparent background, `public/assets/sprites/npc-<name>.png` |
| **Size**    | **144 × 192** exactly                                               |
| **Frame**   | 48 × 48, so **3 columns × 4 rows**                                  |
| **Columns** | `stand`, `step A`, `step B` — in that order                         |
| **Rows**    | `0 = facing down (front)`, `1 = left`, `2 = right`, `3 = up (back)` |

Three constraints that are not obvious:

1. **Left and right are separate rows, not mirrors.** Draw both. Row 1 faces screen-left.
2. **The breathing idle is generated in code** by shifting the **top 25 px** of each frame down
   by one pixel. So the character's head and shoulders must sit inside the top 25 px of the
   frame, and the waist down must be below it, or breathing will shear them in half.
3. **The figure stands at the bottom of the frame.** Feet near y=46; the engine sorts characters
   by their feet and puts the contact shadow there.

Anything that is not a character — props, tiles, scenery — has no fixed layout; just say what
size you used.

---

## 1. Two village children — **asked for, do this first**

Two kids playing in the plaza, to make Willowbrook feel lived in. Two separate sheets.

**Generate on PixelLab** (`pixellab.ai/create-character`, 4 directions, export as a sprite
sheet), then check it against the spec above and fix the frame size in Pixelorama if needed.

### `npc-child-boy.png`

> A small village boy about eight years old, seen from directly above at a top-down RPG angle.
> Scruffy brown hair, a patched oatmeal tunic too big for him, bare feet, a short length of
> stick held in one hand like a sword. Cheerful, mid-play, slightly dirty. Full body, four
> directions, walk cycle.
>
> `[STYLE BLOCK from ART-PIPELINE.md §3]`

### `npc-child-girl.png`

> A small village girl about seven years old, seen from directly above at a top-down RPG angle.
> Dark hair tied back with a scrap of red cloth, a faded green pinafore over a cream shirt,
> simple shoes, both hands cupped as if carrying something small and precious. Cheerful,
> mid-play. Full body, four directions, walk cycle.
>
> `[STYLE BLOCK from ART-PIPELINE.md §3]`

**They must read as children next to the adults** — the villagers are roughly 34 px tall inside
their 48 px frame, so draw the kids at about **24 px tall**, same frame size. If they come out
adult-proportioned, regenerate; shrinking an adult sprite reads as a dwarf, not a child.

When both PNGs are in `public/assets/sprites/`, tell Kalp and Claude will wire them up — it
needs a `TextureKey`, a loader entry, a `CHARACTER_SHEETS` entry, an `NpcDef` with dialogue and
a map object. **Art only on your side.**

---

## 2. The cave tileset — **biggest visual return in the project**

The Hollow's _layout_ is already good: carved rooms and corridors, wall faces where a wall meets
open floor, moss and cracked-floor variation, boulders, stalagmites. It reads badly purely
because its eight tiles are programmer-drawn placeholders.

Eight 16×16 tiles, in this exact order, replacing the ones of the same name:

`cave floor` · `moss floor` · `cave wall (top)` · `wall face (front of a wall)` · `boulder` ·
`cave mouth` · `cracked floor` · `stalagmite`

Prompt and the concept-art reference are in `ART-PIPELINE.md` §4.4. Use PixelLab's tileset
tooling, chaining off the floor tile as the base so they share a palette.

**It must tile seamlessly.** Test it by pasting the tile into a 6×6 grid before calling it done —
if you can see where the tiles meet, it isn't finished.

---

## 3. The prologue scenes

The cutscene is three images, and it is the shot that sells the game. All three prompts are in
`ART-PIPELINE.md` §4.1–4.3. **Generate Ashling first** — it unblocks the most.

| asset                   | size                 | notes                                                           |
| ----------------------- | -------------------- | --------------------------------------------------------------- |
| `ashling.png`           | 256 × 160, two poses | the dragon. Wings up and wings down                             |
| `heartwood-burning.png` | 240 × 220            | the tree, split and burning                                     |
| `heartwood.png`         | 240 × 220            | the same tree intact, for contrast                              |
| `vessel.png`            | 96 × 96, two poses   | **no weapon** — they fight with light. This matters to the plot |
| `master-silhouette.png` | 64 × 112             | flat black fill, no interior detail at all                      |

These are the ones to make in **ChatGPT**, not PixelLab, then run through
`python tools/pixelize.py` and hand-clean. ART-PIPELINE §2 explains why.

---

## 4. Overworld tiles: variants and edges

Two structural problems, both still open after the ground-tile pass:

- **Variant tiles.** One grass tile covering a whole field will always show a rhythm. Two or
  three alternates, scattered like the flowers already are, kills it.
- **Edge transitions.** Grass still meets path and plaza with a hard rectangular edge. This is
  now the clearest amateur tell in the overworld.

**Coordinate before starting this one** — it needs tile indices and the map generators to change,
which is code as well as art. Talk to Kalp first.

---

## 5. Item icons

`src/data/items.ts` has 15 items and **not one of them has an icon** — there is no texture field
at all. The inventory and shop are text.

16 × 16 icons on transparent backgrounds, one per item: staves, bows, armour, trinkets, potions.
Read the item list for names and flavour. Keep them readable at 1× against a dark panel: strong
silhouette, two or three tones, no fine detail.

Needs a small code change to add the field, so flag it when the icons are ready.

---

## 6. Effects

Small, high-impact, and entirely missing. Each is a short strip of 3–5 frames, 16×16 or 32×32:

- hit spark (when a projectile lands)
- enemy death puff
- level-up flourish
- the Light Orb's glow
- footstep dust

---

## 7. Later, not now

- **Interior tileset** for the bedroom the prologue cuts to (`ART-PIPELINE.md` §4.6)
- **New enemies** — `Thresher`, `Wisp-hound`, `Rootling`, `Husk-bearer`, `Choirman`,
  `Cinder-wyrmling`. Each is specced in `docs/WORLD.md` §5 with the question it asks the player
- **Dialogue portraits** — a big upgrade to how the game reads, but it is a lot of drawing and a
  UI change, so it needs a decision before anyone starts

---

## How to hand work back

Put finished assets in `public/assets/sprites/` or `public/assets/tilesets/`, add the source and
licence to `CREDITS.md` in the same commit, and open a PR on an `art/` branch. Only Kalp merges.

**Say which item you are taking before you start**, so two people don't draw the same cave.
