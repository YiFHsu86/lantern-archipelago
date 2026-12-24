# Lantern Archipelago

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/YiFHsu86/lantern-archipelago/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/YiFHsu86/lantern-archipelago/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
**Lantern Archipelago** is a dusk open-world exploration game built from scratch in pure HTML5 Canvas and vanilla JavaScript. It runs 100% offline with zero network requests and zero external assets—every island, landmark, lantern glow, ocean wave, and WebAudio sound effect is procedurally drawn or synthesized in code.

## Overview

Sail a small wooden dusk sailboat across five distinct islands, meet wandering islanders, and complete a three-part quest chain to restore the Great Lighthouse before night settles over the sea:

1. **Harbor Market Isle** — Bustling dusk market plaza with lantern-lit stalls, timber pier, and Merchant Lin.
2. **Moonpetal Shrine Isle** — Vermilion torii gate, tiered shrine pavilion, sakura trees, and koi pond.
3. **Reef of Wrecks** — Sandy shoal holding a half-beached wooden shipwreck and sunken treasure.
4. **Ember Peak Isle** — Basalt volcanic island with a glowing molten caldera and cooling ember crystals.
5. **Beacon Rock Isle** — Rocky cliffs crowned by the Great Lighthouse and keeper's cottage.

## How to Play

Open `game/index.html` directly in any modern desktop browser (no local server or internet connection required), click **Set Sail** (or press `Enter`/`Space`), and follow the golden guidance arrow and minimap:

1. **Quest 1 — Dusk Delivery**: Collect the **Spiced Lantern Oil** from Merchant Lin at Harbor Market, board your boat at the east pier with `E`, sail northwest to **Moonpetal Shrine**, disembark with `E`, and deliver the oil to Keeper Hana.
2. **Quest 2 — Sunken Treasure Hunt**: Sail southwest to **Reef of Wrecks** to recover the **Brass Fresnel Lens** from the shipwreck, then sail east to **Ember Peak** to harvest a glowing **Ember Core** crystal near the volcano rim.
3. **Quest 3 — Light the Great Lighthouse**: Sail north to **Beacon Rock**, disembark at the dock, and press `E` at the **Great Lighthouse** to ignite the rotating dusk beacon and complete the voyage.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` / Arrow Keys | Walk on islands / Sail boat on water |
| `E` | Board boat, disembark ashore, or interact with quest objectives |
| `Space` | Emit a lantern chime and light pulse |
| `N` | Shift time of day (Golden Dusk / Starlit Night / Rose Dawn / Amber Twilight) |
| `M` | Toggle procedural WebAudio sound effects and ocean ambience |
| `Mouse` | Aim lantern direction |

## Project Structure

- `game/index.html` — Entry point, canvas, start screen, and win overlay
- `game/src/world.js` — Five procedural islands, docks, landmarks, collision queries, day/night cycle, and wandering NPCs
- `game/src/player.js` — Walking and sailing physics, land/water collision, and boat boarding/disembarking
- `game/src/quests.js` — Three-quest progression chain, objectives, and toast notifications
- `game/src/minimap.js` — Nautical minimap with islands, player heading, boat marker, and quest target beacon
- `game/src/render.js` — Procedural 2D Canvas renderer, lighting, volumetric lighthouse beam, guidance arrow, and HUD
- `game/src/audio.js` — Synthesized WebAudio SFX and ocean breeze ambience
- `game/src/main.js` — Game loop, camera tracking, input bindings, and UI state management
- `screenshots/` — Rendered 1280x720 gameplay screenshots
- `LICENSE` — MIT License