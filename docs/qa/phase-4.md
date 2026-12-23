# Phase 4 gameplay test report

**Release recommendation — hold for the Ashen Glade save bug.** Tested main at
`60bb5bc`, including the controls changes from PR #51. This report and its tests
leave the shipping game unchanged.

## High priority — Continue can break the final contract

**Player workaround.** Defeat both wolves and wait for the Ashen Howl to rise
before quitting. If you already resumed at 1/2 and see a boss and a live wolf,
take down the remaining wolf first. The prevention check below does not repair
a save that already records a dead boss and an unfinished wolf objective.

1. In a disposable profile, reach the two wolves after the Glade changes.
   For a shortcut use `?dev=wolves-in-ash&class=arcanist`. Development saves
   are separate. To reproduce Continue with that shortcut, copy the resulting
   1/2 development save into the normal slot **in an empty test profile only**.
2. Kill one wolf. Verify 1/2, reload the plain game URL and choose Continue.
3. Wait without attacking. The Ashen Howl rises with one regular wolf still alive.
4. Defeat the boss first. The remaining wolf vanishes. The saved objective stays
   at 1/2. The player cannot report the victory to Rowan.

| After Continue                                                       | After defeating the boss                                        |
| -------------------------------------------------------------------- | --------------------------------------------------------------- |
| ![The boss and the remaining wolf together at 1/2](glade-resume.png) | ![Victory message with the quest still at 1/2](glade-stuck.png) |

**Cause.** In [GladeIncident.start](../../src/scenes/world/gladeIncident.ts),
the restore path lays a body for any nonempty `fallenWolves` array. The live
encounter only lays the last body. The restored body triggers `raise` immediately.
[WorldScene.defeatBoss](../../src/scenes/WorldScene.ts) then clears the surviving
summon before the wolf objective completes.

**Verified prevention.** In a temporary build, requiring the boss objective
(step 2) before restoring the body kept the boss dormant on Continue at 1/2.
The last wolf then triggered the rise, and victory advanced to step 3. Preserve
the existing legacy fallback for older saves missing both coordinates.
A separate recovery path is needed for already blocked saves. Retest zero,
one and two kills, the rising cutscene, and the save after victory.

[The regression test](../../tools/glade-resume.test.mjs) explicitly uses
`it.fails` for this one known defect. It was first run as a normal assertion and
observed one premature rise where zero were expected. Remove `.fails` when fixing it.

## Coverage

| Area       | Result and evidence                                                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Buildings  | Entered and returned from Home, Guild Hall, Tobin’s Supplies, Weaver’s Cottage and Garden Cottage. Used the wardrobe, opened the shop and spoke with Rowan, Tobin, Fern and the weaver.                                                                                                                                                                                                         |
| Old Well   | Movement blocked without Light Orb. Returned by ladder. With the spell learned, the well admitted movement and the orb could be cast.                                                                                                                                                                                                                                                           |
| Characters | Started Hunter and Arcanist through New Game, skipped the prologue, selected each class and verified the undressed bedroom start. Tested sprinting diagonally, both ability keys, held left-click, quick taps, inventory and pause.                                                                                                                                                             |
| Quests     | Both classes completed Slime Bounty, The Missing Herbalist, Into the Hollow and The Ashen Glade in sequence without a reload. Checked initial gate refusals, Rowan’s unlock, Mira, the camp, Elin, the shrine, three crystals, Bram’s interruption, the ambush and final hand-in. Both received the class rewards and Ashen Mantle. The opened Woods chest stayed removed on return.            |
| Equipment  | 30,375 legal slot combinations per class, including empty slots. Tested actual equip calls, all six stats, inventory contents, JSON round trips and rejection of incompatible items. In Chromium, checked the selected paper-doll frames and layer visibility across the same 60,750 states, with sampled screenshot review and a ring swap for both classes. No missing required frames found. |
| Saves      | Version 2 migrated to 3 via Continue for both classes, retaining class, gold and Copper Ring. Tested all compatible legacy accessories in the suite. Version 1 offered no Continue, as expected under the current version policy. Current saves passed the normal route and equipment checks, with the Glade exception above.                                                                   |
| Bosses     | Both classes saw charge, slam and spores from the Mire Heart and hunt, claw and howl from the Ashen Howl. Checked phase changes, damage, death, restored HP, gold satchels, reset, re-entry and victories with class projectiles. Both victories advanced the objective on uninterrupted runs.                                                                                                  |

