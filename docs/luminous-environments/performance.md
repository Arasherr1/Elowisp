# Local verification

## Matched High frames

Two isolated Vite servers exposed b06bda4 and 34f3ae3. The command-line label for the queued second run still said 55e335b. Vite loaded the final four edits at 15:33:48 UTC before the first PNG at 15:34:00, with no further renderer edits or reload during capture. The corrected artist plates identify the renderer actually served. All 96 pairs matched across every field except revision, draw and resource statistics. The same fixture exercises both journeys, each at the entrance, first command, middle and late checkpoints, walking and settling. It drives the normal game through the local development tour, Stay and movement/action keys. These are state samples, not whole-level replays.

Chromium 156.0.8078.79 with ANGLE SwiftShader on a four-CPU Linux workspace. Emulated touch, 360×800 and 800×360 CSS at DPR 2, fixed High. Buffers 720×1600 and 1600×720. Call, triangle and live program maxima below are independent, for the same 12 views per environment at each revision. A single number means unchanged.

|Scene|Calls|Triangles|Live programs|
|---|---:|---:|---:|
|Luminous Caverns|41 → 34|50,719 → 45,877|16|
|Crimson Silk|35 → 32|40,423 → 36,346|16 → 15|
|Astral Ocean|45 → 46|64,077 → 36,596|18 → 19|
|Ember Depths|48 → 44|24,207 → 29,986|16 → 18|
|Rain Gardens|47|60,056 → 72,201|18|
|Amber Conservatory|64|57,165 → 65,547|19|
|Moonshadow Observatory|56|26,765 → 28,339|17|
|Sea of Memories|38|42,275 → 42,043|15|

## Timing outside the capture loop

Fresh browser for each revision, same settings in portrait, one benchmark at a time. Each stage uses stone 1. Build is wall time inside the synchronous tour call. Through readback includes that call, the next animation frame and a synchronous one-pixel GPU read. It captures startup stalls, including deferred shader work, without isolating driver compilation. These one-off costs are very sensitive to software scheduling.

After six further warmup frames, collect 24 consecutive native requestAnimationFrame intervals per stage. Numbers in milliseconds. Nearest-rank percentiles per row. Across 192 intervals per revision, median 375.3 → 372.6, p95 1165.1 → 873.6, and 2.11 → 2.40 callbacks/s from the reciprocal mean interval. These are software-rendered browser timings. They cannot establish a mobile frame rate, power usage or sustained thermal behavior. The 16.7 ms target is unverified.

|Scene|Before p50 / p95|After p50 / p95|Build|Through readback|Geometry / textures|
|---|---:|---:|---:|---:|---:|
|Luminous Caverns|537.5 / 1091.1|417.3 / 729.4|206 → 682|2991 → 2841|29 / 4 → 27 / 4|
|Crimson Silk|696.9 / 1667.6|310.1 / 632.8|615 → 319|2953 → 2157|30 / 4 → 27 / 4|
|Astral Ocean|720.3 / 1748.2|277.3 / 824.7|1430 → 185|6220 → 2489|31 / 4|
|Ember Depths|257.1 / 599.7|204 / 565.8|304 → 273|2515 → 2315|32 / 2 → 31 / 2|
|Rain Gardens|288.9 / 661.8|623.5 / 1291.8|964 → 1356|2472 → 3996|35 / 5|
|Amber Conservatory|303.8 / 914.1|370.4 / 841.1|274 → 609|1551 → 4062|36 / 5 → 37 / 5|
|Moonshadow Observatory|259.6 / 509.3|409.5 / 985.9|241 → 320|3196 → 3080|35 / 5|
|Sea of Memories|388.6 / 980.9|293.5 / 788.1|263 → 221|1865 → 1433|31 / 5|

Draws, triangles, geometries and textures matched the first visit on every repeat of the eight-stage circuit at each revision. These are renderer counters, not GPU bytes or a prolonged memory soak. The application retains its 60 Hz cap, tier controller and device/area limits.

Rain Gardens showed the largest slowdown. Its garden canopy, collector folds and cliff planes cost about 11,500 additional triangles at this stone. Amber has an extra batch. The Moonshadow timing change is large relative to the small change in fill. An earlier, separate run on 55e335b also showed a slow Rain sample (552.3 ms p50). Profile these scenes on a phone before drawing release conclusions. Neither the timing improvements in Depths nor the slowdowns can be treated as hardware predictions.

## Fragment cost

