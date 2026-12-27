# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 5 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 4986.1 ms |
| First scene render submission | 4734.2 ms |
| First pixel readback | 4967.7 ms |
| Sample intervals | 31 |
| Mean frame interval | 313.5 ms |
| Median / p95 frame interval | 239.3 / 926.1 ms |
| Observed submission rate | 3.19 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Submissions/s |
| --- | --- | --- | --- |
| River | 2 | 103.5 | 9.66 |
| Wind | 4 | 269.3 | 3.71 |
| Moth | 4 | 212.0 | 4.72 |
| Glowing Forest | 2 | 172.1 | 5.81 |
| Crystal Cave | 2 | 180.5 | 5.54 |
| Frozen Forest | 4 | 239.3 | 4.18 |
| Tree of Life | 2 | 253.0 | 3.95 |
| Still Marsh | 1 | 151.8 | 6.59 |
| Wind Cliffs | 1 | 195.1 | 5.13 |
| Echo Cavern | 1 | 235.0 | 4.25 |
| Dawn Summit | 2 | 195.8 | 5.11 |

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
| low | 0 | 52 | 77207 |
| medium | 1 | 54 | 90489 |
| auto | 2 | 54 | 99741 |
| high | 2 | 54 | 99741 |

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
| River | 2 | 39 | 48232 | 39 / 39 | 6 / 6 | 239.1 | 544.1 |
| Wind | 4 | 43 | 50225 | 41 / 41 | 6 / 6 | 257.8 | 731.4 |
| Moth | 4 | 43 | 49731 | 39 / 39 | 6 / 6 | 558.4 | 1745.2 |
| Glowing Forest | 2 | 43 | 64264 | 43 / 43 | 6 / 6 | 536.6 | 1177.1 |
| Crystal Cave | 2 | 41 | 36514 | 42 / 42 | 5 / 5 | 176.5 | 594.4 |
| Frozen Forest | 4 | 36 | 38190 | 36 / 36 | 6 / 6 | 197.2 | 903.6 |
| Tree of Life | 2 | 38 | 53886 | 39 / 39 | 6 / 6 | 749.7 | 2042.6 |
| Still Marsh | 1 | 50 | 51904 | 50 / 50 | 6 / 6 | 208.9 | 1027.6 |
| Wind Cliffs | 1 | 49 | 52200 | 49 / 49 | 6 / 6 | 138.5 | 618.8 |
| Echo Cavern | 1 | 45 | 36012 | 45 / 45 | 5 / 5 | 132.1 | 519.5 |
| Dawn Summit | 2 | 40 | 38215 | 41 / 41 | 6 / 6 | 106.0 | 490.2 |
| Home | 0 | 24 | 29229 | 22 / 22 | 3 / 3 | 197.0 | 612.9 |

Chromium reported 10.76 MiB and 11.39 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
