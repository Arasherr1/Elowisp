# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 3 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 2258.8 ms |
| First scene render submission | 2220.3 ms |
| First pixel readback | 2251.0 ms |
| Sample intervals | 24 |
| Mean frame interval | 168.0 ms |
| Median / p95 frame interval | 159.8 / 340.9 ms |
| Observed submission rate | 5.95 FPS |
| Automatic detail during window | 2 |

Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.

## Viewports and controls

| Input | CSS pixels | DPR | Render pixels | Overlay | Result |
| --- | --- | --- | --- | --- | --- |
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
| low | 0 | 46 | 70440 |
| medium | 1 | 46 | 91658 |
| auto | 2 | 45 | 102156 |
| high | 2 | 45 | 102156 |

The automatic quality controller received deterministic samples of 500 ms, 40 ms and 16 ms in sequence. Detail changed from 2 → 2 → 0 → 2. Functional checks after the native sample use controlled frame steps. The river test drives the character off checkpoint 2 repeatedly using the W key.

| Check | Result |
| --- | --- |
| Graphics preference low | Pass |
| Graphics preference medium | Pass |
| Graphics preference auto | Pass |
| Graphics preference high | Pass |
| Low detail reduces rendered triangles | Pass |
| Automatic detail ignores interruptions, scales down and recovers | Pass |
| Landscape allows movement | Pass |
| Pause blocks movement | Pass |
| Freeze and restore retain the level and position | Pass |
| Repeated river falls reveal the star, short cue and optional explanation | Pass |
| Hints switch suppresses guidance | Pass |
| No growth in live geometry and texture counts on repeat visits | Pass |

## Two scene tours

The development tour loads the seven stages and returns home twice at high detail. Counts show single views on the second pass. Geometry and texture columns show live Three.js counts for the first and second passes. Build time measures synchronous scene replacement. First submit includes that work and the next frame. GPU presentation is asynchronous.

| Scene | Stone | Draws | Triangles | Geometries | Textures | Build ms | First submit ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| River | 2 | 24 | 37584 | 24 / 24 | 1 / 1 | 205.3 | 598.8 |
| Wind | 4 | 28 | 46226 | 26 / 26 | 1 / 1 | 116.2 | 549.6 |
| Moth | 4 | 29 | 43112 | 25 / 25 | 1 / 1 | 111.4 | 557.7 |
| Glowing Forest | 2 | 27 | 50870 | 27 / 27 | 1 / 1 | 210.3 | 616.0 |
| Crystal Cave | 2 | 27 | 27864 | 28 / 28 | 1 / 1 | 54.2 | 666.3 |
| Frozen Forest | 4 | 25 | 34571 | 25 / 25 | 1 / 1 | 209.1 | 632.6 |
| Tree of Life | 2 | 25 | 42800 | 26 / 26 | 1 / 1 | 59.2 | 550.3 |
| Home | 0 | 27 | 38264 | 27 / 27 | 1 / 1 | 106.9 | 641.6 |

Chromium reported 8.93 MiB and 9.22 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
