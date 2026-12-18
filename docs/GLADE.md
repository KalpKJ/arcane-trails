# Willowbrook Glade and the future aftermath

The path behind the player's cottage leads to **Willowbrook Glade**. The living forest
uses the village's grass, oaks, sunlight and music. **Ashen Glade** is the same place
after a future story incident. The cause and timing are still open. No current quest
sets the flag.

## When writing the incident

Import `GLADE_AFTERMATH_FLAG` from `src/data/maps.ts`. At the moment the incident
becomes permanent, call `state.flags.add(GLADE_AFTERMATH_FLAG)` on the active GameState
and save through the normal world save path. The flag value is `glade:aftermath`.
The change takes effect on the next map load. For an incident inside the glade,
reload the World scene at a suitable point in the sequence.

Keep `ashen-glade` as the map ID in exits and saves. Both versions share the
`from-village` spawn, collision grid and southern exit. Existing saves without the
flag get the living forest. In a temporary test save, delete the flag and reload
the area to restore the living version.

## Where to find the original version

- [Aftermath background](../public/assets/maps/glade-aftermath.png) and
  [Tiled map](../public/assets/maps/glade-aftermath.tmj) preserve the clearing from PR #34.
  The three dead trees are `public/assets/sprites/snag-1.png` through `snag-3.png`.
- [Glade generator](../tools/generate-glade.mjs) builds both versions with
  `node tools/generate-glade.mjs`. Keep the original seeded sequence intact.
- [Atmosphere](../src/scenes/world/village.ts) controls the cold mist, light and falling ash.
- [Music](../src/data/music.ts) keeps the original 54 BPM piece _The Last Rook_
  under `TRACKS.glade`. The healthy version uses `TRACKS.village`.
- [Map selection](../src/data/maps.ts) chooses the version once per World scene.
  Verify both versions with `npm run check`, then walk north from the cottage,
  reload with Continue and walk south to check the return and music.