### Collision checks

The probe uses the live player's 14 × 12 foot box. It steps two pixels from one
pixel short of each exposed solid tile face and checks separation. It also tests
all four sides of enabled NPCs, chests and dungeon solids in the sampled states.
All **2,259** checks passed. The suite separately validates the full spawn
footprints, exit links, and map reachability.

| Layout             | Tile faces | Object faces |
| ------------------ | ---------: | -----------: |
| Willowbrook        |        432 |           20 |
| Home               |         98 |            0 |
| Guild Hall         |        104 |            4 |
| Supplies           |        104 |            8 |
| Garden Cottage     |         96 |            4 |
| Weaver’s Cottage   |         96 |            4 |
| Old Well           |         42 |            0 |
| Whispering Woods   |        572 |            8 |
| Whisperroot Hollow |        283 |           28 |
| Glade before       |        178 |            0 |
| Glade aftermath    |        178 |            0 |
| Total              |      2,183 |           76 |

Run `npm run check` for the automated tests. To repeat the physics sweep, run
`npm run dev`, enter a map on a disposable checkpoint, and run this in the browser
console with World active. Counts depend on NPCs present, unopened chests and wards.

```js
const { checkCollisions } = await import('/tools/qa/collisions.mjs');
console.log(checkCollisions(window.game));
```

The sweep checks physics responses to declared solids. It does not rule out missing
colliders in artwork, diagonal corner cases, moving enemies or high-speed tunnelling.

## Performance and visual review

Chromium 156, Linux, 960 × 540 viewport, 480 × 270 design, software WebGL
(SwiftShader). Each sample used one Phaser step per animation callback, five
warm-up frames and 40 measured intervals. Update-only timings came from batches
of 40 headless steps. Timings are in milliseconds.

| Scene              | Median frame | 95th percentile | Typical update only |
| ------------------ | -----------: | --------------: | ------------------: |
| Home               |         21.2 |            50.7 |                0.02 |
| Willowbrook        |         77.2 |            85.9 |                0.09 |
| Whispering Woods   |         69.6 |            81.1 |                0.14 |
| Whisperroot Hollow |         78.7 |            88.6 |                0.43 |
| Glade before       |         74.2 |            85.8 |                0.02 |

- **Performance risk.** All four outdoor or dungeon scenes exceeded a 33.3 ms
  frame budget on this renderer. Profile the Hollow's lighting and Willowbrook's
  environment drawing on accelerated hardware first. Removing rendering reduced
  update costs substantially. These samples cannot predict a player's laptop FPS.
- **Stability.** Willowbrook had 419 scene children and three dynamic bodies after
  visits 1, 5 and 10. The sampled blur, player-status and update listener counts
  stayed constant. This is a short check, not a heap leak analysis.
- **Visibility.** The early boss and live wolf were the clearest visual mismatch.
  Standing directly below Fern can obscure much of her sprite during conversation.
  Her portrait and text stayed readable. No obvious clipping appeared in the
  sampled equipment panels, dialogue boxes or boss bars.
- **Small screens.** The title fitted at 1280 × 720 and 844 × 390. At 390 × 844
  the game occupied just 390 × 219 CSS pixels with large margins. Text is tiny
  in portrait. Prefer landscape and check on real devices.

## Test boundaries

Used Playwright with Chromium, Canvas and WebGL in disposable browser contexts.
The Browser plugin was unavailable. The scripts advanced the game clock and
positioned characters near targets. They used actual key input for interactions,
scripted damage for quest events, and controlled boss move selection for screenshots.
A separate run let each boss kill each class, then used invulnerability and
assisted aiming with regular player attacks to verify victories. This tests state
transitions and damage delivery. Difficulty, human reaction windows, every
rendered pixel, other browsers and physical device performance remain unverified.
