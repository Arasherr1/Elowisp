# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 3 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 2600.5 ms |
| First scene render submission | 2565.0 ms |
| First pixel readback | 2587.5 ms |
| Sample intervals | 31 |
| Mean frame interval | 167.1 ms |
| Median / p95 frame interval | 166.7 / 296.3 ms |
| Observed submission rate | 5.99 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Submissions/s |
| --- | --- | --- | --- |
| River | 2 | 145.1 | 6.89 |
| Wind | 4 | 205.5 | 4.87 |
| Moth | 4 | 195.3 | 5.12 |
| Glowing Forest | 2 | 187.5 | 5.33 |
| Crystal Cave | 2 | 143.6 | 6.96 |
| Frozen Forest | 4 | 148.0 | 6.76 |
| Tree of Life | 2 | 177.7 | 5.63 |
| Still Marsh | 1 | 159.1 | 6.29 |
| Wind Cliffs | 1 | 152.6 | 6.55 |
| Echo Cavern | 1 | 148.0 | 6.76 |
| Dawn Summit | 2 | 146.4 | 6.83 |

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
| River | 2 | 40 | 47508 | 40 / 40 | 6 / 6 | 171.8 | 396.4 |
| Wind | 4 | 44 | 49819 | 42 / 42 | 6 / 6 | 119.1 | 409.3 |
| Moth | 4 | 43 | 49343 | 39 / 39 | 6 / 6 | 167.5 | 389.4 |
| Glowing Forest | 2 | 44 | 62575 | 44 / 44 | 6 / 6 | 130.3 | 374.9 |
| Crystal Cave | 2 | 42 | 35477 | 43 / 43 | 5 / 5 | 73.0 | 262.6 |
| Frozen Forest | 4 | 37 | 38740 | 37 / 37 | 6 / 6 | 90.7 | 399.7 |
| Tree of Life | 2 | 39 | 53021 | 40 / 40 | 6 / 6 | 385.1 | 1887.2 |
| Still Marsh | 1 | 51 | 51043 | 51 / 51 | 6 / 6 | 182.7 | 603.0 |
| Wind Cliffs | 1 | 49 | 52310 | 49 / 49 | 6 / 6 | 88.1 | 389.2 |
| Echo Cavern | 1 | 46 | 34771 | 45 / 45 | 5 / 5 | 172.3 | 421.6 |
| Dawn Summit | 2 | 42 | 37642 | 42 / 42 | 6 / 6 | 185.5 | 471.9 |
| Home | 0 | 24 | 29097 | 22 / 22 | 3 / 3 | 233.9 | 710.0 |

Chromium reported 10.39 MiB and 11.05 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
