# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 5 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 4678.5 ms |
| First scene render submission | 4560.4 ms |
| First pixel readback | 4656.4 ms |
| Sample intervals | 31 |
| Mean frame interval | 224.4 ms |
| Median / p95 frame interval | 201.9 / 507.0 ms |
| Observed submission rate | 4.46 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Submissions/s |
| --- | --- | --- | --- |
| River | 2 | 163.1 | 6.13 |
| Wind | 4 | 267.7 | 3.74 |
| Moth | 4 | 153.9 | 6.50 |
| Glowing Forest | 2 | 181.4 | 5.51 |
| Crystal Cave | 2 | 155.4 | 6.44 |
| Frozen Forest | 4 | 105.2 | 9.50 |
| Tree of Life | 2 | 137.2 | 7.29 |
| Still Marsh | 1 | 118.0 | 8.47 |
| Wind Cliffs | 1 | 124.9 | 8.00 |
| Echo Cavern | 1 | 162.1 | 6.17 |
| Dawn Summit | 2 | 175.4 | 5.70 |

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
| low | 0 | 52 | 75692 |
| medium | 1 | 54 | 88974 |
| auto | 2 | 54 | 98226 |
| high | 2 | 54 | 98226 |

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
| River | 2 | 30 | 41332 | 30 / 30 | 5 / 5 | 144.6 | 304.4 |
| Wind | 4 | 33 | 46546 | 31 / 31 | 5 / 5 | 219.3 | 539.1 |
| Moth | 4 | 33 | 43730 | 29 / 29 | 5 / 5 | 244.1 | 574.9 |
| Glowing Forest | 2 | 32 | 54516 | 32 / 32 | 5 / 5 | 175.9 | 426.5 |
| Crystal Cave | 2 | 28 | 28335 | 29 / 29 | 4 / 4 | 93.1 | 360.2 |
| Frozen Forest | 4 | 27 | 34122 | 27 / 27 | 5 / 5 | 151.5 | 377.3 |
| Tree of Life | 2 | 31 | 49716 | 32 / 32 | 5 / 5 | 168.0 | 527.9 |
| Still Marsh | 1 | 40 | 42169 | 40 / 40 | 5 / 5 | 104.8 | 384.0 |
| Wind Cliffs | 1 | 35 | 44681 | 35 / 35 | 5 / 5 | 99.8 | 350.7 |
| Echo Cavern | 1 | 32 | 26490 | 31 / 31 | 4 / 4 | 80.4 | 389.5 |
| Dawn Summit | 2 | 29 | 32635 | 29 / 29 | 5 / 5 | 160.0 | 372.4 |
| Home | 0 | 24 | 29097 | 22 / 22 | 3 / 3 | 130.6 | 361.8 |

Chromium reported 9.91 MiB and 10.53 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
