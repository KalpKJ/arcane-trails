# Willowbrook Glade and the Ashen Glade

The path behind the player's cottage leads to Willowbrook Glade. Both versions use
the map ID `ashen-glade` in exits and saves. [Map selection](../src/data/maps.ts)
switches the scenery, lighting and music when the roots break.

## Playing the incident

1. Defeat the Mire Heart, speak to Elin and turn in _Into the Hollow_ to Mira.
   Bram still blocks the path behind the cottage.
2. Report to Rowan in the guild hall. After his first line, the room shakes.
   [BramRunScene](../src/scenes/BramRunScene.ts) shows Bram hearing two blasts
   at the trail and running to the guild. The player's checkpoint stays in the hall.
   [WorldScene](../src/scenes/WorldScene.ts) brings Bram through the door and resumes
   the conversation. Closing it sets `glade:called`, moves Bram into the guild and
   starts [The Ashen Glade](../src/data/quests.ts).
3. Enter the Glade. [GladeIncident](../src/scenes/world/gladeIncident.ts) pans north
   to the hooded figure striking the exposed roots. The third blow shatters them.
   The figure vanishes and the forest fades to grey. The `glade:aftermath` flag
   selects the dead forest and its music on subsequent visits.
4. Defeat two wolves in the clearing. Each leaves a body where it fell. A violet
   trail flows out of the stump and into the second body, which grows into the
   Ashen Howl. The first body stays in the clearing, even after victory.
5. Defeat the Howl and return to Rowan. The [boss](../src/entities/enemies/AshenHowl.ts)
   circles between attacks. Step behind the pink claw arc, pass through the gap
   in the blue howl wave and move between the paths of the spectral wolves. At
   55% health the Howl speeds up and the spectral pack grows from three to five.

## Checkpoints and art

- `fallenWolves` records positions in defeat order. Continuing or dying mid-ambush
  restores only the remaining wolves. The game saves `glade:risen` when the
  transformation finishes, so retries skip it. `boss:ashen-howl` persists victory.
- Saves from the older three-wolf encounter have no positions. A partial ambush
  restarts with two wolves. Saves already at the revival use the `fallen` marker.
  To replay the entire scene, use a separate save from before reporting to Rowan.
- Run `npm run assets:rootfall` to regenerate both maps and the new sprites.
  [The map generator](../tools/generate-glade.mjs) places the `roots` marker,
  its collision footprint and both wolf markers. [The sprite generator](../tools/generate-rootfall.mjs)
  draws the crown and stump and adds the curse to the original Howl poses.
- The [aftermath background](../public/assets/maps/glade-aftermath.png),
  [Tiled map](../public/assets/maps/glade-aftermath.tmj) and three snag sprites
  preserve the dead wood from PR #34. Keep the original seeded sequence intact.
  [Atmosphere](../src/scenes/world/village.ts) controls the mist and ash.
  [Music](../src/data/music.ts) keeps _The Last Rook_ under `TRACKS.glade`.
  The living forest uses `TRACKS.village`.
