# Elowisp · Living Horizons

The horizon starts beyond the original tree line. The path, sky framing, character and puzzle cues use the existing camera and simulation. Compare with [the source at 2aa25ae](https://github.com/Arasherr1/Elowisp/commit/2aa25aeb869e61d4b64418d21e5bd6796de60ee0).

## Matched scenes

**Portrait** shows the original row above the update. Columns follow the entrance, middle stone and later stop. **Landscape** shows the original on the left and update on the right, with the same stops from top to bottom. The camera follows Elowisp normally in every capture. Stone numbers are zero-based. Moth's late stop is a later encounter phase. Dawn Summit's last checkpoint precedes its [sunrise](dawn.webp).

| Stage | Stones | Portrait | Landscape | What to look for |
| --- | --- | --- | --- | --- |
| River | 0, 3, 6 | [Valley](stage-1.webp) | [Aqueduct](wide-1.webp) | Tributaries spill beneath mossy arches and widen toward the willows. |
| Wind | 0, 4, 7 | [Meadows](stage-2.webp) | [Terraces](wide-2.webp) | Ochre fields, long clouds and wind-shaped hedges frame the moving mills. |
| Moth | 0, 2, 4 | [Sandstone](stage-3.webp) | [Ruins](wide-3.webp) | Low sun outlines a broken sanctuary above a ravine. |
| Glowing Forest | 0, 2, 4 | [Moonlight](stage-4.webp) | [Forest](wide-4.webp) | Old trunks carry shelf fungi. Small canopy gaps admit cool moonlight. |
| Crystal Cave | 0, 2, 4 | [Vault](stage-5.webp) | [Minerals](wide-5.webp) | Turquoise light spills past mineral teeth and a natural bridge. |
| Frozen Forest | 0, 3, 5 | [Cirque](stage-6.webp) | [Lake](wide-6.webp) | Snow catches on gentler slopes while exposed ridges break through the ice. |
| Tree of Life | 0, 1, 3 | [Golden valley](stage-7.webp) | [Roots](wide-7.webp) | A distant crown and long root lines lead toward the existing sacred tree. |
| Still Marsh | 0, 1, 2 | [Cypress roots](stage-8.webp) | [Floodplain](wide-8.webp) | Submerged pillars interrupt low fog, with ripple strokes under the trees. |
| Wind Cliffs | 0, 1, 2 | [Pillars](stage-9.webp) | [Cable bridges](wide-9.webp) | Narrow stacks rise through moving banks of sunset cloud. |
| Echo Cavern | 0, 1, 2 | [Abyss](stage-10.webp) | [Arches](wide-10.webp) | Indigo recesses, nested masonry and hanging crystals sit behind the optical puzzle. |
| Dawn Summit | 0, 1, 2 | [Cloud sea](stage-11.webp) | [Snowline](wide-11.webp) | Stars fade and the first warm light reaches the peaks above the cloud deck. |

![River at three checkpoints before and after](stage-1.webp)

[Compare Low, Medium and High](quality.webp) from left to right for River, Crystal Cave and Dawn Summit. The [puzzle views](puzzles.webp) show aim, a lit mushroom, an optical target and melting ice. The contact sheets combine browser screenshots as compressed WebP for documentation. Each wide panel is reduced to 528 × 244 for the gallery. All runtime art comes from original generation code.

## Rendering

- The [profiles](../../src/render/biomes/background/profiles.ts) select stage-specific elevations, rock colour, atmosphere, foliage, landmarks and wildlife. The eleven stage numbers reach this code directly. The near bank uses its previous seven shape families and the seeds of the previous shoreline layout. The separate landmark stream preserves High positions when the bank sheds vegetation. The quality comparison first exposed a changing cascade in Crystal Cave. After separating the streams, all eleven High meadow vertex, instance and index buffers matched the preceding layout byte for byte.
- The sky sits behind three bands of land. Each land tile spans 20 world units. The terrain interpolates a hand-shaped divide with seeded, warped folds. Ridge grades and height beneath the crest drive exposure, snow and plant cover. Adjacent tiles share exact boundary positions. The slopes, bridges, forest line and playable area use real world coordinates. The distant sun or moon tracks the camera horizontally.
- One periodic 256 × 256 RGBA tile supplies billows, ridges, vegetation and flecks. It uses nearest filtering. Quantized shader colours, altitude, distance and the existing Bayer pattern separate the layers. Opaque surfaces draw in front-to-back groups. A strip of mist sits beyond the shoreline. The existing camera and image resolution determine the pixel grid.
- Landscape structures are batched by horizontal section and depth. The terrain uses one shared index layout per scene and samples its neighbours once for gradients. Low, Medium and High use 32, 64 and 128 intervals per section. Lower tiers reduce clumps, atmospheric layers and motion. The automatic controller selects among the same tiers.
- A [per-stage clock](../../src/render/biomes/background/motion.ts) follows simulation time. Checkpoints and existing completion state ease in river highlights, spores, root light, warmer ice and drifting cloud openings. The two wind routes read the simulation gust. Dawn Summit uses its original sunrise value. Reducing motion or effects freezes decorative animation and removes extra mist. The scene owns its materials and textures. Only the generated noise bytes persist between stages.

## Measurements

[Original](before.md) · [First full landscape pass](early.md) · [After optimisation](after.md) · [Final repeat](confirm.md) · [Draw counts by stage](coverage.md)

All four runs used the same local Playwright script, Vite development server, Linux Chromium 156 and ANGLE SwiftShader. Native frame samples used High detail, 360 × 640 at DPR 2. Each route supplied 13 idle frame intervals after three warm-up frames. The first comparison below takes the median across those 11 stage values. The production size includes the final shoreline change. Scene timings and draws come from the second visit in a separate two-lap tour.

| Metric | Original | Update |
| --- | ---: | ---: |
| Mean interval per stage, median | 155.4 ms | 212.3 ms |
| Browser frame submissions per second, median | 6.44 | 4.71 |
| Draw calls, median | 32 | 43 |
| Rendered triangles, median | 42,169 | 49,343 |
| Scene replacement, median | 151.5 ms | 180.4 ms |
| Time through first render submission, median | 384.0 ms | 597.3 ms |
| Construction alone, median of 44 warm builds | 107.40 ms | 103.75 ms |
| Peak draws across 66 matching pictures | 53 | 68 |
| Peak triangles across 66 matching pictures | 64,375 | 75,569 |
| All files in production build, uncompressed | 809,493 B | 841,298 B |

**Timings varied substantially across runs.** The first comparison slowed down. Repeating the same diagnostic after locking the shoreline layout measured a median of **119.7 ms per interval, 8.36 submissions/s**, 116.3 ms for scene replacement and 422.1 ms through first submission. The unmodified home sample also varied from 4.12 to 8.66 submissions/s on the updated branch. The geometry was unchanged at High. The spread precludes attributing a specific speedup or slowdown to this art pass.

The updated scenes have more visible surfaces and additional shader work. The short samples varied with host load. They cannot establish 60 FPS on a phone. The scene replacement measurement includes retiring the previous scene. Sharing indices and caching crest samples brought its median down from 229.4 ms in the first full pass to 180.4 ms. The median through first submission fell from 721.4 ms to 597.3 ms. Presentation is asynchronous.

A separate [alternating trial](../../scripts/horizon-build.mjs) held animation frames, warmed each version for one tour and timed four more full tours per version. It times only the synchronous call to build the world, ending before rendering, texture upload and disposal. Order alternated between revisions. [Sample times](cpu.md) varied widely, so the 3.65 ms difference offers little evidence of a speedup.

Both final tours reported identical geometry and texture counts at each repeated stop, including home. Each loaded route uses one extra texture. The JS heap after forced collection went from 10.40 to 11.04 MiB across two laps (10.40 to 11.00 MiB on the repeat), compared with 9.91 to 10.53 MiB on the original. Disposal tests observe individual shared resources. Two laps cannot establish longer-term memory behaviour. Mobile GPU time, GPU memory and sustained thermal performance remain unmeasured. Auto ignored the simulated interruption, scaled down under load and returned to High.

## Reproduction

Start separate local Vite servers for the base and the branch. Run the scripts from the updated checkout against both. These commands assume ports 5174 and 5173 respectively. The development tour uses local stage fixtures and intercepts save traffic. For performance runs, keep other browser jobs idle.

```sh
node scripts/horizons.mjs http://127.0.0.1:5174/ /tmp/before
node scripts/horizons.mjs http://127.0.0.1:5173/ /tmp/after
MATRIX=1 node scripts/horizons.mjs http://127.0.0.1:5173/ /tmp/matrix
WIDTH=360 MID=1 DETAIL=low node scripts/horizons.mjs http://127.0.0.1:5173/ /tmp/low
WIDTH=360 MID=1 DETAIL=medium node scripts/horizons.mjs http://127.0.0.1:5173/ /tmp/medium
WIDTH=360 MID=1 DETAIL=high node scripts/horizons.mjs http://127.0.0.1:5173/ /tmp/high
node scripts/performance.mjs http://127.0.0.1:5174/ /tmp/before.md
node scripts/performance.mjs http://127.0.0.1:5173/ /tmp/after.md
node scripts/horizon-build.mjs http://127.0.0.1:5174/ http://127.0.0.1:5173/
```

The [capture script](../../scripts/horizons.mjs) advances the same three controlled frame steps after selecting each checkpoint. The 66 pairs have matching player coordinates and use CSS pixels. Compare like sweeps. Middle-only captures advance the global water and foliage clock fewer times than three-stop captures. The initial, middle and late pictures use 360 × 640 and 844 × 390 at DPR 2. The extra middle views use 390 × 844, 412 × 915 and 430 × 932 at DPR 3, 768 × 1024 at DPR 2 and 1920 × 1080 at DPR 1. Both orientations use the existing short-axis framing. Wide views naturally show less sky and more of the near bank. Only the comparison sheets and selected extra scenes are stored here.

## Verification

All checks ran against local code. The browser fixtures used disposable local progress or intercepted save requests. No production services or player data were involved. No migration, configuration change, new runtime dependency or remote asset is required.

| Check | Result and scope |
| --- | --- |
| `npm test` | 287 passed in 34 files, including [49 landscape checks](../../tests/horizons.test.ts). |
| `npm run typecheck` | Both TypeScript targets passed. |
| `npm run build` | Passed. The existing Three.js chunk remains 509.29 kB before gzip and triggers Vite's 500 kB size advisory. |
| `horizons.mjs` | The checkpoint sweeps and seven-size matrix passed. [Draw and triangle counts](coverage.md) cover all 11 stages. |
| `performance.mjs` and `horizon-build.mjs` | Native samples, controlled quality changes, repeated tours, freeze and restore, hints and timed scene construction completed. |
| `menu-test.mjs`, `play.mjs`, `touch-test.mjs`, `settings-test.mjs` | Menu, recovery UI, movement, joystick, aiming, audio preferences and mirrored multi-touch passed. |
| `gates-test.mjs` and `atlas-test.mjs` | Passed walk-out with flower, ram knockback, completion without re-entry, migration of the old local profile, checkpoint retention and saving the final unlock before skipping. |
| `landscape-test.mjs` | All routes, simultaneous inputs, cancellation, charge during resize, rotation and tab lifecycle passed. The wide hub drew 67 calls and 120,813 triangles in this run. |
| `gallery.mjs` and `living-forest.mjs` | Passed the visual sweep, root crossing, pickup, garden return and Low with both reduced settings. Repeated the latter script after stabilising the shore. |
| `chapter-test.mjs` for 8, 9, 10 and 11 | Verified checkpoint starts, [Stay and Come, mirroring and beam splitting](companion.webp), final roots, [sunrise and bloom](dawn.webp), return to the forest and the compact atlas. |

Visual checks included comparing the older rounded ridges against the new silhouettes, checking the two cave ceilings, the shoreline at all three detail tiers, the open moonlit canopy, snow coverage and the visibility of the held light and warnings. Early previews exposed a suspended ice ledge, overlapping crowns and a cloud shader declaration error. The corrected sweeps passed with no WebGL errors. One development capture interrupted by a local hot reload was repeated. The browser route gallery starts at selected stones. Simulation tests and the input-driven browser cases complement that coverage. No manual physical-device playthrough was performed.
