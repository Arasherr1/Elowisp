# Obstacle verification

The catalog counts **functional sites**. The plates sample **poses**. Both must be read alongside gameplay tests. A single pose cannot demonstrate a working puzzle. Tests of individual mechanisms, save replays and browser inputs complement the controlled view of each family. The catalog does not imply someone manually traversed 340 sites on a phone.

## Coverage ledger

Each line identifies an earlier visual limitation, the shipped cue and where to check it. Pose names match [the capture harness](../../scripts/obstacle-views.mjs). Test names refer to files in [tests](../../tests) or [scripts](../../scripts). All 45 roles are represented. The new builders use the existing pixel target, the shared draw and triangle ceilings, and the allocation rules in [the art guide](README.md). No separate textures are required.

| Catalog IDs | Earlier cue → current cue | Evidence |
| --- | --- | --- |
| bank, target, hop | Smooth island walls and similar disks → irregular rock lips below the actual floor, a raised gold target and a bare stepping stone | [entry, stones](01.webp), [wind](02.webp), river, wind-route, touch-test |
| safe | Incomplete circle → four closing joints and a pair of shoots at saved landings. Restore and replay both update the same geometry | [stones](01.webp), [dial](02.webp), obstacle-art, gates-test |
| arch | Uniform stone border → bound jambs, warm key and cut metal within the existing locked, available and finished treatments | [garden](00.webp), [entry](01.webp), gates-test, atlas-test |
| bloom, light | Loose flower base and a star sometimes hidden in fur → revealed calyx, folding cover and lifted stolen star. The aim preview and actual landing stay intact | [flower, scatter](01.webp), [thief](02.webp), botanical, aim, light, obstacle-art, gates-test |
| lily, ferry | Plain pad rims and large leaf planes → rim seams, folding petals, branched ribs and tied bows | [lilies, fold, ferry](01.webp), [boat](08.webp), puzzle-visuals, river, marsh |
| eclipse, crawler | Oval shade and low silhouette → single scalloped warning, antennae, segmented shell and three stun marks | [cloud, eclipse, stun](01.webp), river, obstacle-art |
| gust, thief | Small vane and plain dark animal → dial, streamed seed trails, slit flags, outlined eyes, scarf, running legs and tail | [dial, thief](02.webp), [bridge, bait](09.webp), wind, thief, cliffs |
| ram, fracture | Flat grey blocks and small horns → alternating courses, amber vein, shoulder plates, dust and directed lane. A broken wall leaves low rubble | [wall, charge, debris](03.webp), [touch](touch.webp), [motion](charge.webp), ram-hit, summit-route, gates-test |
| balance, moth | Plain lever and radial warning → copper rib and marked tip angle, veined wings, inward teeth and rise cue | [ramp, dive, rest](03.webp), boss, summit-route |
| socket, cap | Flat circles and simple caps → metal inlay, charging rim, spotted gills and launch compression | [spring, vine](04.webp), [cap](09.webp), roots-route, cliffs |
| weave, guide | Repeating planks → separate growth supports, full deck, diminishing seam pairs and unfolded butterfly | [growing, vine, warning, spirit](04.webp), [crossing](05.webp), obstacle-art, obstacle-coverage, puzzle-visuals |
| mirror, receiver | Similar solid gems → directional pointer over a cut lens, opening radial receiver and a heavy fixed variant with braces | [mirror, prism](05.webp), [knot](07.webp), [heavy](10.webp), puzzle-visuals, roots-route |
| secret-ray, beam | Independent strips and ambiguous branches → directional instanced segments, stopping at the actual vault or reflected star | [vault](05.webp), [reflection](10.webp), echo, obstacle-art |
| ice-wall, slip | Plain panels and stripes → jagged columns, diminishing sill, frost pockets and clipped skate marks | [frost, melt, passage, freeze, falls, slide](06.webp), roots-route, obstacle-art |
| root-wall, knots, heart | Simple node marks → numbered knots, illuminated approach to the existing forked branches and a caged heart with three earned lights | [knot, roots, unbound, heart](07.webp), roots-route, atlas-test |
| perch, reeds | Similar markers in dense grass → a hovering wing, occupied socket, folded reed fringe and usable side lily | [marsh, relay, reeds](08.webp), companion, marsh, chapter-test 8 |
| suspension, pursuit, shelter | Uniform crossing and posts → tension and slack, planks, lashings, recall stripe and cut lee stones | [cliffs, bridge, bait, cap](09.webp), cliffs, chapter-test 9 |
| splitter, shutter, echo-deck | Diamond, slab and striped plane → opposed prism cuts, mineral bars, persistent shoes and a separate retreat deck | [door, open, split, echo](10.webp), echo, obstacle-art, chapter-test 10 |
| carriage | Loose boulder → track, wheel hubs, restrained prism, hoof mark and final seated lens | [heavy, track, aligned](10.webp), echo, ram-hit |
| thaw, ice-route | Plain frozen transport and fixed surface lines → skiff sheath, rim, barrier, moving ice front and disappearing warning ticks | [skiff, focus, shelf, ice, late](11.webp), dawn, obstacle-art, chapter-test 11 |
| twins, sapling | Simple circles and steps → paired seed glyphs, crossing root channels, bound risers and flowering cradle | [twins, ascent, bloom](11.webp), dawn, chapter-test 11 |
| beds, glade | Small ring and isolated lamp → patterned bed, seed lantern and reinforced leaf and island edges | [garden, lantern, leaves](00.webp), home, living-save, living-forest |

