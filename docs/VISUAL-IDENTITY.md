# Arcane Trails · Visual identity

Build each scene around a readable silhouette. In Willowbrook, golden light catches the grass
and the edges of roofs. On the eastern road the greens cool, and the brightest colours in the
woods belong to magic. Keep paths quiet enough to follow even with the HUD open.

Use [the shared values](../src/data/visuals.ts) for new work. Change those values and this
guide together. [Visual tasks](VISUAL-TASKS.md) lists individual art requests.

## Scale and alignment

The view is **480 × 270**. One world pixel is one painted pixel. Use transparent PNGs, hard
edges and 16 × 16 tiles. Draw scenery at its final size. Keep movement continuous in physics
and round at draw time. The camera's integer 2–4× zoom gives type a sharper raster while
preserving the same field of view.

| Subject  | Art at 1×                                     | Placement and solid area                            |
| -------- | --------------------------------------------- | --------------------------------------------------- |
| Hero     | 48 × 48 frame, roughly 37–40 px tall standing | 14 × 12 body at (17, 30)                            |
| Villager | Same frame, children roughly 21–24 px tall    | 14 × 8 body at (17, 34)                             |
| Chest    | Two 32 × 32 frames side by side               | 16 × 30 body at (8, 2)                              |
| Tree     | 56 × 72                                       | 2 × 3 tiles, 2 × 2 where the road cuts the last row |
| House    | 128, 144 or 192 px wide × 106 high            | 8, 9 or 12 tiles across, 6 deep                     |

Count rows from zero. On a new standing figure, place the soles on row **41** and leave the
six rows below clear. The body ends at y = 42. Use the body bottom for ground contact even
when existing NPC art varies slightly. Keep the same baseline through every hero pose.

Anchor houses and trees at the bottom centre of the underlying tiles. Draw them at depth
one pixel above their base in the sort order. Retain the Tiled collision layer beneath the
art. Let the crown and eaves overhang. When changing a sprite, walk around it from four
directions with `?debug` and check doorways, narrow paths and chest access.

## Regional colour and texture

Sample midtones from the local tiles. Pick shadow, lit edge and occasional bright detail
from the same row. The contact column sets the strength of the shadow under a figure.
The last column is the chance of adding a tuft or chip on a free, plain tile.

| Region                     | Shadow    | Edge      | Accent    | Contact | Extra detail |
| -------------------------- | --------- | --------- | --------- | ------- | ------------ |
| Willowbrook                | `#203432` | `#B5D661` | `#FFDD72` | 33%     | 13.5%        |
| Whispering Woods           | `#101D30` | `#77AE76` | `#94E9D6` | 36%     | 30%          |
| Glade before the incident  | `#1C3733` | `#C5DF89` | `#FFEFBE` | 30%     | 24%          |
| Glade aftermath            | `#201A30` | `#8F94AD` | `#E4E2DB` | 31%     | 0%           |
| Whisperroot Hollow         | `#100E21` | `#8392A8` | `#60FFDB` | 38%     | 18%          |
| The Redwash                | `#1A0A10` | `#9A5A52` | `#E08A78` | 36%     | 0%           |
| Old Well                   | `#1A0D27` | `#68818A` | `#FF2489` | 35%     | 0%           |
| Houses, supplies and Guild | `#301C2C` | `#B66A41` | `#FFDA89` | 27%     | 0%           |

- Light comes from the upper left. Cast stepped shadows towards the lower right. Use 17%
  opacity with an 18% core for trees and 19% with a 26% core for buildings.
- Centre a short oval pool one pixel above each body's bottom, 0.16 as tall as it is wide.
  Multiply contact by 0.75 for the pool and 1.2 for its core. Both fade with the sprite.
- Scatter in small groups, leaving at least two thirds of plain ground undecorated on
  average. Seed by map and bake once on entry. Reserve flowers for occasional clusters.
  Keep the aftermath bare and preserve the darkness of the well until the light spell.

## Motion

