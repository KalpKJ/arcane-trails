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

## 3. The prologue cutscene — **the scene is built, it needs paintings**

The prologue plays on New Game, between the title and class selection: seven beats, skippable
with any key. **It already runs.** Every beat is currently coloured rectangles with labels on
them, because the hard part of a cutscene is timing and timing can only be judged by watching
it. The timing is done. What is missing is the art.

### The contract

**Author every painting at exactly 480 x 270.** Not larger. The scene draws it at the design
resolution and the camera magnifies the whole frame afterwards, so a 480x270 image is upscaled
on whole pixels and stays crisp; a 960x540 one gets squeezed down to 480x270 first, which
resamples it and throws the pixel art away. This is the single easiest way to waste a day here.

Transparent background is not wanted: these are full frames, edge to edge.

### The five frames

| beat | file to create                                 | what is in it                               | prompt                 |
| ---- | ---------------------------------------------- | ------------------------------------------- | ---------------------- |
| 2    | `public/assets/cutscene/heartwood-burning.png` | the tree, split and burning, night          | `ART-PIPELINE.md` §4.2 |
| 3    | `public/assets/cutscene/ashling.png`           | the dragon filling the sky, coming down     | §4.1                   |
| 4    | `public/assets/cutscene/the-master.png`        | a hooded silhouette, almost nothing visible | §4.3 (the Master)      |
| 5    | `public/assets/cutscene/the-vessel.png`        | the figure, lit from inside, **no weapon**  | §4.3 (the vessel)      |
| 7    | `public/assets/cutscene/bedroom.png`           | a plain cottage bedroom, morning light      | §4.6                   |

Beats 1 and 6 are deliberately text on black and need no art.

### Wiring one in — three edits, then it is done

1. **`src/assets.ts`** — add a key:
   ```ts
   CutHeartwood: 'cut-heartwood',
   ```
2. **`src/scenes/BootScene.ts`** — load it beside the other images in `preload`:
   ```ts
   this.load.image(TextureKey.CutHeartwood, 'assets/cutscene/heartwood-burning.png');
   ```
3. **`src/scenes/CutsceneScene.ts`** — on that beat in `BEATS`, add `art` and **delete its
   `boxes`**:
   ```ts
   { name: 'the Heartwood, burning', ms: 4200, sky: 0x120d1c, art: TextureKey.CutHeartwood },
   ```

Nothing else changes. Do them one beat at a time and watch the cutscene after each; a frame
that is wrong is much easier to find when it is the only one that changed.

### Checking it

`npm run dev`, then New Game from the title. The corner shows `[n/7] beat name` while a beat is
still grey-boxed, so you can see at a glance which ones are left. `npm run check` must pass.

**Do not retime the beats** without saying so — the durations were tuned against the grey box
and they are the one part of this that is finished.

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
