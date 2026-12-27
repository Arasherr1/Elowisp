# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 5 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 3106.1 ms |
| First scene render submission | 3004.8 ms |
| First pixel readback | 3051.5 ms |
| Sample intervals | 31 |
| Mean frame interval | 294.4 ms |
| Median / p95 frame interval | 267.2 / 711.7 ms |
| Observed submission rate | 3.40 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Submissions/s |
| --- | --- | --- | --- |
| River | 2 | 88.4 | 11.32 |
| Wind | 4 | 358.6 | 2.79 |
| Moth | 4 | 193.6 | 5.17 |
| Glowing Forest | 2 | 221.3 | 4.52 |
| Crystal Cave | 2 | 118.8 | 8.41 |
| Frozen Forest | 4 | 213.3 | 4.69 |
| Tree of Life | 2 | 213.0 | 4.69 |
| Still Marsh | 1 | 161.4 | 6.20 |
| Wind Cliffs | 1 | 162.8 | 6.14 |
| Echo Cavern | 1 | 157.9 | 6.33 |
| Dawn Summit | 2 | 228.2 | 4.38 |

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
| low | 0 | 52 | 75930 |
| medium | 1 | 55 | 92634 |
| auto | 2 | 54 | 98408 |
| high | 2 | 54 | 98408 |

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
| River | 2 | 38 | 40148 | 38 / 38 | 6 / 6 | 325.4 | 796.9 |
| Wind | 4 | 42 | 47199 | 40 / 40 | 6 / 6 | 268.0 | 1017.6 |
| Moth | 4 | 41 | 40312 | 37 / 37 | 6 / 6 | 153.6 | 522.8 |
| Glowing Forest | 2 | 40 | 43950 | 40 / 40 | 6 / 6 | 132.6 | 529.5 |
| Crystal Cave | 2 | 41 | 30431 | 42 / 42 | 5 / 5 | 147.5 | 546.3 |
| Frozen Forest | 4 | 36 | 31118 | 36 / 36 | 6 / 6 | 124.7 | 616.6 |
| Tree of Life | 2 | 36 | 42550 | 37 / 37 | 6 / 6 | 207.1 | 1011.5 |
| Still Marsh | 1 | 48 | 39628 | 48 / 48 | 6 / 6 | 132.4 | 820.4 |
| Wind Cliffs | 1 | 48 | 44896 | 48 / 48 | 6 / 6 | 180.5 | 840.4 |
| Echo Cavern | 1 | 45 | 28961 | 45 / 45 | 5 / 5 | 108.8 | 530.4 |
| Dawn Summit | 2 | 39 | 30122 | 40 / 40 | 6 / 6 | 140.2 | 435.6 |
| Home | 0 | 25 | 28879 | 23 / 23 | 3 / 3 | 217.4 | 546.9 |

Chromium reported 10.94 MiB and 11.57 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
