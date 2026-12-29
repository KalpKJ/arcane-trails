# Arcane Trails

A small top-down pixel-art action-adventure RPG that runs in the browser.
Built with [Phaser 4](https://phaser.io/), TypeScript and [Vite](https://vite.dev/).

## Requirements (Windows 11)

- **Node.js 22.12 or newer** (LTS). Install with:
  ```powershell
  winget install OpenJS.NodeJS.LTS
  ```
- **Git**:
  ```powershell
  winget install Git.Git
  ```
- Optional: [Visual Studio Code](https://code.visualstudio.com/) (the repo recommends the ESLint, Prettier and EditorConfig extensions), and [Tiled](https://www.mapeditor.org/) for editing maps.

## Getting started

```powershell
git clone https://github.com/KalpKJ/arcane-trails.git
cd arcane-trails
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).
Add `?debug` to the URL to draw physics bodies.

## Balance lab (development only)

Run `npm run dev` and open [Balance lab](http://localhost:5173/balance.html) on the
port printed by Vite. You can also press F9, switch to Cheats and select **Open balance lab**.

Compare both classes at the same level, edit the eight equipment slots, then return
to Combat to see how the builds fare. Progression & gold models a separate route from
level 1. Choose how many contracts to finish and enter purchases at Tobin’s shop.
Export CSV saves all three views together. Reset returns to the default scenario.

These are single-target estimates from game data. See **How the estimates work**
for assumptions. The dashboard reads no saves and is excluded from production builds.

## Controls

| Input                       | Action                                |
| --------------------------- | ------------------------------------- |
| WASD / arrow keys           | Move                                  |
| Left click (hold to repeat) | Basic attack towards the cursor       |
| Space or J                  | Basic attack in the facing direction  |
| R or K                      | Class ability in the facing direction |
| Hold Shift                  | Sprint                                |
| Ctrl                        | Dodge (brief invulnerability)         |
| E                           | Talk, open chests, use shrines        |
| L or 1                      | Cast Light Orb (once learned)         |
| Q                           | Drink a health potion                 |
| I or Tab                    | Inventory: equip items, compare stats |
| Esc or P                    | Pause menu (settings, save and quit)  |
| M                           | Mute                                  |

Gameplay keys can be remapped in **Settings** (pause menu or title screen); the defaults are
shown above. Esc, Enter, M and P stay fixed so nobody can lock themselves out of the menus.

**Quick testing:** the game starts on the class selection screen. Add `?class=hunter` or
`?class=arcanist` to the URL to skip it, e.g. http://localhost:5173/?class=hunter.

## Game rules so far

- Enemies give XP and drop gold, sometimes items. Levels go up to 10; each level raises
  health, mana/focus and attack, and fully heals you.
- Items live in `src/data/items.ts`. Weapons are class-specific (staves or bows).
- Defeat sends you back to the entrance you used to enter the current area (the checkpoint)
  and drops 25% of your gold in a satchel where you fell. Walk back to it to recover the gold.
  The satchel is saved, so it waits for you even after a reload.
- **Health potions** heal 40% of your health (Q). You start with 2, can carry 9, find them on
  slimes and wolves, and buy them from Tobin. Arriving in **Willowbrook** fully restores you.
- **Music** is original chiptune played live by `src/systems/music/MusicPlayer.ts` from the
  patterns in `src/data/music.ts`; each area has its own theme and bosses switch to a battle track.
- Volume, mute and key bindings are kept in localStorage separately from the save.
- The game **autosaves** to the browser's localStorage when you change area, make quest
  progress, level up, open a chest or close a menu. The title screen offers **Continue**.
  Starting a new game replaces the save. No account or server is involved.
- **Whisperroot Hollow** (the cave below Elin's camp) is dark. Learn the **Light Orb** at its
  shrine, carry the orb near all three lumen crystals to lift the barrier, and face the
  **Mire Heart**. Every boss attack is shown as a red area on the ground first; stay out of it.
  Defeated bosses stay defeated.

## Content and where it lives

| What                 | File                                            |
| -------------------- | ----------------------------------------------- |
| Music                | `src/data/music.ts`                             |
| Credits screen       | `src/data/credits.ts`                           |
| Classes and attacks  | `src/data/classes.ts`                           |
| Enemies and loot     | `src/data/enemies.ts`                           |
| Items                | `src/data/items.ts`                             |
| NPCs, dialogue, shop | `src/data/npcs.ts`                              |
| Quests               | `src/data/quests.ts`                            |
| Utility spells       | `src/data/spells.ts`                            |
| Maps                 | `src/data/maps.ts` + `public/assets/maps/*.tmj` |

### Map objects (Tiled "Objects" layer)

| Type      | Shape     | Properties                                                           |
| --------- | --------- | -------------------------------------------------------------------- |
| `spawn`   | point     | name it; `start` is the default                                      |
| `exit`    | rectangle | `targetMap`, `targetSpawn`                                           |
| `zone`    | rectangle | name it; quests can require reaching it; `boss-arena` wakes the boss |
| `enemy`   | point     | `enemyId` (`slime`, `wolf`, `mire-heart`)                            |
| `npc`     | point     | `npcId`, optional `facing`                                           |
| `chest`   | point     | unique name, `itemId`, `gold`                                        |
| `shrine`  | point     | `spell` (`light-orb`)                                                |
| `crystal` | point     | unique name; all crystals open the map's barriers                    |
| `barrier` | rectangle | unique name                                                          |
| `light`   | point     | `radius` in pixels (only matters in dark maps)                       |

Map property `dark` = `true` makes a map dark.

Bindings live in `src/systems/InputMap.ts` (`DEFAULT_BINDINGS`).

## Placeholder art

Run `npm run assets:village` to regenerate Willowbrook, its landmarks, the old well and [both versions of the glade](docs/GLADE.md).
Run `npm run assets:woods` to repaint Whispering Woods from its map.
Run `npm run assets:hollow` to repaint Whisperroot Hollow from its map.
Run `npm run assets:interiors` to regenerate the five Willowbrook room maps, their pixel art and the wake-up sprites.
The outdoor maps use `npm run assets:placeholder`. Generate sound effects with
`npm run assets:sfx` (see `tools/`). Projectile and particle textures are drawn in code
(`src/scenes/generatedTextures.ts`). Real sprites can
replace the PNGs in `public/assets/` as long as they keep the same layout:

- `sprites/player-arcanist.png`, `sprites/player-hunter.png` (and the generic `player.png`):
  **48×48** frames, 3 columns (stand, step A, step B) × 4 rows (down, left, right, up).
  Generated with PixelLab. Source exports live in `characters/`. The two classes also have
  `-walk`, `-run` and `-attack` sheets with 64×64 frames, built by `tools/build-heroes.py`.
- `sprites/npc-*.png`: villagers, same 48×48 layout as the player sheets (also from PixelLab)
- `sprites/chest.png`: 16×16 frames: closed, open
- `sprites/wolf.png`: 16×16 frames facing right: run A, run B, crouch (wind-up), leap
- `sprites/slime.png`: 16×16 frames: rest, squash (wind-up), stretch (hop)
- `sprites/mire-heart.png`: 32×32 frames: rest, squash, stretch
- `sprites/crystal.png`, `sprites/shrine.png`: 16×16 frames: inactive/active
- `tilesets/placeholder.png`: 16×16 tiles. Tiles with the `collides` property block movement.

The maps are generated by `tools/generate-village-map.mjs`, `tools/generate-woods-map.mjs` and
`tools/generate-cave-map.mjs`.
Once a map is edited by hand in Tiled, stop regenerating it (the script overwrites it).

## Scripts

| Command           | What it does                                           |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Start the dev server with hot reload                   |
| `npm run build`   | Type-check and build the game into `dist/`             |
| `npm run preview` | Serve the production build locally                     |
| `npm run check`   | Typecheck, lint, format check and tests (CI runs this) |
| `npm run format`  | Auto-format all files with Prettier                    |
| `npm test`        | Run unit tests with Vitest                             |

## Project layout

```
public/assets/      Art, maps and audio served as-is
src/config.ts       Global constants (resolution, tile size, debug flag)
src/scenes/         Phaser scenes (boot/loading, world, HUD)
src/entities/       Player, enemies and other game objects
src/systems/        Game logic that is not tied to one entity (input, combat)
src/data/           Data-driven definitions (enemy stats, etc.)
tools/              Node scripts that generate placeholder assets
```

## Deployment

The game is a static site. `npm run build` produces `dist/`, which can be hosted anywhere.
The full step-by-step release checklist is in [docs/RELEASE.md](docs/RELEASE.md).

- **GitHub Pages:** `.github/workflows/deploy.yml` publishes `main` automatically, but only
  once the repository is public (Pages is free for public repos only). After making it public:
  Settings → Pages → Source: **GitHub Actions**, then push to `main` or run the workflow manually.
  The game will be at `https://kalpkj.github.io/arcane-trails/`.
- **itch.io:** zip the contents of `dist/` and upload it as an HTML5 project.

The Vite `base` is relative (`./`), so the same build works at any URL path.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch and commit conventions.
Third-party assets and their licences are listed in [CREDITS.md](CREDITS.md).