## Revisions prompted by the pictures

* The thief hid the stolen light inside its body. The renderer places the core 1.12 units above the gameplay position during theft and removes that offset on recovery. The position used by the chase does not change.
* Straight panel seams on the ferry and lever read as stripes. Swept forks and a raised bending spine now give the hull direction. Cap spots follow the rounded shoulder.
* The forest debug profile already owned the River flower, hiding it from the original fixture. The paired reveal fixtures now clear only the in-memory fixture flag. They never contact a save server.
* The Echo receiver cannot use deck visibility as its signal. Pulling the source back can leave a safe retreat. The receiver reads a ray endpoint or a latch, the deck reads the traversal state.
* The shadow warning uses a single transparent scalloped silhouette. Stun stars, aiming cues and the attack lane survive the reduced settings.

## Scope of verification

* The suite includes 19 new tests in [obstacle-art](../../tests/obstacle-art.test.ts) and [obstacle-coverage](../../tests/obstacle-coverage.test.ts). These exercise the three quality levels, finite model buffers and stable generation, every declared relay footprint, slippery extents, the water reflection endpoint, instance disposal, return latch and recall, real ice front, stun marks, pooled effect reset, stolen-light recovery, saved seals and catalog counts.
* A ten-minute synthetic soak drives the first timed crossing at 60 simulation ticks/s. It places and recalls light, switches the reduction flag, checks the floor against the visible deck at every tick and restarts. There were 100 transitions to solid and 100 back out of solid across 36,000 updates. It also checks that the view retains the same child objects. It does not simulate a ten-minute GPU session.
* Full route and secret tests use game inputs in Vitest. Playwright additionally covers real touch and keyboard inputs, controlled visual poses, checkpoint loads and selected transitions. The WebKit run uses the Linux port with an iPhone descriptor. The screenshots do not establish physical-device frame rates, thermal behaviour or GPU memory usage.
* The asset pipeline creates no new runtime dependencies. The test harness uses local Vite and intercepts or isolates save requests. No Worker, remote D1, schema, deployment or recovery-service operation is necessary. No lint or format command is defined in the project. Whitespace and script parsing are checked separately.

### Issues found while testing

The first version of the new tests had two TypeScript errors in a disposal listener and a missing actor argument. Both were corrected. An initial soak assertion counted samples rather than transitions. It saw exactly one closed sample per cycle at that sampling interval. The new assertion compares the floor every tick and counts both transitions. A hot reload interrupted a Low capture. A clean repeat covered all 53 poses. The first WebKit launch could not resolve the host libraries. Using the installed local WebKit executable and matching library path passed both viewport checks. A draft sheet run preceded the last Low capture. Regenerate the plates only after all capture scripts have finished.

