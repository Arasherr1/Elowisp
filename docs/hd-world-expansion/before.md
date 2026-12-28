# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 158.0.8127.0 exposed 9 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 1937.6 ms |
| First scene render submission | 1328.2 ms |
| First pixel readback | 1913.2 ms |
| Sample intervals | 31 |
| Mean frame interval | 26.9 ms |
| Median / p95 frame interval | 16.6 / 110.0 ms |
| Observed submission rate | 37.15 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Submissions/s |
| --- | --- | --- | --- |
| River | 2 | 16.6 | 60.13 |
| Wind | 4 | 16.8 | 59.36 |
| Moth | 4 | 92.7 | 10.79 |
| Glowing Forest | 2 | 100.7 | 9.93 |
| Crystal Cave | 2 | 73.0 | 13.69 |
| Frozen Forest | 4 | 74.5 | 13.42 |
| Tree of Life | 2 | 46.9 | 21.32 |
| Still Marsh | 1 | 93.4 | 10.70 |
| Wind Cliffs | 1 | 115.3 | 8.67 |
| Echo Cavern | 1 | 92.8 | 10.78 |
| Dawn Summit | 2 | 52.9 | 18.90 |
| Rain Gardens | 2 | 53.0 | 18.86 |
| Amber Conservatory | 3 | 67.2 | 14.88 |
| Moonshadow Observatory | 4 | 101.8 | 9.82 |
| Sea of Memories | 5 | 48.7 | 20.52 |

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
| medium | 1 | 55 | 92496 |
| auto | 2 | 55 | 101113 |
| high | 2 | 55 | 101113 |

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

The development tour loads the fifteen stages and returns home twice at high detail, one complete camera orbit apart. Counts show single views on the second pass. Geometry and texture columns show live Three.js counts for the first and second passes. A one-pixel read before timing drains the previous frame. Build time measures synchronous scene replacement. First submit includes that work and the next frame. GPU presentation is asynchronous.

| Scene | Stone | Draws | Triangles | Geometries | Textures | Build ms | First submit ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| River | 2 | 38 | 40148 | 38 / 38 | 6 / 6 | 212.0 | 1179.3 |
| Wind | 4 | 42 | 47199 | 40 / 40 | 6 / 6 | 108.7 | 386.3 |
| Moth | 4 | 41 | 40312 | 37 / 37 | 6 / 6 | 79.2 | 335.8 |
| Glowing Forest | 2 | 40 | 43950 | 40 / 40 | 6 / 6 | 205.4 | 436.2 |
| Crystal Cave | 2 | 42 | 34969 | 43 / 43 | 5 / 5 | 74.7 | 341.9 |
| Frozen Forest | 4 | 36 | 31118 | 36 / 36 | 6 / 6 | 77.8 | 336.1 |
| Tree of Life | 2 | 36 | 42550 | 37 / 37 | 6 / 6 | 107.1 | 423.1 |
| Still Marsh | 1 | 48 | 39628 | 48 / 48 | 6 / 6 | 80.2 | 431.7 |
| Wind Cliffs | 1 | 48 | 44896 | 48 / 48 | 6 / 6 | 70.6 | 321.9 |
| Echo Cavern | 1 | 46 | 32094 | 46 / 46 | 5 / 5 | 100.2 | 383.5 |
| Dawn Summit | 2 | 39 | 30122 | 40 / 40 | 6 / 6 | 70.3 | 290.4 |
| Rain Gardens | 2 | 30 | 44372 | 30 / 30 | 5 / 5 | 65.7 | 283.5 |
| Amber Conservatory | 3 | 41 | 40820 | 38 / 38 | 5 / 5 | 88.8 | 320.8 |
| Moonshadow Observatory | 4 | 30 | 15628 | 30 / 30 | 5 / 5 | 75.7 | 335.6 |
| Sea of Memories | 5 | 31 | 30711 | 31 / 31 | 5 / 5 | 44.8 | 245.5 |
| Home | 0 | 24 | 25588 | 23 / 23 | 3 / 3 | 153.9 | 372.3 |

Chromium reported 10.72 MiB and 11.46 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
