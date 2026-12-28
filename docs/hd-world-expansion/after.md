# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 158.0.8127.0 exposed 9 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 2873.8 ms |
| First scene render submission | 1818.9 ms |
| First pixel readback | 2853.3 ms |
| Sample intervals | 31 |
| Mean frame interval | 58.3 ms |
| Median / p95 frame interval | 24.1 / 372.5 ms |
| Observed submission rate | 17.17 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Median ms | P95 ms | Submissions/s |
| --- | --- | --- | --- | --- | --- |
| River | 2 | 24.3 | 30.2 | 34.7 | 41.20 |
| Wind | 4 | 46.5 | 16.5 | 401.3 | 21.49 |
| Moth | 4 | 510.2 | 298.8 | 1557.4 | 1.96 |
| Glowing Forest | 2 | 260.6 | 317.7 | 689.9 | 3.84 |
| Crystal Cave | 2 | 338.4 | 315.2 | 733.7 | 2.95 |
| Frozen Forest | 4 | 346.2 | 327.5 | 729.8 | 2.89 |
| Tree of Life | 2 | 242.7 | 244.3 | 614.1 | 4.12 |
| Still Marsh | 1 | 290.9 | 286.4 | 938.0 | 3.44 |
| Wind Cliffs | 1 | 384.0 | 372.2 | 949.3 | 2.60 |
| Echo Cavern | 1 | 379.1 | 324.3 | 877.5 | 2.64 |
| Dawn Summit | 2 | 287.8 | 282.6 | 729.8 | 3.47 |
| Rain Gardens | 2 | 412.6 | 285.6 | 1439.6 | 2.42 |
| Amber Conservatory | 3 | 252.1 | 284.8 | 481.5 | 3.97 |
| Moonshadow Observatory | 4 | 295.6 | 265.6 | 706.5 | 3.38 |
| Sea of Memories | 5 | 177.8 | 201.3 | 504.0 | 5.62 |
| Luminous Caverns | 2 | 160.0 | 193.6 | 376.1 | 6.25 |
| Crimson Silk | 2 | 218.0 | 215.3 | 652.8 | 4.59 |
| Astral Ocean | 2 | 204.1 | 221.5 | 458.7 | 4.90 |
| Ember Depths | 2 | 212.8 | 228.0 | 451.8 | 4.70 |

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

Low retains the original 360 targets. Both orientations check canvas coverage and separate on-screen jump and light buttons. The landscape check also verifies movement.

## Quality and lifecycle

| Setting | Detail | Draws | Triangles |
| --- | --- | --- | --- |
| low | 0 | 55 | 77480 |
| medium | 1 | 58 | 94672 |
| auto | 2 | 58 | 103585 |
| ultra | 2 | 58 | 103585 |
| high | 2 | 58 | 103585 |

The automatic quality controller received deterministic samples of 500 ms, 40 ms and 16 ms in sequence. Detail changed from 2 → 2 → 0 → 2. Functional checks after the native sample use controlled frame steps. The river test drives the character off checkpoint 2 repeatedly using the W key.

| Check | Result |
| --- | --- |
| Graphics preference low | Pass |
| low home scene stays within the draw and triangle budgets | Pass |
| Graphics preference medium | Pass |
| medium home scene stays within the draw and triangle budgets | Pass |
| Graphics preference auto | Pass |
| auto home scene stays within the draw and triangle budgets | Pass |
| Graphics preference ultra | Pass |
| ultra home scene stays within the draw and triangle budgets | Pass |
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

The development tour loads the fifteen main stages and four Depths routes and returns home twice at high detail, one complete camera orbit apart. Counts show single views on the second pass. Geometry and texture columns show live Three.js counts for the first and second passes. A one-pixel read before timing drains the previous frame. Build time measures synchronous scene replacement. First submit includes that work and the next frame. GPU presentation is asynchronous.

| Scene | Stone | Draws | Triangles | Geometries | Textures | Build ms | First submit ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| River | 2 | 41 | 41876 | 41 / 41 | 6 / 6 | 542.1 | 922.8 |
| Wind | 4 | 45 | 48475 | 43 / 43 | 6 / 6 | 448.9 | 849.9 |
| Moth | 4 | 44 | 42448 | 40 / 40 | 6 / 6 | 228.2 | 557.1 |
| Glowing Forest | 2 | 43 | 51586 | 43 / 43 | 6 / 6 | 565.5 | 860.7 |
| Crystal Cave | 2 | 45 | 37209 | 46 / 46 | 5 / 5 | 164.5 | 416.1 |
| Frozen Forest | 4 | 39 | 34558 | 39 / 39 | 6 / 6 | 84.7 | 311.1 |
| Tree of Life | 2 | 39 | 44898 | 40 / 40 | 6 / 6 | 345.7 | 721.2 |
| Still Marsh | 1 | 51 | 41756 | 51 / 51 | 6 / 6 | 234.6 | 496.1 |
| Wind Cliffs | 1 | 51 | 45908 | 51 / 51 | 6 / 6 | 98.7 | 338.0 |
| Echo Cavern | 1 | 49 | 33582 | 49 / 49 | 5 / 5 | 108.6 | 359.6 |
| Dawn Summit | 2 | 42 | 32042 | 43 / 43 | 6 / 6 | 122.1 | 358.8 |
| Rain Gardens | 2 | 30 | 44372 | 30 / 30 | 5 / 5 | 92.0 | 277.1 |
| Amber Conservatory | 3 | 41 | 40820 | 38 / 38 | 5 / 5 | 65.9 | 265.7 |
| Moonshadow Observatory | 4 | 30 | 15628 | 30 / 30 | 5 / 5 | 29.8 | 217.7 |
| Sea of Memories | 5 | 31 | 30711 | 31 / 31 | 5 / 5 | 29.7 | 202.8 |
| Luminous Caverns | 2 | 26 | 46374 | 26 / 26 | 4 / 4 | 78.1 | 210.2 |
| Crimson Silk | 2 | 28 | 36662 | 28 / 28 | 4 / 4 | 146.7 | 336.4 |
| Astral Ocean | 2 | 29 | 56534 | 29 / 29 | 4 / 4 | 131.7 | 307.9 |
| Ember Depths | 2 | 31 | 17381 | 31 / 31 | 2 / 2 | 53.0 | 180.5 |
| Home | 0 | 28 | 32503 | 27 / 27 | 3 / 3 | 330.3 | 600.8 |

Chromium reported 11.57 MiB and 12.19 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
