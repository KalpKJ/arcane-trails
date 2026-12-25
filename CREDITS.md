# Credits and licences

## Code libraries

| Library                                       | Licence    | Use              |
| --------------------------------------------- | ---------- | ---------------- |
| [Phaser](https://phaser.io/)                  | MIT        | Game framework   |
| [Vite](https://vite.dev/)                     | MIT        | Dev server/build |
| [TypeScript](https://www.typescriptlang.org/) | Apache-2.0 | Language         |

## Fonts

| Font     | Author                       | Source               | Licence                                         |
| -------- | ---------------------------- | -------------------- | ----------------------------------------------- |
| Alegreya | The Alegreya Project Authors | @fontsource/alegreya | [OFL 1.1](public/assets/fonts/alegreya-OFL.txt) |
| Rubik    | The Rubik Project Authors    | @fontsource/rubik    | [OFL 1.1](public/assets/fonts/rubik-OFL.txt)    |

Dev-only tools (ESLint, Prettier, Vitest, pngjs) are MIT-licensed and are not shipped in the game.

## Art

Character sprites (both player classes and the villagers) are generated with **PixelLab**
(an AI pixel-art tool), and so are the enemies, bosses, props and spell effects. The map grounds
and the remaining tiles are painted by the `tools/` scripts in this repository.

| Asset             | Author        | Source                                 | Licence               | Notes                                                         |
| ----------------- | ------------- | -------------------------------------- | --------------------- | ------------------------------------------------------------- |
| Generated sprites | PixelLab (AI) | [pixellab.ai](https://www.pixellab.ai) | see note              | hero exports and prompts kept in `characters/*/metadata.json` |
| Everything else   | This project  | `tools/` scripts                       | project licence (TBD) | map grounds, remaining tiles and props, favicon               |

The inventory portraits, equipment layers, clothing icons and woodland backdrop are original
project art. Run `npm run assets:inventory` to rebuild them from
[`tools/generate-inventory.mjs`](tools/generate-inventory.mjs).

> **Before release:** confirm your PixelLab plan's terms allow publishing the generated sprites
> (this is on the checklist in `docs/RELEASE.md`).

## Audio

The game uses original sound effects from `tools/generate-sfx.mjs` and original
music from `src/data/music.ts`, played by the game's own sequencer.

The two Redwash voice lines (`grey-call.wav` and `grey-warning.wav`) were generated with
OpenAI Sound and edited with FFmpeg. They play from local files.

The prologue has its own score and a synchronised effects track. Both are synthesised from
scratch by [`tools/score-prologue.mjs`](tools/score-prologue.mjs).

## Title screen

The forest illustration was generated for Arcane Trails with ChatGPT image generation.
The original theme, _At the Wood's Edge_, plays through the game's Web Audio synthesiser.

## Prologue paintings

`public/assets/cutscene/bedroom.png` was generated with ChatGPT image generation and converted
to 480 × 270 pixels. The other paintings and figures there were generated with PixelLab.
No third-party stock art or separately licensed assets were used.
