# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 3 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 5704.9 ms |
| First scene render submission | 5610.7 ms |
| First pixel readback | 5659.7 ms |
| Sample intervals | 31 |
| Mean frame interval | 332.8 ms |
| Median / p95 frame interval | 296.4 / 720.0 ms |
| Observed submission rate | 3.01 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Submissions/s |
| --- | --- | --- | --- |
| River | 2 | 284.2 | 3.52 |
| Wind | 4 | 361.4 | 2.77 |
| Moth | 4 | 288.8 | 3.46 |
| Glowing Forest | 2 | 243.8 | 4.10 |
| Crystal Cave | 2 | 308.2 | 3.24 |
| Frozen Forest | 4 | 207.1 | 4.83 |
| Tree of Life | 2 | 323.3 | 3.09 |
| Still Marsh | 1 | 297.4 | 3.36 |
| Wind Cliffs | 1 | 301.2 | 3.32 |
| Echo Cavern | 1 | 272.0 | 3.68 |
| Dawn Summit | 2 | 296.8 | 3.37 |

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
| low | 0 | 52 | 74415 |
| medium | 1 | 55 | 91119 |
| auto | 2 | 54 | 96893 |
| high | 2 | 54 | 96893 |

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
| River | 2 | 39 | 39424 | 39 / 39 | 6 / 6 | 370.8 | 736.3 |
| Wind | 4 | 43 | 46793 | 41 / 41 | 6 / 6 | 306.5 | 735.2 |
| Moth | 4 | 41 | 39924 | 37 / 37 | 6 / 6 | 205.9 | 594.6 |
| Glowing Forest | 2 | 41 | 42405 | 41 / 41 | 6 / 6 | 236.1 | 736.4 |
| Crystal Cave | 2 | 42 | 29394 | 43 / 43 | 5 / 5 | 269.3 | 746.4 |
| Frozen Forest | 4 | 37 | 31668 | 37 / 37 | 6 / 6 | 109.0 | 469.3 |
| Tree of Life | 2 | 37 | 41727 | 38 / 38 | 6 / 6 | 152.9 | 543.7 |
| Still Marsh | 1 | 49 | 38767 | 49 / 49 | 6 / 6 | 107.6 | 519.5 |
| Wind Cliffs | 1 | 48 | 45834 | 48 / 48 | 6 / 6 | 157.3 | 536.4 |
| Echo Cavern | 1 | 46 | 27720 | 45 / 45 | 5 / 5 | 102.3 | 453.1 |
| Dawn Summit | 2 | 41 | 29549 | 41 / 41 | 6 / 6 | 170.3 | 459.5 |
| Home | 0 | 25 | 28747 | 23 / 23 | 3 / 3 | 373.9 | 607.7 |

Chromium reported 10.57 MiB and 11.28 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