The local fill diagnostic instruments WebGL only in an isolated browser. It preserves depth, discard and face culling and substitutes an additive 1/255 counter in the output channels. Each pixel counts writes, writes with blending originally enabled and point primitive writes. Counts include overlapping categories and exclude discarded fragments and samples rejected by depth. Unculled draws have face culling off. The maximum stack is the largest total observed at one pixel. Link counts accumulate from navigation in this separate run. None of these metrics is a shader duration. The instrumented frame never enters the timing sample or visual plates.

|Scene|Unculled draws|All writes / pixel|Blended / pixel|Points / pixel|Max stack|Cumulative links|
|---|---:|---:|---:|---:|---:|---:|
|Luminous Caverns|22 → 20|2.8527 → 2.3978|0.0128 → 0.0127|0.0015 → 0.0016|13 → 14|28|
|Crimson Silk|24 → 21|3.0369 → 2.5167|0.0121|0.0007|13|41 → 40|
|Astral Ocean|24|2.8972 → 2.1268|0.1147 → 0.0205|0.0401 → 0.0095|31 → 12|56|
|Ember Depths|25 → 23|3.0387 → 2.4417|0.0156 → 0.0139|0.0042 → 0.0026|20 → 12|69 → 71|
|Rain Gardens|27|1.6827 → 1.9587|0.1958 → 0.1818|0|12 → 13|85 → 87|
|Amber Conservatory|26 → 27|1.7583 → 2.0207|0.2683 → 0.2468|0|10 → 11|102 → 104|
|Moonshadow Observatory|27|1.4567 → 1.4583|0.2611 → 0.2601|0.0001|12|116 → 118|
|Sea of Memories|23|1.549 → 1.5474|0.2964 → 0.2956|0.0001|14|129 → 131|

At stone 1 all four Depths scenes reduced writes per pixel. In Ocean, marking the body along the spine and grouping bells reduced point and blended coverage. Rain and Amber add opaque faces while slightly reducing blended writes.

## Cold title and local checks

The Vite preview cold title loaded five responses on each build. Encoded bodies rose from 325,029 to 338,339 bytes, transfer from 326,529 to 339,839, decoded bodies from 1,010,025 to 1,041,008. Total dist rose from 1,023,399 to 1,054,382 bytes. Largest file unchanged at 508,649 bytes. Vite warned about chunks above 500 kB. The app module is now 508,173 bytes before compression. The 5 MB download, 25 MB file and per-frame 100 call / 150k triangle limits have not been changed. No evidence files are in dist.

The clean base passed 499 tests, type checking and build. After integration, 508 tests across 50 files passed. A new test initially passed a Scene where the backdrop expected a Group. The type check caught this and a child Group fixed the fixture. A fresh run of all three required commands passed. The isolated in-memory API checks passed for authentication, validation, concurrency, recovery, mixed clients and rate limiting. No production saves or credentials are used.

The nine new checks cover flat leaf edges, deterministic geometry for the two routes sharing each gate, finite attributes and disposal, fixed collision samples, active flags and decorative clock suspension on all geometry tiers. An additional development probe tested 7,592 leaf rays with a vertical tolerance of 0.015 units. Visual review also used grayscale and darkened copies of gameplay frames. Presentation glass and real low-brightness displays were unavailable.

## Reproduction

Use Node 24, npm ci and local Vite servers on loopback with disposable profiles. Run the branch scripts from this checkout against each server. Keep output outside both Vite roots. Set CHROMIUM_PATH to a local Chromium binary if Playwright has no bundled browser. Run timing separately from other browser activity.

```sh
node scripts/luminous.mjs http://127.0.0.1:5182/ ../before b06bda4
node scripts/luminous.mjs http://127.0.0.1:5173/ ../after 34f3ae3
node scripts/luminous-compare.mjs ../before ../after
node scripts/luminous-bench.mjs http://127.0.0.1:5173/ ../timing.json 34f3ae3
node scripts/luminous-fill.mjs http://127.0.0.1:5173/ ../fill.json
node scripts/hd-download.mjs ../base .
node scripts/hd-matrix.mjs ../matrix.json
node scripts/landscape-test.mjs
QUALITY=low node scripts/depths-test.mjs
QUALITY=low node scripts/beyond-test.mjs
```

Use ENDINGS=1 for local exit framing and MOTION=1 for supplemental canvas sequences. Use separate directories. Neither option measures real-time performance. The ordinary comparisons retain the DOM controls. Fixture slates include the supplied revision, CSS size, device ratio, drawing buffer, camera transform, clocks, route and actor states. Match the revision argument to the server checkout before queuing jobs.