Sheet rows face down, left, right and up. Draw left and right separately, except for
the two classes: their right is the left row mirrored, so the staff or bow never changes sides.
An attack points the weapon the way the hero faces. A hero's walk, run and attack cells are 64 px,
trimmed back to the 48 px frame, which leaves room for a raised bow. Build them with
`python tools/build-heroes.py`.

| Clip        | Poses per direction                      | Timing                                                            |
| ----------- | ---------------------------------------- | ----------------------------------------------------------------- |
| Walk        | Stand, step A, step B                    | Play 1, 0, 2, 0 at 8 fps                                          |
| Hero walk   | 8                                        | 16 fps                                                            |
| Run         | 8                                        | 13 fps                                                            |
| Hero attack | 6                                        | 16 fps base, release at 125 or 187.5 ms, 380 ms total             |
| Breathing   | Stand and a generated 1 px shoulder lift | 10 fps base with extra holds of 2700 ms at rest and 720 ms raised |

Stagger the resting pose by 147 ms per sheet. Keep the neck and shoulders above the
25 px split and hold the lower body still.

### Combat motion

Carry the planted foot through turns and ramp between walking and running over 105 ms.
The 170 ms dodge has a quick push, a longer brake and one puff of dust
as it starts.

Use the [combat timing functions](../src/systems/combatMotion.ts) for the attack poses.
Basic shots leave on the third pose at 125 ms. Abilities hold the draw until 187.5 ms.
Pay on release. A dodge or hit before release cancels the shot. Show the wake
only once there is room for it behind the shot, with sparks continuing in the direction of
impact.

Powers, hits, dust and coins are strips in `public/assets/effects/`, sized and timed in
[effects.ts](../src/data/effects.ts). Paint a shot flying right. The game works out the other
headings pixel by pixel, so never rotate one on screen. The Arcanist's basic bolt is ice blue.
Purple and pink belong to the curse.

Keep ground collisions at the feet. Extend the target for arrows and spells up the
visible torso using `torsoHeight` in [enemy data](../src/data/enemies.ts). When
repainting a sprite, test a horizontal arrow through the shoulders and one above the head.

Slimes, wolves and threshers attack without a pose, tint or marker first. What makes them
fair is the rest afterwards, which varies so it cannot be counted. Bosses keep their markers.
The Mire Heart's circle closes on landing.
The Ashen Howl's pink arrows show the pack's travel direction. Its gold arrows point
through the safe opening in the blue wave. Keep the boss bar above the arena.

## Interface

Use ink `#101524`, inset `#1C263A`, brass `#997544`, gold `#E8C46A`, paper `#F2EAD3` and
muted text `#B4B3CF`. Use [panel and windowPanel](../src/ui/panel.ts) for 1 px rules.
Save bright gold for names, corners, focus and actions. Start with an 8 px margin and
4 px gaps. Use Alegreya for headings (16 px) and Rubik for dialogue (10 px) and short
labels (8 px). Keep the hero visible between the status and quest panels.

Draw action icons at 20 px. Show a lock until the player learns the action, then reveal
the bound key. For dialogue, centre the top 28 × 27 px crop on a 56 px plate at 2×.

## Willowbrook as a reference

Stand still for ten seconds at each of these spots with `?dev=village`.

- **Guild Hall.** A gust travels between the grass and the crowns. Smoke separates into
  fading puffs above the chimney. Mira occasionally looks up from her ledger.
- **Plaza.** The water follows arcs into the basin and ripples spread where it lands.
  Hessa tosses crumbs to a robin. The gold inlay stays quiet around the water.
- **Home.** The two beds have different blossoms, with short flights between plants.
  Stand north of the cottage to see the smoke against the trees.

For another region, choose a local landmark, a repeating natural motion and a personal
habit for a resident. Vary their timing. Keep routes visible and anchor moving parts to
a fixed base. Check the result in motion with the HUD visible at the normal camera zoom.

