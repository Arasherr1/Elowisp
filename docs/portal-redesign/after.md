# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 5 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 6826.4 ms |
| First scene render submission | 6781.4 ms |
| First pixel readback | 6811.5 ms |
| Sample intervals | 31 |
| Mean frame interval | 298.1 ms |
| Median / p95 frame interval | 260.3 / 856.5 ms |
| Observed submission rate | 3.36 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Submissions/s |
| --- | --- | --- | --- |
| River | 2 | 149.3 | 6.70 |
| Wind | 4 | 263.9 | 3.79 |
| Moth | 4 | 294.1 | 3.40 |
| Glowing Forest | 2 | 319.8 | 3.13 |
| Crystal Cave | 2 | 191.9 | 5.21 |
| Frozen Forest | 4 | 210.7 | 4.75 |
| Tree of Life | 2 | 236.2 | 4.23 |
| Still Marsh | 1 | 148.0 | 6.76 |
| Wind Cliffs | 1 | 230.4 | 4.34 |
| Echo Cavern | 1 | 238.5 | 4.19 |
| Dawn Summit | 2 | 248.5 | 4.02 |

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
| low | 0 | 52 | 75600 |
| medium | 1 | 54 | 89653 |
| auto | 2 | 54 | 98270 |
| high | 2 | 54 | 98270 |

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
| River | 2 | 38 | 40148 | 38 / 38 | 6 / 6 | 357.6 | 1161.2 |
| Wind | 4 | 42 | 47199 | 40 / 40 | 6 / 6 | 247.4 | 725.0 |
| Moth | 4 | 41 | 40312 | 37 / 37 | 6 / 6 | 121.2 | 602.1 |
| Glowing Forest | 2 | 40 | 43950 | 40 / 40 | 6 / 6 | 420.7 | 1116.7 |
| Crystal Cave | 2 | 41 | 30431 | 42 / 42 | 5 / 5 | 208.7 | 622.1 |
| Frozen Forest | 4 | 36 | 31118 | 36 / 36 | 6 / 6 | 126.9 | 642.8 |
| Tree of Life | 2 | 36 | 42550 | 37 / 37 | 6 / 6 | 160.0 | 746.5 |
| Still Marsh | 1 | 48 | 39628 | 48 / 48 | 6 / 6 | 221.3 | 916.0 |
| Wind Cliffs | 1 | 48 | 44896 | 48 / 48 | 6 / 6 | 80.3 | 681.5 |
| Echo Cavern | 1 | 45 | 28961 | 45 / 45 | 5 / 5 | 504.5 | 1594.0 |
| Dawn Summit | 2 | 39 | 30122 | 40 / 40 | 6 / 6 | 116.4 | 518.2 |
| Home | 0 | 25 | 28803 | 23 / 23 | 3 / 3 | 275.5 | 749.9 |

Chromium reported 11.07 MiB and 11.74 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
