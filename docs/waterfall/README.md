# Cave waterfalls

The six cascades on the far bank share the same renderer. Crystal Cave has four at x = 3, 19, 45 and 62. Echo Cavern has two at x = 6 and 31. The revision starts from [6bccd48](https://github.com/Arasherr1/Elowisp/commit/6bccd4821f61249d06e67ace697e43a68583e3d0).

![Crystal Cave and Echo Cavern. Original on the left and revised on the right.](motion.webp)

The three-second strip samples the game at 12 frames per second with a fixed camera. Only the shared decorative clock advances. The replay jumps back to the first frame at the end.

| Crystal Cave | Echo Cavern |
| --- | --- |
| [![The old and new cascade from the first checkpoint](crystal-cave.png)](crystal-cave.png) | [![The old and new cascade behind the optical puzzle](echo-cavern.png)](echo-cavern.png) |

[All six sites at 2× nearest scale](sites.webp) · [Landscape with the controls visible](landscape.webp) · [Quality and accessibility](quality.png) · [Measurement notes](#measurements)

## Art and implementation

The old four flat strips terminated above two stone dishes. The brightest mark was a stationary cluster of dots. The new water rolls over a narrow opening, divides on a projecting ledge and collects in a single shallow pool. Two smaller spills connect the pool to the existing cave water. Echo Cavern takes more violet in the shadows. The pale crests stay small so the carried light reads against them.

- [Landmarks](../../src/render/biomes/landmarks.ts) keeps the original cave vault, crystal clusters and six light samples per fall. The new renderer replaces the old strip builder and the liquid branch of its bowl helper. The winter surfaces retain their original geometry, colors and random sequence. The surveyed heights, bank seed after the falls and world depth of −8.95 preserve the original composition.
- [Rock](../../src/render/biomes/waterfallRock.ts) builds staggered banks with recessed feet, sloping caps, undercuts and chipped seams. Saturation falls away from the wet edges. Small amethyst and blue mineral clusters use the existing crystal and light batches. Rock faces join the same cullable Grove sectors as the shore.
- [Flow geometry](../../src/render/biomes/waterfall.ts) gives each site a handedness, throat width, split elevation and separate seeds. Section spacing grows with the square of travel time. Each curved ribbon carries a local flow coordinate around the lip and out over the plunge. The pool, outlets, lower wakes and streams use one indexed mesh. The existing Riverbed field receives shelter and reflection marks at the waterline.
- [Shaders](../../src/render/biomes/waterfallShaders.ts) move broad folds, secondary streaks and glints at different speeds. A small ordered mask opens thin edges onto darker rock. Uneven foam breaks into traveling arcs. Shale, cobalt depth bands and lavender reflections are local shader colors. One points draw animates the droplets and low mist. There are no new textures, render targets, cameras, lights with dynamic shadows or per-frame geometry updates.

The first pass had regular ledges and dotted side streams. Close-ups guided changes to stone slopes, overlapping beds, contrast and the gaps in the outer filaments. The splash at the side ledge is shorter than the main impact. An indexed loop closes the pool on its original crest even when the next random crest would have a different height.

### Quality

| Detail | Water and minerals | Point vertices per fall |
| --- | --- | ---: |
| Low | Full outline, stepped folds, foam, two lower wakes | 5 |
| Medium | Additional streaks, broken wave fronts, more mineral contrast | 19 |
| High | Fine turbulence, broken crystal reflections and mist | 48 including 8 mist points |

Auto still selects among these tiers. Reduced Motion and Reduced Effects use the existing fixed decorative time of 4.2 seconds, suppress the spray draw's output and skip the optional shader details. The main curtain, foam and pool remain visible.

![Five quality settings across the two caves](quality.png)

### Scope

The distant horizon cascades and the interactive frozen waterfall use other renderers. Their code is unchanged. No portal, camera, framing, pixel resolution, puzzle, level, player, UI, storage, Worker or deployment logic changed. At 844 × 390 the taller fall reaches above the top of the frame in both versions. The shorter cave has a foreground mirror in front of part of the basin in both views.

## Measurements

[Baseline browser profile](before.md) · [Revised browser profile](after.md) · [Full scene buffers](buffers.md)

The stock performance script ran against local Vite in headless Chromium 156 with ANGLE SwiftShader, 360 × 640 at DPR 2. Each native stage sample spans 13 submission intervals after warm-up. All pairs below read **baseline → revised**.

| High detail | Crystal Cave, stone 2 | Echo Cavern, stone 1 |
| --- | ---: | ---: |
| Draw calls | 41 → 42 | 45 → 46 |
| Rendered triangles | 30,431 → 34,969 | 28,961 → 32,094 |
| Live geometries | 42 → 43 | 45 → 46 |
| Live textures | 5 → 5 | 5 → 5 |
| Scene construction, ms | 182.7 → 125.6 | 63.4 → 74.6 |
| First submission, ms | 675.1 → 719.4 | 364.8 → 531.0 |
| Mean native interval, ms | 158.3 → 247.4 | 237.6 → 215.8 |
| Observed submissions/s | 6.32 → 4.04 | 4.21 → 4.63 |
| Whole geometry buffers at entry, bytes | 3,333,571 → 3,630,959 | 2,763,941 → 2,900,513 |

Both tours returned the same live geometry and texture counts per scene. Collected heap at the ends of the two tours was 11.07 and 11.74 MiB before, 11.19 and 11.88 MiB after. These snapshots cannot establish long-term retention. The nine other routes had identical geometry bytes, pixel buffers and point counts. The Vite output totals 886,914 → 896,987 bytes before compression including icons and the manifest. The game JS chunk grew from 136.35 to 140.86 kB compressed. The same Three.js chunk triggers the existing 500 kB advisory on both builds.

The short native run slowed in Crystal Cave and improved in Echo Cavern. Even unchanged scenes varied substantially between runs. Neither this software renderer nor the fixed-camera samples below establish physical mobile GPU speed, peak GPU memory or 60 FPS on a phone.

### Fixed-camera follow-up

The standard route samples can put the falls off screen. We also timed the two 390 × 705 High camera positions pictured above, using DPR 2, after all other test browsers had closed. The order was original/revised, revised/original, original/revised. Each fresh browser rendered four warm-up frames, drained the GPU queue with one pixel read, timed 16 complete scene draws with a fixed simulation and moving decorative clock, then read one pixel. Loading, simulation and image encoding are excluded. These figures measure wall time per render on SwiftShader, separate from the native game loop above.

| Scene | Original runs, ms | Revised runs, ms | Median, ms |
| --- | ---: | ---: | ---: |
| Crystal Cave | 94.9, 112.9, 99.0 | 152.3, 117.8, 91.7 | 99.0 → 117.8 |
| Echo Cavern | 82.5, 112.3, 143.2 | 166.2, 107.7, 124.7 | 112.3 → 124.7 |

Both medians increased. The first revised run was also the slowest in each cave, and the range between trials was larger than either median change. Allow for extra geometry and the spray draw when assessing headroom. The sample is too small and variable to give a reliable device slowdown percentage.

## Verification

Chromium used local Vite with temporary saves and blocked or simulated API traffic. The capture script adds its sampling function in the Playwright response only. Production code has no screenshot switches. The camera position, quaternion, FOV, canvas dimensions, player position, checkpoint and quality matched across **66 pairs** at the 4.2 second decorative phase.

- Two cave views × six viewports × five modes gave 60 comparisons. We checked Low, Medium, High, Reduced Motion and Reduced Effects at 320 × 480, 360 × 640, 390 × 705, 390 × 844, 412 × 915 and 844 × 390. The two tallest sizes used DPR 3 and the rest DPR 2. Four extra views cover the remaining falls. Frozen Forest and River controls matched byte for byte.
- The 390 × 705 High views cost 40 calls / 32,263 triangles in Crystal Cave and 46 / 33,167 in Echo Cavern. Across all 60 cave samples the respective maxima were 52 / 44,783 and 63 / 43,468. The separate landscape tour of home and all eleven stages peaked at 67 calls and 122,935 triangles.
- All six locations were reviewed at gameplay scale and as crops. The comparison plates preserve source pixels. The enlarged site sheet uses 2× nearest sampling. Pixel comparisons of the entrance regions matched in Crystal Cave at 390 × 705 (x 69–167, y 276–400) and Echo Cavern at 844 × 390 (x 108–177, y 88–191).
- Each cave has a 36-frame High sequence and two samples of each reduction preference. The original still matched frame zero in every sequence. High changed with time. Both accessibility modes held the image. Hiding the spray batch changed the High image and left both reduced images identical. No browser or shader error was reported.
- Eight new tests cover mouth coordinates, downstream random sequences, finite indexed surfaces, an unbroken pool rim, quality stability, deterministic spray, shared accessibility uniforms and disposal. All 366 Vitest tests passed across 39 files. TypeScript and the production build passed.

| Browser script | Result | Coverage |
| --- | --- | --- |
| `performance.mjs` | Passed on each revision | High detail, automatic quality, repeated visits, browser input |
| `landscape-test.mjs` | Passed | 11 routes, orientation, multi-touch, cancellation and tab freeze |
| `settings-test.mjs` | Passed | Settings, persistence, keyboard, audio and mirrored controls |
| `atlas-test.mjs` | Passed | Legacy progress, stage selection, completion, return, skip and reload |
| `gallery.mjs` | Passed | 32 views, including the active mirror, entry and checkpoint |
| `nature.mjs` | Passed | 36 views, including the cave stages and options |
| `waterfall-views.mjs` | Passed | Matched cameras, frame comparison, disabled spray and browser errors |

### Direction of flow

A second check tracked luminance changes in the High strips at 12 samples/s. The center windows used x = 230–246 and y = 175–292 in Crystal Cave, x = 182–198 and y = 235–302 in Echo Cavern. We subtracted each pixel’s time average, split each window horizontally in half, and compared all consecutive pairs at vertical offsets from −15 to +15 pixels using normalized correlation on the overlap. The strongest matches were downward in all four regions. Crystal measured +4 and +4 pixels per sample, Echo +4 and +7. The largest single step in mean window brightness was under four levels on the 8-bit scale in each revised clip. These checks describe image motion over three seconds and do not measure physical water velocity.

### Reproduction

The scripts use local test profiles. Install dependencies with `npm ci` in both checkouts. Serve the original revision on loopback port 5415 and the feature branch on 5173 with `npm run dev -- --host 127.0.0.1 --port PORT --strictPort`. Run the feature branch's scripts for both origins. A Playwright Chromium installation or `CHROMIUM_PATH` is required.

```sh
base=http://127.0.0.1:5415/
current=http://127.0.0.1:5173/
out=$(mktemp -d)
node scripts/waterfall-views.mjs "$base" "$out/before"
node scripts/waterfall-views.mjs "$current" "$out/after" "$out/before"
FILM=1 node scripts/waterfall-views.mjs "$base" "$out/old-film"
FILM=1 node scripts/waterfall-views.mjs "$current" "$out/film" "$out/old-film"
BENCH=1 node scripts/waterfall-views.mjs "$base" "$out/old-time" "$out/before"
BENCH=1 node scripts/waterfall-views.mjs "$current" "$out/time" "$out/before"
node scripts/performance.mjs "$base" "$out/before.md"
node scripts/performance.mjs "$current" "$out/after.md"
node scripts/art-buffers.mjs /path/to/baseline . > "$out/buffers.md"
npm test
npm run typecheck
npm run build
mkdir -p "$out"/{settings,landscape,gallery,nature}
node scripts/atlas-test.mjs "$current"
node scripts/landscape-test.mjs "$current" "$out/landscape"
node scripts/settings-test.mjs "$current" "$out/settings"
PORT=5173 node scripts/gallery.mjs "$out/gallery"
node scripts/nature.mjs "$current" "$out/nature"
```
