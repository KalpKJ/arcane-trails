# AGENTS.md — Arcane Trails

Instructions for AI coding agents (Codex, Claude Code, Cursor) working in this repo.
Humans: read `README.md` and `CONTRIBUTING.md` instead; this file repeats them in agent-shaped form.

## What this is

A 2D top-down pixel-art action-RPG that runs in the browser. **Phaser 4 + TypeScript + Vite.**
Two people build it, budget is **$0**, the repo is **private until release**.

Read `docs/ONBOARDING.md` before your first change. It is the full briefing.

## Session handoff

Before editing, follow the [shared change log](CONTRIBUTING.md#shared-change-log).
Review recent changes on main and open PRs, then flag any overlap to the developer.
If you cannot check either source, say so. Keep the PR handoff current and name the
tools used. Never merge.

## Commands

```bash
npm install
npm run dev          # Vite dev server, usually http://localhost:5173  (?debug draws physics bodies)
npm run check        # typecheck + lint + format check + tests. MUST pass before you push.
npm test             # vitest only
npm run assets:placeholder   # regenerates maps + placeholder tiles. See the warning below.
```

## Hard rules

1. **Never merge a pull request.** Open it and stop. A human merges. This is not negotiable.
2. **Never commit to `main`.** Branch per piece of work: `feature/…`, `fix/…`, `docs/…`, `art/…`.
3. **Branch from current `main`, and merge `main` in before opening a PR.** The owner merges fast,
   so a branch cut an hour ago will silently revert whatever landed since. Check with
   `git diff --stat origin/main..HEAD` before opening a PR: if it shows deletions you did not
   intend, you are about to destroy someone's work.
4. **`npm run check` must pass.** 69 tests today; don't lower that number.
5. **Don't run `npm run assets:placeholder` casually.** It regenerates the maps from
   `tools/*.mjs` and overwrites hand edits. Real enemy art is deliberately no longer generated
   by it — regenerating will not clobber the sprites, but it will clobber map edits.

## Architecture: who owns what

Put a change in the layer that owns the invariant. The common mistake is patching a call site.

| concern                                                                       | owner                                           |
| ----------------------------------------------------------------------------- | ----------------------------------------------- |
| The playthrough (survives map changes and reload)                             | `src/state/GameState.ts`                        |
| Story flags — learned spells, lit crystals, defeated bosses, taught abilities | `GameState.flags` (a `Set<string>`)             |
| What finishing a quest gives you                                              | `rewards` in `src/data/quests.ts`               |
| Quest progress and the one-contract-at-a-time rule                            | `src/systems/QuestLog.ts`                       |
| Which line an NPC says                                                        | `pickDialogue()` in `src/data/npcs.ts`          |
| Which maps are shut, and why                                                  | `MAP_REQUIRES` in `src/data/maps.ts`            |
| Player stats, attacks, resource                                               | `src/data/classes.ts`, `src/entities/Player.ts` |
| The world, exits, enemies, loot, lighting                                     | `src/scenes/WorldScene.ts`                      |
| HUD, slots, hints                                                             | `src/scenes/HudScene.ts`                        |
| Save format and migrations                                                    | `src/systems/save.ts`                           |

Scenes: `Boot → Title → ClassSelect → World (+ Hud)`, with `Dialogue`, `Shop`, `Inventory`,
`Pause`, `Settings`, `Credits` launched on top.

## Gotchas that have already cost us time

- **Phaser 4 Arcade bodies do not scale with `setScale()`.** Verified live. If you resize a
  sprite you must re-fit `setSize()` / `setOffset()` by hand.
- **The canvas renders at `GAME_WIDTH * RENDER_SCALE`** and every camera zooms by `RENDER_SCALE`
  (`src/config.ts`). This is what makes text legible. It also means **camera-fixed objects
  (`setScrollFactor(0)`) are scaled too** — a full-screen overlay must be placed at
  `OVERLAY_ORIGIN`, not `(0, 0)`, or it lands off the top-left corner.
- **Scene instances do not exist right after `new Phaser.Game()`.** Wait for
  `Phaser.Core.Events.READY`. `BootScene` therefore sets its own camera zoom in `preload()`.
- **Bump `SAVE_VERSION` when a save must record something new.** `parseSave` discards saves
  whose version does not match, which is the migration mechanism. A save that silently lacks a
  new flag can lock a player out of a power forever.
- **A light inside a shadow-casting mass is shut in** and lights nothing. Fixtures and back
  walls take `occ: 0`; only ground and real solids block light.
- **Maps are generated**, then read as `.tmj`. Tilesets must be embedded; collision is a per-tile
  `collides` property.

## Story and design

The game has a written spine. **Read it before touching dialogue, quests or progression**, and
do not invent lore:

- `docs/PITCH.md` — the story in plain words. Start here.
- `docs/STORY.md` — the opening beat by beat, and the earning rule.
- [Glade story handoff](docs/GLADE.md) — living forest, saved Ashen Glade aftermath and music.
- `docs/WORLD.md` — mythology, power system, regions, bestiary, the villains.
- `docs/ART-BRIEF.md`, `docs/ART-PIPELINE.md` — what art is needed and how it is made.
- [Visual identity](docs/VISUAL-IDENTITY.md) — shared proportions, palettes, animation, lighting, UI and collision rules.
- `docs/VISUAL-TASKS.md` — the art queue, with the sprite spec and the prologue art contract.

**The one rule that drives the design:** the player starts with their basic attack and nothing
else. Every power past it is handed over by a named character or taken off a boss. If you are
adding something the player can do, decide who gives it to them.

## Style

- TypeScript strict. No `any` unless you explain why in a comment.
- Comments say **why**, not what. Our reviewers delete comments that restate the code.
- Prettier decides formatting. Don't argue with it, run it.
- Prose in dialogue and docs is British-ish and plain. No exclamation marks in NPC lines unless
  someone is shouting.
