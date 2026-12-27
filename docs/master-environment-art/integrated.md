# Environment review against the obstacle update

[Gallery](README.md) · [Matched positions](coverage.md) · [Geometry and textures](integrated-buffers.md) · [Reproduction steps](reproduction.md) · [QA history and limits](validation.md)

The base is [086b3a4](https://github.com/Arasherr1/Elowisp/commit/086b3a4ad777f6c8ae4bfc8077bd83d6e42a0e70). The game code and measurement scripts at `5fe9ab2` include that obstacle update. [PR #19](https://github.com/Arasherr1/Elowisp/pull/19) reached `main` at `add7a16` during capture. The two Git trees match exactly. A later change allows up to 120 s for the root replay to read an image or navigate back to the restored garden on a software renderer. The simulation clock and assertions are unchanged.

## What the matched views show

The two checkouts used the same Playwright scripts, local fixtures, camera, graphics tier and deterministic world seeds. Tests checked captured CSS pixel dimensions, player coordinates, applicable light and companion states and render budgets for **77 pairs**. The main tour covers three stops per stage at 360 × 640 and 844 × 390, DPR 2, High. Eleven directed shots at 390 × 705 cover the approach, puzzle and returning forest views. See the [full table](coverage.md) for repeated positions. The upper flower includes a jump. The amber crossing and marsh include a light handoff.

| Sample | Draws before → after | Triangles before → after | Visible change |
| --- | ---: | ---: | --- |
| [Glowing Forest](moon.webp) | 43 → 41 | 57,515 → 41,774 | Elder on the left, open water in the centre and a clear moon |
| [Tree of Life](amber.webp) | 39 → 36 | 46,259 → 37,852 | Copper branches step away from the older tree and span |
| [Still Marsh](cypress.webp) | 46 → 45 | 46,448 → 38,989 | Reeds frame the far pier and the log sits clear of the bank |
| [Wind Cliffs](gust.webp) | 46 → 46 | 48,114 → 41,840 | A shared shelf joins the bridge supports to the valley |
| [Restored garden](garden.webp) | 41 → 38 | 83,277 → 81,112 | The two gate openings sit under a fork in the canopy |

Every one of the 66 route stops submitted fewer triangles, with the median falling **15.8%** from 51,510.5 to 43,360. Median draw calls moved from 47 to 46.5. Calls fell in 36 frames, stayed level in 29 and rose from 37 to 38 at the portrait Frozen Forest entrance. The new route peaks were 67 calls and 66,907 triangles.

The extra home views vary with framing. At wing 1 the count rose from 54 to 55 draws and 99,741 to 101,251 triangles. The green wing added one triangle. The opening stayed at 11 calls and 65,470 triangles. All 77 samples stayed below the project's 100 draw and 150,000 triangle limits.

## Storage and release checks

- Across eleven complete levels, median typed geometry storage fell from 4,734,437 to 3,443,081 bytes, down **27.3%** including culled objects. CPU texture storage stayed at 1,587,200–2,177,024 bytes depending on stage. See [per-stage counts](integrated-buffers.md) for pooled point budgets. Driver allocations and total process memory are outside this inventory.
- The full output directory grew by 9,311 bytes from 864,049 to 873,360. All served assets matched the local build, and the isolated Worker rejected anonymous save access. The existing 508.65 kB Three.js file still triggers Vite's advisory.
- Both TypeScript checks, 341 Vitest tests in 37 files, the production build and the disposable local API suite passed. The latter exercises recovery, validation, revision conflicts, mixed clients and rate limits. There is no package lint command. No save key, level, checkpoint, physics, controller or server change is required.

## Interaction checks

At the [third root](roots.webp) in Tree of Life the closed wall stopped movement. The light triggered the opening, then the countdown and return. On the second approach the wisp reached x = 44.75, stood on the deck for another 40 ticks after recall and walked on to x = 50 beyond the safe stone. Two visits to the eastern lantern and the reduced-detail root and flower approaches also passed. The 21 snapshots include the actual crossing.

The touch replay checked the map and all eleven scenes, simultaneous stick movement and jumping, cancellation, charging through a resize, pause, controls and return. Playwright sent freeze and visibility events explicitly and used the Chromium page lifecycle to verify released input. Rotation covered 390 × 844, 568 × 320, 320 × 480 and 844 × 390 with a 44 px minimum for the tested controls. The wide home frame in this run measured 67 draws and 123,243 triangles.

## Progress after reload

The integrated [atlas replay](../../scripts/atlas-test.mjs) passed in isolated Chromium contexts with a simulated Worker. A new profile offered only River. The original three-level fixture kept its flower and exposed Glowing Forest. A simulated later device revision restored the last stone of Tree of Life at x = 49.3. Entering the preceding six levels and returning through pause caused zero writes.

Real keyboard input at that last stone unlocked Still Marsh. The save was acknowledged before skipping the ending. It retained all seven flowers and two plantings across the transition, then reopened with seven cleared gates. A later device checkpoint at the final paired roots allowed the companion sequence to complete Dawn Summit. Reloading showed all eleven cleared gates. The original v1 browser cache still matched the input object. The separate development skip preview returned to the forest.

These are automated end sequences from saved positions. The eleven complete simulated routes are covered by the game tests. A complete manual campaign and checks against an actual player profile remain outside the evidence.

## Timing method

The local browser was Chromium 156.0.8078.79 on Debian 13, with ANGLE Vulkan SwiftShader, a two-core container quota, mobile emulation, DPR 2 and a 360 × 640 High target. The controller moved right in levels 4, 7, 8 and 9. Each pair used twelve 50 ms clock advances, alternating which checkout ran first. All **48 player positions matched**. A blocking read of one pixel after each advance makes these timings sensitive to scheduling and unsuitable as a frame-rate estimate.

For the separate production comparison the browser used a fresh context and a simulated completed save for each visit. Identical local static servers supplied the two builds in A, B, B, A, A, B order. First pixel includes a single blocking read at startup. Home rates use 31 successive intervals between updates of the game's render counter in the restored forest. The table uses the median of three runs for each production result. This measures browser submissions. Physical display intervals, isolated GPU cost, shader compilation time and thermal behaviour remain unmeasured.

| Measure | 086b3a4 | add7a16 |
| --- | ---: | ---: |
| Motion mean with readback, ms | 291.69 | 251.33 |
| Motion median with readback, ms | 292.3 | 252.9 |
| Motion p95 with readback, ms | 373.5 | 311 |
| First pixel on loopback, ms | 3,845 | 3,231 |
| Mean home submission interval, ms | 399.2 | 357.6 |
| Home submission rate, FPS | 2.51 | 2.8 |
| Fetched resource bodies, bytes | 851,278 | 860,589 |

The matched camera and buffer counts are more repeatable than the clock measurements. The six production visits cover a short section of the home orbit. Differences in starting pose and host scheduling can affect the values, including which objects were visible on the last frame. The fixed camera results above isolate the extra work at wing 1. Only a sustained device test can establish whether the game reaches its 30 or 60 FPS targets.


<details>
<summary>Recorded movement and home timings</summary>

Each row identifies the revision. The first eight rows show the twelve individual frame times per level and the last player position. The aggregate rows combine the four routes. The last six are independent starts in production builds.

```jsonl
{"level":4,"stone":2,"version":"before","ms":[304.9,296.8,373.5,294.1,286.6,336.6,297.3,322.9,382.8,354,395.9,312.7],"end":"[21.10000000000001,2.4,0]","stats":"41 calls / 58667 triangles"}
{"level":4,"stone":2,"version":"after","ms":[236,291.9,245.9,276.3,313.4,259.4,234.6,279.2,288.1,226.7,274.3,287.3],"end":"[21.10000000000001,2.4,0]","stats":"40 calls / 44166 triangles"}
{"level":7,"stone":1,"version":"after","ms":[296.9,237.8,265.9,289.8,236.2,261.1,253.6,289.9,282.4,310,311,267.1],"end":"[20.60000000000001,2.4,0]","stats":"37 calls / 37316 triangles"}
{"level":7,"stone":1,"version":"before","ms":[261.9,310.5,290.5,335.7,336.5,319.3,300.5,308.2,295.3,298.4,310.1,276.3],"end":"[20.60000000000001,2.4,0]","stats":"39 calls / 47252 triangles"}
{"level":8,"stone":1,"version":"before","ms":[347.1,283.6,217.1,221.3,284.8,231.5,298.1,259.9,322.9,259.9,234.8,362.9],"end":"[13.600000000000009,0,0]","stats":"47 calls / 45389 triangles"}
{"level":8,"stone":1,"version":"after","ms":[264.6,205.8,199.7,195.1,209.6,229.5,366.5,235,196.8,193.5,271.3,187.6],"end":"[13.600000000000009,0,0]","stats":"45 calls / 35697 triangles"}
{"level":9,"stone":1,"version":"after","ms":[280.4,210.5,214.3,226.6,252.2,213.3,234.2,206.7,278,261.8,211.7,204.4],"end":"[13.600000000000009,0,0]","stats":"47 calls / 41880 triangles"}
{"level":9,"stone":1,"version":"before","ms":[286.8,281.4,229,215.3,262.3,283,244.7,274.9,239,262.3,237.5,259.7],"end":"[13.600000000000009,0,0]","stats":"47 calls / 48154 triangles"}
{"version":"before","count":48,"mean":291.68958333333336,"median":292.3,"p95":373.5}
{"version":"after","count":48,"mean":251.33124999999995,"median":252.89999999999998,"p95":311}
{"version":"before","firstPixel":4366,"meanMs":399.2,"fps":2.51,"stats":"54 calls / 99741 triangles","bytes":851278}
{"version":"after","firstPixel":3361,"meanMs":360.3,"fps":2.78,"stats":"54 calls / 98408 triangles","bytes":860589}
{"version":"after","firstPixel":3231,"meanMs":357.6,"fps":2.8,"stats":"55 calls / 99704 triangles","bytes":860589}
{"version":"before","firstPixel":3344,"meanMs":410.8,"fps":2.43,"stats":"54 calls / 99741 triangles","bytes":851278}
{"version":"before","firstPixel":3845,"meanMs":387.8,"fps":2.58,"stats":"54 calls / 99741 triangles","bytes":851278}
{"version":"after","firstPixel":3033,"meanMs":338.9,"fps":2.95,"stats":"54 calls / 98408 triangles","bytes":860589}
```

</details>
