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

- **GitHub Pages:** `.github/workflows/deploy.yml` publishes `main` automatically, but only
  once the repository is public (Pages is free for public repos only). After making it public:
  Settings → Pages → Source: **GitHub Actions**, then push to `main` or run the workflow manually.
  The game will be at `https://kalpkj.github.io/arcane-trails/`.
- **itch.io:** zip the contents of `dist/` and upload it as an HTML5 project.

The Vite `base` is relative (`./`), so the same build works at any URL path.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch and commit conventions.
Third-party assets and their licences are listed in [CREDITS.md](CREDITS.md).
