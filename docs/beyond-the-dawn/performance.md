# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 5 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 1612.6 ms |
| First scene render submission | 1584.7 ms |
| First pixel readback | 1601.5 ms |
| Sample intervals | 31 |
| Mean frame interval | 74.1 ms |
| Median / p95 frame interval | 70.0 / 157.6 ms |
| Observed submission rate | 13.50 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Submissions/s |
| --- | --- | --- | --- |
| River | 2 | 53.9 | 18.54 |
| Wind | 4 | 103.9 | 9.62 |
| Moth | 4 | 88.8 | 11.27 |
| Glowing Forest | 2 | 96.8 | 10.33 |
| Crystal Cave | 2 | 82.4 | 12.13 |
| Frozen Forest | 4 | 74.1 | 13.50 |
| Tree of Life | 2 | 79.2 | 12.62 |
| Still Marsh | 1 | 89.4 | 11.19 |
| Wind Cliffs | 1 | 86.9 | 11.50 |
| Echo Cavern | 1 | 82.8 | 12.07 |
| Dawn Summit | 2 | 93.1 | 10.74 |
| Rain Gardens | 2 | 97.0 | 10.31 |
| Amber Conservatory | 3 | 77.7 | 12.86 |
| Moonshadow Observatory | 4 | 57.3 | 17.46 |
| Sea of Memories | 5 | 65.1 | 15.36 |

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
| River | 2 | 38 | 40148 | 38 / 38 | 6 / 6 | 121.6 | 315.3 |
| Wind | 4 | 42 | 47199 | 40 / 40 | 6 / 6 | 63.7 | 280.6 |
| Moth | 4 | 41 | 40312 | 37 / 37 | 6 / 6 | 63.9 | 311.6 |
| Glowing Forest | 2 | 40 | 43950 | 40 / 40 | 6 / 6 | 74.3 | 276.9 |
| Crystal Cave | 2 | 42 | 34969 | 43 / 43 | 5 / 5 | 101.7 | 337.5 |
| Frozen Forest | 4 | 36 | 31118 | 36 / 36 | 6 / 6 | 129.2 | 311.2 |
| Tree of Life | 2 | 36 | 42550 | 37 / 37 | 6 / 6 | 75.1 | 296.2 |
| Still Marsh | 1 | 48 | 39628 | 48 / 48 | 6 / 6 | 51.3 | 281.5 |
| Wind Cliffs | 1 | 48 | 44896 | 48 / 48 | 6 / 6 | 42.2 | 242.0 |
| Echo Cavern | 1 | 46 | 32094 | 46 / 46 | 5 / 5 | 54.4 | 268.6 |
| Dawn Summit | 2 | 39 | 30122 | 40 / 40 | 6 / 6 | 50.7 | 242.9 |
| Rain Gardens | 2 | 30 | 44372 | 30 / 30 | 5 / 5 | 41.5 | 223.1 |
| Amber Conservatory | 3 | 41 | 40820 | 38 / 38 | 5 / 5 | 53.8 | 276.6 |
| Moonshadow Observatory | 4 | 30 | 15628 | 30 / 30 | 5 / 5 | 34.9 | 192.1 |
| Sea of Memories | 5 | 31 | 30711 | 31 / 31 | 5 / 5 | 31.8 | 180.7 |
| Home | 0 | 28 | 32503 | 27 / 27 | 3 / 3 | 103.1 | 272.4 |

Chromium reported 12.44 MiB and 13.19 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
