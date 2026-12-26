# Elowisp · Enchanted Nature

The forest grew from the existing Three.js models. Elowisp, the companion, the route geometry and the pixel camera retain their original proportions. This review compares the repository at [86c1a6d](https://github.com/Arasherr1/Elowisp/commit/86c1a6df2fc74fe1cf1502088bb77d5bc77f3e57) with this branch.

| Scene | Before | After |
| --- | --- | --- |
| Still Marsh, after Stay | ![Original secret](before/marsh.png) | ![Curved pink flower, pollen and reeds](after/marsh.png) |
| River, starting bank | ![Original river](before/river.png) | ![Willows and shallow turquoise water](after/river.png) |
| Western glade | ![Original woodland](before/green.png) | ![Layered woodland and mist](after/green.png) |
| Golden elder | ![Original elder](before/gold.png) | ![Amber branches over the forest gates](after/gold.png) |

## How to read the captures

Each pair uses the same sequence of inputs at 390 × 705 CSS pixels, DPR 2, high detail and normal motion unless labelled otherwise. Playwright screenshots use CSS scale so that one internal pixel occupies one PNG pixel. A controlled animation clock advances 100 ms at a time. The game retains its regular fixed simulation steps. Test fixtures select a starting stone or a forest position. The browser supplies movement, light, jump and companion commands. The map in a fully restored save points toward Dawn Summit. In the owner's screenshots it pointed toward an earlier destination.

| Route | Before | After | Focus |
| --- | --- | --- | --- |
| River | [Before](before/lilies.png) | [After](after/lilies.png) | Willow, opening lilies, ripples and the first light target |
| Wind | [Before](before/stage-2.png) | [After](after/stage-2.png) | Bent boughs, meadow light and the wind cue |
| Moth | [Before](before/stage-3.png) | [After](after/stage-3.png) | Violet and copper ridges at the encounter |
| Glowing Forest | [Before](before/stage-4.png) | [After](after/stage-4.png) | Emerald canopy, hanging moss and luminous mushrooms |
| Crystal Cave | [Before](before/stage-5.png) | [After](after/stage-5.png) | Banded crystals above a blue pool |
| Frozen Forest | [Before](before/stage-6.png) | [After](after/stage-6.png) | Snow, conifers and still ice |
| Tree of Life | [Before](before/stage-7.png) | [After](after/stage-7.png) | Gold crown, hanging leaves and amber channels |
| Still Marsh | [Before](before/stage-8.png) | [After](after/stage-8.png) | Wet wood, reeds and slow water |
| Wind Cliffs | [Before](before/stage-9.png) | [After](after/stage-9.png) | Warm cliff faces and the gust window |
| Echo Cavern | [Before](before/stage-10.png) | [After](after/stage-10.png) | Violet pool and the prism |
| Dawn Summit | [Before](before/stage-11.png) | [After](after/stage-11.png) | Dawn light on the frosted root path |

### Additional paired frames

| Frame | Before | After |
| --- | --- | --- |
| First orbit frame | [Before](before/opening.png) | [After](after/opening.png) |
| Available and locked portals after leaving River | [Before](before/locks.png) | [After](after/locks.png) |
| Restored clearing and completed gates | [Before](before/forest.png) | [After](after/forest.png) |
| Planted garden | [Before](before/garden.png) | [After](after/garden.png) |
| Hidden River secret | [Before](before/hidden.png) | [After](after/hidden.png) |
| First opening after throwing to the side stone | [Before](before/reveal.png) | [After](after/reveal.png) |
| Open blossom beside the companion | [Before](before/pink.png) | [After](after/pink.png) |
| Approaching the flower | [Before](before/blossom.png) | [After](after/blossom.png) |
| Petal release and collection counter | [Before](before/collection.png) | [After](after/collection.png) |
| First lily crossing and riverbank | [Before](before/shore.png) | [After](after/shore.png) |
| Floating leaf before the throw | [Before](before/ferry.png) | [After](after/ferry.png) |
| Mid-crossing on a lit lily | [Before](before/wake.png) | [After](after/wake.png) |
| Still Marsh collection beyond the reeds | [Before](before/perch.png) | [After](after/perch.png) |
| Low detail | [Before](before/low.png) | [After](after/low.png) |
| Reduced motion | [Before](before/still.png) | [After](after/still.png) |
| Reduced effects | [Before](before/simple.png) | [After](after/simple.png) |

## Performance

All measurements below are local Playwright sessions in headless Chromium 156 with ANGLE SwiftShader. The cloud machine exposes five logical cores. Rates count submissions observed through the canvas stats after three warm-up frames. Each window contains 31 native intervals. The browser can queue graphics commands. These numbers do not establish presentation rate or 60 FPS on mobile hardware.

### Local production builds

The test opened fresh touch contexts at 360 × 640, DPR 2, high detail, with a fully restored fixture and no live requests. It timed one pixel readback on the opening scene, tapped Start and sampled the playable forest. The orbit continues during capture. The final draw counts can vary slightly with the camera.

| Run | Build | First pixel (ms) | Mean interval (ms) | Submissions/s | Last draws | Last triangles | Encoded body bytes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Before | 2,201 | 221.4 | 4.52 | 46 | 108,577 | 230,610 |
| 2 | After | 2,094 | 147.7 | 6.77 | 54 | 98,226 | 240,483 |
| 3 | After | 1,198 | 256.3 | 3.90 | 55 | 99,522 | 240,483 |
| 4 | Before | 1,332 | 157.3 | 6.36 | 45 | 107,281 | 230,610 |
| 5 | Before | 1,516 | 159.8 | 6.26 | 46 | 108,577 | 230,610 |
| 6 | After | 2,315 | 197.8 | 5.06 | 55 | 99,522 | 240,483 |

The median first pixel took 1,516 ms before and 2,094 ms after. The median rate decreased from 6.26 to 5.06 submissions/s. These short runs have overlapping ranges. The extra layers and surface shading cost work even with fewer triangles in the clearing. The encoded resource bodies grew by 9,873 bytes. All files in the updated production build total 809,493 bytes uncompressed, up from 783,522. Vite reports a 509.29 kB minified Three.js chunk, above its default 500 kB advisory.

Run `npm run build` in each checkout, serve the builds with `npx vite preview --host 127.0.0.1 --port 5201` for the base and port 5202 for this branch. With both previews running use `node scripts/nature-release.mjs http://127.0.0.1:5201/ http://127.0.0.1:5202/`. This exercises the bundled page without development location overrides.

### Development profiling

[Full baseline](before.md) · [Full update](after.md)


| Development server | Before | After |
| --- | --- | --- |
| Window load event | 3,179.8 ms | 2,924.2 ms |
| First pixel readback | 3,124.1 ms | 2,897.3 ms |
| Mean frame interval | 136.9 ms | 145.4 ms |
| Median / p95 interval | 107.8 / 373.3 ms | 147.8 / 361.6 ms |
| Observed submissions per second | 7.30 | 6.88 |
| Restored home at high detail, calls / triangles | 45 / 107,281 | 54 / 98,226 |
| Median scene construction across 11 stages | 176.7 ms | 168.4 ms |
| Median time through first submission across 11 stages | 367.1 ms | 441.8 ms |
| JS heap after collection, tour 1 / tour 2 | 9.47 / 9.88 MiB | 9.91 / 10.53 MiB |

The development sample is one run per version. Use the six production runs above for the startup comparison. The two high-detail tours of each version kept identical live geometry and texture counts at corresponding stops. The updated stages held four or five textures each, up from one. This short check cannot rule out long-term retention. Automatic detail held at 2 during interruptions, went down to 0 under sustained slow frames and returned to 2 during the simulated recovery.

Reducing folds and simplifying the outer grass reduced one wide forest view from 143,578 triangles during development to 127,091. The separate 844 × 390 walk across the grove reached 73 calls and 127,398 triangles. The limits are 100 calls and 150,000 triangles. Quality affects decoration only.

The first tour test compared different points in the home orbit, adding one visible geometry on the return. The test now matches the orbit and checks triangle counts too. The initial bundled comparison expected a numeric counter even on the older build with a text flower glyph. It now verifies the same number with either icon. Both checks passed after these corrections.

The final local checks passed with 238 Vitest tests across 33 files, TypeScript checks for client and Worker, and a Vite production build.

## Browser checks

The development server ran on loopback. The browser profiles used fixture saves, intercepted requests or the built-in local tour. No live player or database was used.

| Browser or script | Evidence |
| --- | --- |
| Chromium 156, touch | 320 × 480, 360 × 640, 390 × 705 and 844 × 390 at DPR 2. 390 × 844, 412 × 915 and 430 × 932 at DPR 3. |
| Chromium desktop | 1366 × 768 with mouse at DPR 1. The diagnostic also checked 900 × 1200 and tablet 768 × 1024. |
| WebKit 27.2, iPhone 13 descriptor | [Portrait](layouts/webkit-portrait.png) and [landscape](layouts/webkit-landscape.png) at DPR 3 on Linux. Map entry, Stay, jump, pause and resume passed. |
| `nature-layout.mjs` | Canvas size, HUD and button bounds, separation, input, map, pause and budgets. [Mirrored 88 px controls at 320 × 480](layouts/compact.png) · [Landscape](layouts/landscape.png) · [Desktop](layouts/desktop.png) |
| `menu-test.mjs`, `play.mjs`, `touch-test.mjs` | Start, pause, recovery, restart, drag and jump, cancelling touches, direct taps and hold to aim. |
| `settings-test.mjs`, `landscape-test.mjs` | Persistent preferences, multi-touch, audio lifecycle, [display options](layouts/display.png), rotation, visibility changes, all eleven routes in landscape. |
| `gates-test.mjs`, `atlas-test.mjs` | Entry return, banked flower, saved stone, ram warning and wall crossing, completion, replay, recovery of legacy progress and restoring finished gates after reload. |
| `nature.mjs` | Tap to expose River's flower, walk up to collect, jump across opened lilies, throw to the moving leaf and reach the far bank. Stay at the hidden marsh perch and cross the reeds for a separate secret pickup. |
| `living-forest.mjs` | Seven original routes, root activation, opening and timed warning, garden greeting, repeat visit and low detail. |
| `chapter-test.mjs` | Three checkpoints per route for 8–11. Includes mirrored companion controls, [split beam](layouts/split.png), [sunrise](layouts/sunrise.png), [flowering tree](layouts/dawn.png) and returning home. |

The browser checks cover the interactions above. Vitest covers the complete simulation routes. Screen captures of intermediate stones are not continuous playthroughs. The iPhone descriptor emulates browser characteristics on Linux. Physical-device frame rate, touch latency and battery use remain unmeasured.

## Reproduce locally

Install packages with `npm ci` and start Vite with `npm run dev -- --host 127.0.0.1`. For an independent comparison run Vite from a second checkout at 86c1a6d on port 5174. Use the scripts from the updated branch for both revisions. Run the two profiles sequentially, with no other render jobs.

```sh
node scripts/nature.mjs http://127.0.0.1:5174/ /tmp/elowisp-before
node scripts/nature.mjs http://127.0.0.1:5173/ /tmp/elowisp-after
node scripts/nature-layout.mjs http://127.0.0.1:5173/ /tmp/elowisp-layout
WEBKIT=1 node scripts/nature-layout.mjs http://127.0.0.1:5173/ /tmp/elowisp-webkit
node scripts/performance.mjs http://127.0.0.1:5174/ /tmp/elowisp-before.md
node scripts/performance.mjs http://127.0.0.1:5173/ /tmp/elowisp-after.md
```

The gallery takes optional group names after the destination. Use `flower`, `river`, `crossing`, `marsh`, `home`, `stages` or `options` to repeat just part of the review. Browser paths can be set with `CHROMIUM_PATH` and `WEBKIT_PATH`. The [development commands](../../README.md#development) list the other regression scripts.

## Origin and review notes

All new visuals are original procedural geometry, shader code, seeded textures and inline interface art. The comparison PNGs document the local game and stay outside the production bundle. No new package, external asset service or network fetch is needed to render these scenes.

During review the first water pass had long highlights and the golden canopy filled too much of the frame. The next pass broke highlights around obstacles and narrowed the amber boughs. At River stone index 4 the scout hid the right side of the unfolding flower. The new pose clears the blossom as it opens, leaving companion-command routes untouched. The largest mirrored controls now sit lower on short phones.
