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
3. Enter the Glade. [GladeIncident](../src/scenes/world/gladeIncident.ts) pans north to the
   hooded figure, already charging a spell at the great root, which is alive and in flower. He throws two sparks behind him
   without looking round, and they become wolves. He is only buying time.
4. Defeat both wolves in the living forest. The spell swells as each one falls, and neither the
   player nor a shot can reach him. Then he finishes it, the roots burst and he vanishes. The
   forest fades to grey and `glade:aftermath` selects the dead version from then on.
   A violet trail flows out of the stump into the second wolf, which grows into the Ashen Howl.
5. Defeat the Howl and return to Rowan. The [boss](../src/entities/enemies/AshenHowl.ts)
   circles between attacks. Step behind the pink claw arc, pass through the gap
   in the blue howl wave and move between the paths of the spectral wolves. At
   55% health the Howl speeds up and the spectral pack grows from three to five.

## Checkpoints and art

- `fallenWolves` records positions in defeat order. Continuing or dying mid-ambush
  restores only the remaining wolves. The game saves `glade:risen` when the
  transformation finishes, so retries skip it. `boss:ashen-howl` persists victory.
- Saves made while the wolves were still fought in the dead forest carry on there.
- Saves from the older three-wolf encounter have no positions. A partial ambush
  restarts with two wolves. Saves already at the revival use the `fallen` marker.
  To replay the entire scene, use a separate save from before reporting to Rowan.
- `tools/build-grey-figure.py` builds the figure's spell from its PixelLab export and removes
  the axe he was first drawn with.
- Run `npm run assets:rootfall` to regenerate both maps and the new sprites.
  [The map generator](../tools/generate-glade.mjs) places the `roots` marker,
  its collision footprint and both wolf markers. [The sprite generator](../tools/generate-rootfall.mjs)
  adds the curse to the original Howl poses. The root itself comes from
  [build-whisperroot.py](../tools/build-whisperroot.py).
- The road to [the Redwash](WORLD.md) leaves the north of the dead glade once Rowan has given
  out _The Red Road_. The living glade is overgrown there.
- The [aftermath background](../public/assets/maps/glade-aftermath.png),
  [Tiled map](../public/assets/maps/glade-aftermath.tmj) and three snag sprites
  preserve the dead wood from PR #34. Keep the original seeded sequence intact.
  [Atmosphere](../src/scenes/world/village.ts) controls the mist and ash.
  [Music](../src/data/music.ts) keeps _The Last Rook_ under `TRACKS.glade`.
  The living forest uses `TRACKS.village`.
- The [living glade](../src/scenes/world/glade.ts) shares the village's grass, oaks and insects.
  Its trail follows the same curve as the one in the aftermath.