The first two runs of `living-forest.mjs` hit the browser navigation timeout on returning to the grove after a long sequence of manual WebGL frames. The script now also captures and checks the occupied bridge, safe recall and opposite bank between input bursts. The readbacks allow queued rendering to finish before navigation. The full run, including the return to the garden and the Low checks, passed with the original timeout and all existing assertions.

### Final checks

| Check | Result |
| --- | --- |
| Clean install and baseline | `npm ci`, 287 tests across 34 files, typecheck and build passed at 602f999 |
| Candidate | `npm test` passed all 306 tests in 36 files. `npm run typecheck` and `npm run build` passed |
| Browser controls | `menu-test`, `settings-test`, `gates-test`, `touch-test`, `atlas-test`, `landscape-test` and `play` passed. Includes exit without re-entry, mirrored touches, rotation, pause, restart and cancellation |
| Browser routes | `chapter-test` passed independently for 8, 9, 10 and 11. `gallery` and the expanded `living-forest` passed |
| Screen sizes | Chromium `nature-layout` passed at 320 × 480, 360 × 640, 390 × 705, 390 × 844, 412 × 915, 430 × 932, 844 × 390 and 1366 × 768. The across-grove sample used 73 calls and 129,111 triangles |
| Additional stages | `MATRIX=1 node scripts/horizons.mjs` passed 55 scene checks across 390 × 844, 412 × 915, 430 × 932, 768 × 1024 and 1920 × 1080. The landscape script also entered all eleven routes |
| WebKit 27.2 | Home and play passed in `nature-layout` at 390 × 844 and 844 × 390 with a scale factor of 3, using software rendering |
| Asset checks | [Reproduction steps](README.md#reproduction) passed. Eighteen WebP files include twelve scene sheets, the highlights, four supplemental sheets and a 31-frame charge sequence |

The browser scripts are under [scripts](../../scripts) with the `.mjs` extension. Recorded positions in the plates supplement the player-driven route tests. The shapes and changes of state were reviewed from the resulting game images, including closed and interrupted states. Physical Android and iOS hardware, remote saves and public deployments are outside this local run.

## Measurements

Independent maxima of render calls and triangles over 53 matching landscape views at 844 × 390 per tier. Each pair lists calls / triangles. The two peaks can occur on different frames. Both totals come from the renderer, including scenery.

| Tier | Main | Candidate |
| --- | --- | --- |
| Low | 70 / 96,497 | 69 / 98,144 |
| Medium | 73 / 109,039 | 70 / 110,686 |
| High | 73 / 128,116 | 72 / 129,829 |

At 360 × 640, the 65 matching High portraits peaked at **58 / 109,225** before and **58 / 110,740** after. The 53 Low portraits with both reduction preferences set peaked at **55 / 87,529**. Close views are excluded from these maxima and checked separately by the script.

Peak loads across both orientations and all paired samples by scene. Pose count refers to the High portraits.

| Route | Poses | Main | Candidate |
| --- | --- | --- | --- |
| Home | 3 | 72 / 128,116 | 72 / 129,829 |
| River | 10 | 58 / 70,070 | 57 / 70,146 |
| Wind | 3 | 62 / 73,322 | 61 / 74,123 |
| Moth | 6 | 63 / 68,391 | 64 / 68,638 |
| Glowing Forest | 5 | 58 / 86,189 | 58 / 89,666 |
| Crystal Cave | 4 | 59 / 50,225 | 60 / 51,834 |
| Frozen Forest | 6 | 53 / 60,386 | 53 / 60,310 |
| Tree of Life | 4 | 54 / 73,897 | 54 / 74,868 |
| Still Marsh | 4 | 70 / 71,859 | 70 / 72,723 |
| Wind Cliffs | 4 | 66 / 66,587 | 66 / 66,362 |
| Echo Cavern | 8 | 73 / 50,610 | 69 / 52,209 |
| Dawn Summit | 8 | 70 / 55,283 | 59 / 55,390 |

### Timing and memory

| Chromium development measurement | Main | Candidate |
| --- | --- | --- |
| Median of 11 stage mean intervals | 261.4 ms | 195.8 ms |
| Median first frame submission on the second tour | 660.1 ms | 731.4 ms |
| Home mean interval at automatic detail | 258.5 ms | 313.5 ms |
| Home median / p95 | 214.4 / 710.1 ms | 239.3 / 926.1 ms |
| JS heap after collection, first / second tour | 10.40 / 11.03 MiB | 10.76 / 11.39 MiB |

All geometry and texture counts matched their corresponding first visit on both builds. Automatic detail stepped from High to Low and back. CPU construction and second-tour submissions took longer in the final run, while the stage interval median was shorter. The slower automatic home sample contrasts with the shorter production intervals at fixed High detail below. The runs give mixed timing evidence. The 0.63 MiB increase after collection in both versions warrants more sampling before drawing conclusions about longer sessions.

Native Chromium diagnostics, layout matrix, heap, texture and geometry counts, adaptation and warm visits are in the [base run](browser-before.md) and [final run](browser-after.md). Both used Chromium with SwiftShader and local Vite development modules. Short runs on a shared CPU are sensitive to scheduling, shader caches and thermal or host load. The times are observations, not predictions for a phone GPU.

Scene construction used four measured High passes per version over all eleven stages after one warm-up, alternating order with `node scripts/horizon-build.mjs "$before" "$after"`. The sample excludes GPU upload. The columns below run from River through Dawn Summit. Each value is in milliseconds. Construction changed from 96.75 to 99.65 ms at the median.

```text
Before 121.3 426.5 545.6 346.9 197.1 161.2 205.2 257.1 129.6 91.6 148.1
After 140.3 308.4 253.7 302.4 176.1 211.9 206.6 118.7 84.1 98.6 98.7
After 194.5 148 118.5 211.9 185.3 159.7 246.7 91.9 101 132 111
Before 121.1 186.6 136.6 160.7 183.7 137.3 110.5 96 81.8 71.9 80
Before 104.3 89.1 103.1 97.5 65.5 162.3 104.3 92.2 94.3 70.3 56.3
After 103.9 59.3 70.8 111.8 81.6 124 128.1 88.5 60.2 73.6 75.6
After 86.7 56.8 80.3 91.9 67.9 341.2 105.2 96.8 117.2 98.3 62.1
Before 108.1 68.5 81.4 100.1 130 107.7 111.5 99 81.1 83.3 101.9
Before 77.2 58.1 73.9 262.4 75.9 111.2 132.8 67.6 62.4 75.6 54
After 73 66 86.2 155.9 87.8 125.1 125.1 106.9 120.6 76.7 94.6
Before median ms after warm-up 96.75
After median ms after warm-up 99.65
```

## Local production builds

The [production harness](../../scripts/nature-release.mjs) alternated three visits per version to the restored forest at 360 × 640, DPR 2, High. Run it against two local Vite preview URLs. The script uses a synthetic save and observes 31 frame intervals per visit. Values below are medians. Resource bytes use the browser’s encoded body sizes on loopback.

| Version | Browser bytes | First pixel (ms) | Mean interval (ms) | Submissions/s |
| --- | --- | --- | --- | --- |
| before | 253,238 | 3289 | 270.7 | 3.69 |
| after | 263,692 | 2317 | 231.5 | 4.32 |

The full uncompressed dist directory grew from 841,298 to 864,049 bytes. This includes the icons and manifest. The release budget is 5 MB. Vite still advises splitting the Three.js chunk (508.65 kB minified). The documentation plates, replay and test scripts are outside the distribution.

## HD verification

The [expansion suite](../hd-world-expansion/validation.md) extends the physical site inventory to include four alternate paths. The new test checks the number of wings, ordered seals, spurs, dry banks, ride trajectories and temporary spans against the simulation. See the [matched views](../hd-world-expansion/gallery.md) and the [reproduction commands](../hd-world-expansion/reproduction.md).
