# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 5 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 3179.8 ms |
| First scene render submission | 3088.2 ms |
| First pixel readback | 3124.1 ms |
| Sample intervals | 31 |
| Mean frame interval | 136.9 ms |
| Median / p95 frame interval | 107.8 / 373.3 ms |
| Observed submission rate | 7.30 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Viewports and controls

| Input | CSS pixels | DPR | Render pixels | Overlay | Result |
| --- | --- | --- | --- | --- | --- |
| Touch | 320×480 | 2 | 320×480 | Play | Pass |
| Touch | 390×705 | 2 | 390×705 | Play | Pass |
| Touch | 360×640 | 2 | 360×640 | Play | Pass |
| Touch | 390×844 | 3 | 390×844 | Play | Pass |
| Touch | 412×915 | 3 | 412×915 | Play | Pass |
| Touch | 430×932 | 3 | 323×699 | Play | Pass |
| Touch | 768×1024 | 2 | 384×512 | Play | Pass |
| Desktop | 900×1200 | 1 | 300×400 | Play | Pass |
| Touch | 844×390 | 2 | 844×390 | Play | Pass |
| Touch | 360×640 | 2 | 360×640 | Play | Pass |

Both orientations check canvas coverage and separate on-screen jump and light buttons. The landscape check also verifies movement.

## Quality and lifecycle

| Setting | Detail | Draws | Triangles |
| --- | --- | --- | --- |
| low | 0 | 45 | 75525 |
| medium | 1 | 45 | 96659 |
| auto | 2 | 45 | 107281 |
| high | 2 | 45 | 107281 |

The automatic quality controller received deterministic samples of 500 ms, 40 ms and 16 ms in sequence. Detail changed from 2 → 2 → 0 → 2. Functional checks after the native sample use controlled frame steps. The river test drives the character off checkpoint 2 repeatedly using the W key.

| Check | Result |
| --- | --- |
| Graphics preference low | Pass |
| low home scene stays within the draw and triangle budgets | Pass |
| Graphics preference medium | Pass |
| medium home scene stays within the draw and triangle budgets | Pass |
| Graphics preference auto | Pass |
| auto home scene stays within the draw and triangle budgets | Pass |
| Graphics preference high | Pass |
| high home scene stays within the draw and triangle budgets | Pass |
| Low detail reduces rendered triangles | Pass |
| Automatic detail ignores interruptions, scales down and recovers | Pass |
| Landscape allows movement | Pass |
| Pause blocks movement | Pass |
| Freeze and restore retain the level and position | Pass |
| Repeated river falls reveal the star, short cue and optional explanation | Pass |
| Hints switch suppresses guidance | Pass |
| Matching home camera geometry on both laps | Pass |
| No growth in live geometry and texture counts on repeat visits | Pass |

## Two scene tours

The development tour loads the eleven stages and returns home twice at high detail, one complete camera orbit apart. Counts show single views on the second pass. Geometry and texture columns show live Three.js counts for the first and second passes. A one-pixel read before timing drains the previous frame. Build time measures synchronous scene replacement. First submit includes that work and the next frame. GPU presentation is asynchronous.

| Scene | Stone | Draws | Triangles | Geometries | Textures | Build ms | First submit ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| River | 2 | 24 | 37584 | 24 / 24 | 1 / 1 | 176.7 | 367.1 |
| Wind | 4 | 28 | 46226 | 26 / 26 | 1 / 1 | 353.3 | 797.2 |
| Moth | 4 | 29 | 43112 | 25 / 25 | 1 / 1 | 177.2 | 339.1 |
| Glowing Forest | 2 | 27 | 50870 | 27 / 27 | 1 / 1 | 224.5 | 403.6 |
| Crystal Cave | 2 | 27 | 27864 | 28 / 28 | 1 / 1 | 103.7 | 326.5 |
| Frozen Forest | 4 | 25 | 34571 | 25 / 25 | 1 / 1 | 191.0 | 535.3 |
| Tree of Life | 2 | 25 | 42800 | 26 / 26 | 1 / 1 | 201.7 | 415.9 |
| Still Marsh | 1 | 35 | 40286 | 35 / 35 | 1 / 1 | 82.4 | 447.5 |
| Wind Cliffs | 1 | 31 | 43527 | 31 / 31 | 1 / 1 | 82.1 | 265.0 |
| Echo Cavern | 1 | 31 | 25310 | 30 / 30 | 1 / 1 | 48.9 | 197.0 |
| Dawn Summit | 2 | 26 | 30658 | 26 / 26 | 1 / 1 | 124.2 | 263.8 |
| Home | 0 | 19 | 23146 | 19 / 19 | 1 / 1 | 155.6 | 315.4 |

Chromium reported 9.47 MiB and 9.88 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
