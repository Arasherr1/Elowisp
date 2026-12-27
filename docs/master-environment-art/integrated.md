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
