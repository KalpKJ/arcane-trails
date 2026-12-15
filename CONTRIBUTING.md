# Contributing

## Branches

- `main` is always playable and builds cleanly. Don't commit to it directly.
- Create a branch per piece of work, named by type:
  `feature/<thing>`, `fix/<thing>`, `chore/<thing>`, `art/<thing>`, `docs/<thing>`.
- Open a pull request into `main`. CI must pass before merging.

## Shared change log

[Main history](https://github.com/KalpKJ/arcane-trails/commits/main/) shows what landed.
[Open pull requests](https://github.com/KalpKJ/arcane-trails/pulls) show work in progress.
Check both before starting. For a local summary, run these from the repository root.

```sh
git fetch origin
git log -10 --first-parent --format="%h %as %an %s%n%b" origin/main
git log --remotes=origin --not origin/main --oneline --decorate -20
```

The first log includes merge descriptions. The second shows commits on fetched branches
outside main, including work without a PR. Some may be stale. Check the PR before assuming
a branch is active. Local edits stay invisible to teammates until shared.

Open a draft PR early for overlapping work and keep its handoff current. Include the tools
used, what changed, checks and anything the next person needs to know. Coordinate before
editing the same map. Only Kalp merges.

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