[Willowbrook's scene code](../src/scenes/world/willowbrook.ts) shares one 12 Hz scene
clock across its decorative animation. The clock pauses with the scene and resets on exit.
The [strip sizes and wind](../src/data/willowbrook.ts) are independent of character timing.
The [art source](../tools/willowbrook/index.mjs) uses the existing local pixel tools.

Run `npm run assets:willowbrook` after changing the ground of the village or the living glade,
the fountain position or the art source. It reads the Tiled maps and writes only `public/assets/willowbrook/`.
Check the hand-drawn paths in `meadow.mjs` when moving doors or the glade's trail. Commit the rebuilt PNGs
with their source. The map remains authoritative for collision.

## Whispering Woods

The same system in a colder key. Compare it with the village at `?dev=trial`.

- **Ground.** Shade gathers under the crowns, so the clearings read as clearings. The trail is
  one smooth line drawn through the map's stepped path tiles. A narrower path leaves it for
  Elin's camp and the cave, and the road beyond that turning is nearly overgrown.
- **Trees.** Pines close the borders. Old oaks stand in the open wood, and only they hold crows.
- **Waystone.** A guild light beside the pond, gone out. It gutters about once every ten seconds.
- **Crows.** The regional wrongness. Each fidgets on its own time, then every 13 seconds all of
  them turn to look at the player and hold it for four. Walk up to one and it leaves.

[The scene code](../src/scenes/world/woods.ts) and the village both extend
[LivingMap](../src/scenes/world/living.ts), which owns the shared 12 Hz clock and the wind.
Start there for the next region. Run `npm run assets:woods` after changing the map or
[the painters](../tools/woods/index.mjs). It writes only `public/assets/woods/`, and
[its tests](../tools/woods.test.mjs) check the pond and trail against the map's collision.

## Whisperroot Hollow

Dark, close and nearly still. Compare the fight at `?dev=mire-heart`.

- **Rock.** No wall runs straight. Front faces have a lit rim, side walls a thin edge, and the
  floor falls into shadow beside both. The Heart's roots cross its arena and reach down the throat.
- **Wards.** Floor to roof and lit by themselves, with one rune per crystal that lights as it wakes.
- **The fight.** The arena stays dark and empty until the player is inside. Then the ward drops
  behind them, four braziers catch in turn and the Heart rises. Losing puts it all back.
- **Elin.** Behind her own ward in the north wall until the Heart is dead.
- **Movement.** A few hanging roots and two drips. Keep it that sparse.

[The encounter](../src/scenes/world/hollowEncounter.ts) owns the entrance and the wards. Run
`npm run assets:hollow` after changing the map or [the painters](../tools/hollow/index.mjs).

## The great roots

[build-whisperroot.py](../tools/build-whisperroot.py) makes every state from three pictures of
the same root, so keep any new state on the same base. Alive it is gold and turquoise, with the
light breathing and petals falling. Cut, the light drains out over a minute and the bark greys.
The one in the Hollow has been dead long enough to be stone.

## The Redwash

Compare it at `?dev=red-road`. The first area of the Drowned Steps, and the only red place in the
game so far. Firm banks are grey peat with a lit lip, silt is glossy red-brown and slows you, and
water is near black. Reeds mark shallows. Keep the murk at 0.4: the ground should show and the way
through should not. Run `npm run assets:redwash` after changing the map or its painter. The creatures
face four ways and are laid out by [build-redwash-art.py](../tools/build-redwash-art.py).

## Class select

Two painted scenes on one leaning cut. The class being considered gets the light, the colour and
the wider half. Pips compare the two classes' real numbers. The cut is baked by
[build-class-art.py](../tools/build-class-art.py) and drawn again by the scene, so change both.

## Check a change

Run `npm run check`. [The art checks](../tools/visuals.test.mjs) read the shipped PNGs
and maps directly. With `npm run dev`, compare `?dev=village`, `?dev=trial`, `?dev=herbalist`,
`?dev=mire-heart`, `?dev=ambush` and `?dev=wolves-in-ash`. Check both classes, a small
landscape window, and a return visit to the same map. Look for sliding feet, flickering
decoration, scenery covering a doorway and text obscuring a target.
