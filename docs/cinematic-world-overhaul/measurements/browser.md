# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ ../diagnostics.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 5 logical cores. WebGL reported ANGLE (Mesa, llvmpipe (LLVM 19.1.7 256 bits), OpenGL ES 3.2). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 13755.4 ms |
| First scene render submission | 13574.8 ms |
| First pixel readback | 13715.2 ms |
| Sample intervals | 31 |
| Mean frame interval | 543.4 ms |
| Median / p95 frame interval | 370.8 / 942.1 ms |
| Observed submission rate | 1.84 FPS |
| Automatic detail during window | 2, 1 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Stage samples

For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.

| Stage | Stone | Mean interval (ms) | Median ms | P95 ms | Submissions/s |
| --- | --- | --- | --- | --- | --- |
| River | 2 | 239.4 | 223.2 | 391.9 | 4.18 |
| Wind | 4 | 305.5 | 264.9 | 675.3 | 3.27 |
| Moth | 4 | 328.5 | 323.7 | 527.1 | 3.04 |
| Glowing Forest | 2 | 254.0 | 242.8 | 398.2 | 3.94 |
| Crystal Cave | 2 | 230.6 | 244.9 | 466.6 | 4.34 |
| Frozen Forest | 4 | 300.0 | 171.0 | 765.4 | 3.33 |
| Tree of Life | 2 | 123.0 | 115.6 | 210.6 | 8.13 |
| Still Marsh | 1 | 160.3 | 155.1 | 217.1 | 6.24 |
| Wind Cliffs | 1 | 172.7 | 183.4 | 255.7 | 5.79 |
| Echo Cavern | 1 | 288.0 | 226.7 | 843.1 | 3.47 |
| Dawn Summit | 2 | 217.1 | 207.6 | 409.7 | 4.61 |
| Rain Gardens | 2 | 218.3 | 214.8 | 453.3 | 4.58 |
| Amber Conservatory | 3 | 154.9 | 113.4 | 511.6 | 6.46 |
| Moonshadow Observatory | 4 | 153.2 | 131.6 | 467.8 | 6.53 |
| Sea of Memories | 5 | 158.4 | 153.0 | 280.9 | 6.31 |
| Luminous Caverns | 2 | 207.3 | 186.6 | 412.6 | 4.82 |
| Crimson Silk | 2 | 221.9 | 196.6 | 614.6 | 4.51 |
| Astral Ocean | 2 | 271.4 | 207.2 | 996.9 | 3.68 |
| Ember Depths | 2 | 153.8 | 154.9 | 240.8 | 6.50 |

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
| low | 0 | 56 | 77508 |
| medium | 1 | 58 | 91871 |
| auto | 2 | 58 | 100790 |
| ultra | 2 | 58 | 100800 |
| high | 2 | 58 | 100790 |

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
| River | 2 | 42 | 42070 | 42 / 42 | 8 / 8 | 371.3 | 690.5 |
| Wind | 4 | 46 | 48697 | 44 / 44 | 8 / 8 | 192.9 | 859.3 |
| Moth | 4 | 45 | 42652 | 41 / 41 | 8 / 8 | 438.7 | 1412.3 |
| Glowing Forest | 2 | 44 | 51874 | 44 / 44 | 8 / 8 | 563.9 | 1171.0 |
| Crystal Cave | 2 | 46 | 37537 | 47 / 47 | 7 / 7 | 239.4 | 676.5 |
| Frozen Forest | 4 | 40 | 34910 | 40 / 40 | 8 / 8 | 251.4 | 687.2 |
| Tree of Life | 2 | 40 | 45216 | 41 / 41 | 8 / 8 | 125.5 | 804.0 |
| Still Marsh | 1 | 52 | 41912 | 52 / 52 | 8 / 8 | 289.9 | 780.9 |
| Wind Cliffs | 1 | 52 | 46086 | 52 / 52 | 8 / 8 | 419.4 | 804.9 |
| Echo Cavern | 1 | 50 | 33800 | 50 / 50 | 7 / 7 | 176.1 | 782.8 |
| Dawn Summit | 2 | 43 | 32228 | 44 / 44 | 8 / 8 | 169.8 | 648.5 |
| Rain Gardens | 2 | 38 | 57551 | 38 / 38 | 7 / 7 | 227.6 | 526.8 |
| Amber Conservatory | 3 | 46 | 52432 | 43 / 43 | 7 / 7 | 225.9 | 907.8 |
| Moonshadow Observatory | 4 | 34 | 19087 | 34 / 34 | 7 / 7 | 233.4 | 696.9 |
| Sea of Memories | 5 | 39 | 42031 | 39 / 39 | 7 / 7 | 291.9 | 845.4 |
| Luminous Caverns | 2 | 30 | 58750 | 30 / 30 | 7 / 7 | 347.0 | 862.7 |
| Crimson Silk | 2 | 28 | 46853 | 28 / 28 | 6 / 6 | 183.9 | 668.3 |
| Astral Ocean | 2 | 32 | 42102 | 32 / 32 | 7 / 7 | 211.6 | 436.9 |
| Ember Depths | 2 | 31 | 47429 | 31 / 31 | 7 / 7 | 229.4 | 889.0 |
| Home | 0 | 29 | 44823 | 28 / 28 | 4 / 4 | 916.4 | 1489.0 |

Chromium reported 16.08 MiB and 16.73 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
