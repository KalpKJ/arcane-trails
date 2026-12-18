# Willowbrook Glade and the Ashen Glade

The path behind the player's cottage leads to **Willowbrook Glade**. The living forest
uses the village's grass, oaks, sunlight and music. **Ashen Glade** is the same place
after the incident, and the incident is now written.

## The incident

`The Ashen Glade` (`src/data/quests.ts`) runs the whole beat, and
[gladeIncident.ts](../src/scenes/world/gladeIncident.ts) owns the sequence. In order:

1. **Bram** stands across the trail mouth in Willowbrook and will not let anyone past.
   `MAP_REQUIRES['ashen-glade']` refuses the exit with his reason until the contract
   is in hand, so walking around him does not work either.
2. When the player reports the Hollow, **Rowan congratulates them and Bram bursts in**
   with the news. That one conversation has two speakers: a line in `DialogueEntry.lines`
   may be `{ npc, text }` instead of a string, and the box changes name and portrait on it.
   Closing it sets `GLADE_CALLED` (`glade:called`), which moves Bram from the trail to the
   guild hall, and starts the contract.
3. Walking into the `glade-clearing` zone springs the ambush: three wolves, and a **hooded
   figure** up at the treeline cutting at the roots. He is the grey character and nothing in
   the game names him. He leaves when the last wolf is down, and never before `MIN_CUT_MS`.
4. As he goes the colour drains out of the wood: the scene fades to ash, `GLADE_AFTERMATH_FLAG`
   is set and saved, and the World scene reloads the same map at the `clearing` spawn, fading
   back in **from the same ash grey** so it reads as the wood dying rather than a map change.
5. One wolf's body is left where it fell. In the dead wood it gets up as **The Ashen Howl**
   (`src/entities/enemies/AshenHowl.ts`), which is harder than the Mire Heart: it circles,
   dashes in bursts and punishes standing still. `GLADE_RISEN_FLAG` means it has already
   risen, so dying to it does not replay the rising.

Both versions of the map carry the same `clearing` spawn, `glade-clearing` zone and
`fallen`/`cutter`/`wolf-N` markers, so the arena does not move when the wood dies. Only
the dead version has the boss and its `boss-arena` zone.

Keep `ashen-glade` as the map ID in exits and saves. Both versions share the
`from-village` spawn, collision grid and southern exit. Existing saves without the
flag get the living forest. In a temporary test save, delete `glade:aftermath` and
`glade:risen` and reload the area to restore the living version and replay the incident.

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
