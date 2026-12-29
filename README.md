# Elowisp

[Play Elowisp](https://elowisp.arasher1200.workers.dev/) · [Cinematic world and comparisons](docs/cinematic-world-overhaul/README.md) · [The Depths and HD gallery](docs/hd-world-expansion/README.md) · [Beyond the Dawn](docs/beyond-the-dawn/README.md) · [Screenshot gallery](docs/gallery.md) · [Portal art and comparisons](docs/portal-redesign/README.md) · [Obstacle art and motion](docs/art/README.md) · [Design](DESIGN.md) · [Living Forest review and captures](docs/living-forest/README.md) · [Enchanted Nature gallery](docs/enchanted-nature/README.md) · [Living Horizons comparisons](docs/living-horizons/README.md) · [Environment art review](docs/master-environment-art/README.md) · [Browser measurements](docs/master-environment-art/validation.md)

Carry a little light through the gates and bring a sleeping forest back to life. Elowisp is an English-language 3D puzzle adventure in portrait and landscape with touch and keyboard controls.

## The Depths

Open **Gate map** to see all nineteen destinations. After Dawn Summit, walk west to **Beyond the Dawn** or east to **The Depths**. Tap a journey name to jump to its section of the map. Each outer arch leads to one stage. A shared rank opens a pair of gates. The two journeys keep separate checkpoints and completion marks. An older save can show Open if a past clear cannot be confirmed.

| Access rank | Destination | First move |
| --- | --- | --- |
| 12 | Luminous Caverns | Send Stay to the spring and follow the blue crest. |
| 13 | Crimson Silk | Hold the wing until the loose thread draws taut. |
| 14 | Astral Ocean | Step onto the first bell. Jump from the later ones. |
| 15 | Ember Depths | Cross when the stone has a solid white edge. Watch the countdown. |

Past the first landing, use the hand or **E** on a marked seal while the companion holds the star. Bring the star back with Come or **C** after crossing. Look for another wing behind the first checkpoint. The two discoveries at each outer rank share one plantable flower. During an ending use Pause or P to hold the scene and Skip or Escape to return.

Display settings now offer Auto, Low, Medium, High and Ultra. See [device profiles](docs/cinematic-world-overhaul/quality-presets.md) and [matched captures](docs/cinematic-world-overhaul/gallery.md).

## Playing

Tap to skip the opening or wait for **Start**. Drag on the left to walk. You control the little spirit on the ground. The round companion floats alongside you. Walk through a lit gate or tap the compass above the forest to open the map. The arrow points toward the suggested gate in the current region. A flower beside a gate records its hidden discovery.

- Tap the hand near your light to pick it up. Tap the star to put it down.
- Tap a reachable gold stone, socket, mushroom or ferry to throw. A ripple marks a reachable target. Aiming assistance can be disabled without losing direct taps.
- Hold the star to aim. Drag to choose a direction. A white landing ring with a star indicates a valid throw, a cross marks a miss. Release to throw. Watch the wind arrows before releasing.
- Hold the star when your light is on the ground out of reach to call it back. A thief or moth may briefly carry it. Cross the path it powers before recalling it.
- Jump with the arrow. Stand by a crystal and tap it or the action button to turn it. The optional hint button appears after repeated mistakes or a long pause at the same stone.
- On a keyboard, use the arrow keys or WASD, Space to jump, E for the light and Escape to pause.
- **Settings** adjusts volume, handedness, sensitivity, button size, edge inset and opacity, graphics quality, aim assist, hints, motion and effects. Preferences stay on this device.
- Walk back into the lit arch at the start of any route to return to its forest gate. This keeps your checkpoint and saves a new flower. Finish at the far end to unlock the next route.
- In Moth, throw the light at the broken seam. The ram lowers its head and shows the charge with arrows. Step aside or jump. A bump pushes you back for a moment while the ram finishes its run.
- Use **Pause** to restart at a safe stone, return home or see your private recovery code. Anyone with this code can load the save.

| Gate | What changes |
| --- | --- |
| [River](docs/enchanted-nature/after/river.png) | Open lilies and cross on a floating leaf. |
| [Wind](docs/enchanted-nature/after/stage-2.png) | Read the gusts, wait for calm and catch the light thief. |
| [Moth](docs/enchanted-nature/after/stage-3.png) | Guide a stone ram, raise a leaf ramp and befriend a moth. |
| [Glowing Forest](docs/enchanted-nature/after/stage-4.png) | Spring up through the canopy and cross temporary roots. |
| [Crystal Cave](docs/enchanted-nature/after/stage-5.png) | Turn mirrors to route beams to receivers. |
| [Frozen Forest](docs/enchanted-nature/after/stage-6.png) | Melt ice and manage momentum before the river freezes again. |
| [Tree of Life](docs/enchanted-nature/after/stage-7.png) | Wake three roots and return the light to the heart. Leave the star on the last ring until the roots part. |
| [Still Marsh](docs/enchanted-nature/after/marsh.png) | Send the light to a stump, call it across the lilies and guide a leaf boat. |
| [Wind Cliffs](docs/enchanted-nature/after/stage-9.png) | Shelter the light, lure a thief past the branch and ride a gust from a mushroom. |
| [Echo Cavern](docs/enchanted-nature/after/stage-10.png) | Split a beam, read a reflection and line up a charge to move a heavy mirror. |
| [Dawn Summit](docs/enchanted-nature/after/stage-11.png) | Free the leaf, refreeze the river and stand together at the two roots. |
| [Rain Gardens](docs/beyond-the-dawn/rainflower.png) | Turn collecting leaves to fill three terraces and open the Rainflower. |
| [Amber Conservatory](docs/beyond-the-dawn/seed-tree.png) | Train sprouts into vines or canopies. Open a path for sunlight. |
| [Moonshadow Observatory](docs/beyond-the-dawn/moths.png) | Set the brass dials and cast walkable shadows from wing perches. |
| [Sea of Memories](docs/beyond-the-dawn/first-dawn.png) | Walk a pattern of pearls, then cross the sea with your echo and companion. |

Each stage has an optional hidden flower. Stand beside a garden mark and use the action button to plant a flower or lift it. Two mushrooms launch you to hidden ledges, two leaf sites grow bridges and three lanterns light the outer glades. The glow of a previously awakened site persists after you move a flower. After the seventh gate, walk back to an awakened site. Wildflowers open around the mark and the pair greet them. You can leave and return, even after moving the original flower.

## Development

The optional [private CPU studio](studio/README.md) runs reproducible graphics jobs and synthetic checks. Regular game builds use the committed client assets.

Use Node.js 22.12+ and npm. Run `npm ci`, `npm run build`, then `npx wrangler dev --local --port 8787` with an initialized local D1 database. In another terminal run `npm run dev -- --host 127.0.0.1`. The Vite server proxies API traffic to the local Worker.

| Check | Command |
| --- | --- |
| Both TypeScript targets, simulation, saves and routes | `npm run typecheck && npm test && npm run build` |
| Disposable, in-memory API and mixed-client tests | `node scripts/local-api.mjs` |
| Four Depths routes, arches, hidden blooms and reload | `node scripts/depths-test.mjs` |
| Explore both wings and replay the two creature endings | `node scripts/portal-smoke.mjs && node scripts/ocean-lifecycle.mjs && node scripts/ember-lifecycle.mjs` |
| All display profiles and both orientations | `node scripts/hd-matrix.mjs` |
| Menu, movement and touch | `node scripts/menu-test.mjs && node scripts/play.mjs && node scripts/touch-test.mjs` |
| Settings, nineteen gates, old saves and final completion | `node scripts/settings-test.mjs && node scripts/atlas-test.mjs` |
| Walk back with a flower, survive a ram charge and finish without restarting | `node scripts/gates-test.mjs` |
| Responsive layouts, hints, quality, resources | `node scripts/performance.mjs` |
| Landscape, simultaneous input, rotation and lifecycle | `node scripts/landscape-test.mjs` |
| Capture the original seven routes and the root sequence | `node scripts/living-forest.mjs` |
| Check companion controls, checkpoints, mirrors and the dawn sequence | `for n in 8 9 10 11 12 13 14 15; do node scripts/chapter-test.mjs "$n" || break; done` |
| Matched scenes, mobile layouts and bundled performance | [Run the local comparison scripts](docs/enchanted-nature/README.md#reproduce-locally) |
| Play gates 12–15, find all four flowers, then reload a simulated save | `node scripts/beyond-test.mjs` |
| Compare the original eleven landscapes at three stones, both orientations and three detail levels | [Reproduce the browser captures](docs/living-horizons/README.md#reproduction) |
| Capture the gallery | `node scripts/gallery.mjs` |
| Check built files against the local Worker | `node scripts/verify-release.mjs http://127.0.0.1:8787/` |

The API check exhausts the local recovery allowance for 15 minutes. Browser scripts expect Chromium or `CHROMIUM_PATH`. Movement and visual checks use local fixtures or intercepted requests. Run them against local Vite. The atlas test uses mock save traffic and completes the final heart with real movement and light inputs.

Use `?frame=0` for the original reference orbit, `?frame=4.2` for the opening shot and a fresh browser profile for either. Development-only locations include `?level=5&stone=2`, `?forest`, `?forest&wing=-11` and `?level=7&stone=3&finish=8`. The last view previews a point in the ending. The input-driven route tests and atlas script check actual completion.

## Deployment and saves

Worker `elowisp` serves the Vite output and handles `/api/*` with the existing D1 binding `DB`. Cloudflare Workers Builds publishes changes merged to main. Merges are reserved for the owner. Follow [repository rules](AGENTS.md) for deployment and database safety. This release has no schema change. Keep credentials out of source control.

The [catalog](src/levels/catalog.ts) defines fifteen durable ranks. The [destinations](src/levels/destinations.ts) define the nineteen playable routes, map order and forest positions. Existing players with three cleared gates have `unlockedLevel=4`. Seven completed gates use 8. Save payloads stay at v1. The browser imports the earlier cache, preserves queued changes and keeps device preferences separate. See [release and rollback notes](docs/release.md) before rolling back the server.

## Companion controls

After the Tree of Life, **Stay** (C) sends the companion with your star to the marked perch. Tap a different eligible perch directly to choose it from the bank. Use the hand (E) to exchange the light while the companion stays there. **Come** (C) brings the companion back. A fall or restart restores both to the last stone.

Open a development route with `?level=8&stone=0`, changing the stone to 1 or 2 to visit its later crossings. With local Vite running, `node scripts/chapter-test.mjs 8` checks the portrait controls and gate map. Set `CAPTURES` to a directory to save the screenshots.

The forest has eleven central gates and two wings of four. After Dawn Summit, rank 12 opens Rain Gardens and Luminous Caverns. The four routes in **Beyond the Dawn** share one transferable star. The existing four outer keepsakes follow the shared progression rank. All fifteen flowers share the seven planting sites. Lift a flower to free a site.

Tap the hand or press **E** near a leaf, pot or dial. At a memory shell, start recording and walk through the outlined pearls. Use the hand at the last pearl to play the loop. At the shell, use the same button to cancel or erase and again to record another route. You can skip the final sunrise with a tap or Space.

See the [chapter guide and verification record](docs/beyond-the-dawn/README.md) for checkpoint locations, controls and compatibility notes.
