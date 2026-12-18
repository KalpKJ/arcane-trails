# Onboarding — everything we know so far

For a second developer (and their AI) joining Arcane Trails. Read this once, top to bottom.
It should take about ten minutes and it replaces having to ask.

---

## 1. What the game is

A **2D top-down pixel-art action-RPG that runs in a browser**. Think Pokémon's shape — a
village, routes, a cave, NPCs, quests — with real-time action combat rather than turn-based
battles. Phaser 4, TypeScript, Vite. Two developers, **$0 budget**, private repo until release.

Target: **a complete 2–3 hour game with a real ending**, not a 30-hour epic. A short arc that
ships beats a long one that gets abandoned.

## 2. Get it running

```powershell
git clone https://github.com/KalpKJ/arcane-trails.git
cd arcane-trails
npm install
npm run dev
```

Open the URL Vite prints. `?debug` draws physics bodies. `?class=hunter` skips straight into a
new game as the Hunter, which is the fastest way to test combat.

Before pushing anything: `npm run check` (typecheck + lint + format + tests).

### The developer menu

**Press F9** (or the backtick key) at any time to open it. Three pages, left and right to
change page:

| Page              | What it does                                                            |
| ----------------- | ----------------------------------------------------------------------- |
| Story checkpoints | Drops you into any point of the story, as either class                  |
| Warp              | Moves the playthrough you already have to any map                       |
| Cheats            | God mode, gold, levels, every item, kill everything here, wake the boss |

**`?dev=<checkpoint>` boots straight into one**, which is the one that saves real time:
`http://localhost:5173/?dev=ashen-howl` is in the second boss fight about seven seconds after
you hit reload. `?dev=` on its own opens the menu. Add `&class=hunter` for the other class.
The ids are listed in [src/dev/checkpoints.ts](../src/dev/checkpoints.ts): `waking`,
`village`, `trial`, `trial-report`, `herbalist`, `wolves`, `hollow`, `mire-heart`, `elin`,
`congratulation`, `glade-trail`, `ambush`, `wolves-in-ash`, `ashen-howl`, `rising`, `done`.

A checkpoint writes the save, so it replaces whatever playthrough was there. It only names
the quests and the handful of flags no quest implies; the ability, the boss flags, the reward
items and the gold are worked out from `QUESTS`, so a checkpoint cannot drift out of step
with the story. **Add a checkpoint whenever you add a beat** - it is three lines, and it is
the difference between testing the end of the game in ten seconds and in forty minutes.

None of this reaches players: `main.ts` loads it inside `if (import.meta.env.DEV)`, which
Vite strips from a build along with everything `src/dev/` imports.

## 3. The story in one paragraph

Under the whole continent runs the **Whisperroot**, which looks like roots and glows. Where it
nears the surface it grows **lumen crystals**, and their light does exactly one thing: it keeps
things ordinary. Every village exists because there was light in the ground there first. The
Whisperroot is not a plant — it is the root system of something buried and asleep, and the light
is what keeps it asleep. The crystals are going out. You are a new guild recruit, and every
power you earn is light taken out of the world and carried in your body. By the last act you are
the brightest thing alive, which is exactly what someone has been waiting for.

**Full version: `docs/PITCH.md`.** Read it before writing a line of dialogue. `docs/WORLD.md`
has the mythology, power system, regions and bestiary; `docs/STORY.md` has the opening beat by
beat.

**The spoiler, so you don't contradict it:** Guildmaster Rowan is arranging all of it, and he is
not doing it out of malice. He is the second villain, not the first — his own master is the
voice in the prologue, and is never named.

## 4. What exists right now

**Built and working:**

- Two classes (Arcanist, Hunter) with their own attacks, resources and gear
- Three maps: Willowbrook (village), Whispering Woods, Whisperroot Hollow (cave)
- Three enemies: slime, wolf, and the Mire Heart boss
- A three-quest story chain with five named NPCs and state-gated dialogue
- Shop, inventory, equipment, levelling, loot, chests, saving
- Title screen, class select, pause, settings with key remapping, credits
- Light Orb: a learned utility spell that wakes crystals and opens a barrier
- Cave darkness with a real light model; contact shadows in the overworld
- 69 tests, CI-clean typecheck/lint/format

**Deliberately gated (recent work):**

- Your class ability is **locked** until you turn in the trial contract — the first earned power
- One contract at a time; NPCs won't offer a second
- The Woods stay shut until Rowan signs your contract
- The Hollow stays shut until Elin's trail is finished
- The boss arena seals once the Mire Heart wakes
- Elin can't be spoken to until the boss is dead

**Not built yet:**

- The prologue cutscene (blocked on art — see §6)
- Regions 4–7, and every enemy past the first three
- Any ending

## 5. How we work

Full rules in `CONTRIBUTING.md`; the short version:

- `main` is always playable. Never commit to it.
- Branch per piece of work, PR into `main`. **Kalp merges. Nobody else, and no AI, ever merges.**
- `npm run check` must pass before you push.
- Small commits, each doing one thing. The body says _why_.
- **Only one person edits a given `.tmj` map at a time** — Tiled files do not merge.
- Third-party assets go in `CREDITS.md` in the same commit that adds them. Prefer CC0.

**If you use an AI agent:** the repo has `AGENTS.md` at the root. Codex and most agents read it
automatically. It contains the architecture map and the gotchas that have already cost us time —
point your agent at it before anything else.

## 6. The honest state of the art

This is our weakest area and we know it. Current state:

- **Characters and enemies**: real PixelLab art, 48×48, four directions plus run cycles. Fine.
- **Tilesets**: still programmer-drawn placeholders generated by `tools/generate-placeholder-art.mjs`.
  **This is the single biggest reason the game looks cheap.** Not the characters — the ground.
- **Lighting**: the cave has a real light model. The overworld has contact shadows and no global
  tint (deliberately, like Pokémon FireRed). It is flat but honest.
- **No cutscene art at all.**

What we need, in priority order, is in `docs/ART-BRIEF.md`. How to actually produce it — including
what AI image tools can and cannot do — is in `docs/ART-PIPELINE.md`. **Read the pipeline doc
before generating anything**; it will save you a day of making sprite sheets that can't be used.

## 7. Where things live

```
src/data/        the game as data: classes, enemies, items, quests, npcs, maps, spells
src/entities/    Player, enemies, projectiles, pickups, chests, dungeon props
src/scenes/      Boot, Title, ClassSelect, World, Hud, Dialogue, Shop, Inventory, Pause, Settings, Credits
src/systems/     QuestLog, Inventory, progression, save, settings, input, audio, Lighting
src/state/       GameState — the playthrough
tools/           map and placeholder-art generators (Node scripts)
public/assets/   sprites, tilesets, maps (.tmj), audio
docs/            the story and art docs
```

## 8. Good first tasks

Things that are self-contained, useful, and won't collide with work in flight:

1. **A cave tileset** (`docs/ART-BRIEF.md` §5). The Hollow's _layout_ is already good — carved
   rooms, wall faces, moss, boulders. It reads badly purely because the eight cave tiles are
   placeholders. This is the highest visual return in the project.
2. **A fourth enemy.** The rule is in `docs/WORLD.md`: every enemy must ask a different question.
   `Thresher` (ignores knockback, so kiting stops working) is specced and unbuilt.
3. **Tune the Mire Heart.** Its hitbox grew from 24×16 to 40×24 when the real art landed and the
   fight has not been re-balanced since.

Say which one you're taking before you start, so we don't both do it.
