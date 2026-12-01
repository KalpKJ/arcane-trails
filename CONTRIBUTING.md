# Contributing

## Branches

- `main` is always playable and builds cleanly. Don't commit to it directly.
- Create a branch per piece of work, named by type:
  `feature/<thing>`, `fix/<thing>`, `chore/<thing>`, `art/<thing>`, `docs/<thing>`.
- Open a pull request into `main`. CI must pass before merging.

## Commits

Small commits that each do one thing, using [Conventional Commits](https://www.conventionalcommits.org/) prefixes:
`feat:`, `fix:`, `refactor:`, `chore:`, `ci:`, `docs:`, `test:`, `art:`.
The subject line says what changed; the body (optional) says why.

## Before pushing

```powershell
npm run check
```

## Maps

- Maps are made in [Tiled](https://www.mapeditor.org/) and saved as JSON (`.tmj`) in `public/assets/maps/`.
- **Tilesets must be embedded** in the map (Phaser cannot read external `.tsx` tilesets).
- Tiles that block movement need the custom boolean property `collides = true`.
- Only one person should edit a given map at a time: Tiled files do not merge well.

## Assets

Every third-party asset must be listed in [CREDITS.md](CREDITS.md) with its source, author and licence
in the same commit that adds it. Prefer CC0 assets. Avoid share-alike (CC-BY-SA, GPL) art unless we agree to it.
