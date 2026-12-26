# Elowisp browser diagnostics

Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.

## Native frame sample

Headless Chromium 156.0.8078.79 exposed 5 logical cores. WebGL reported ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.

| Metric | Measurement |
| --- | --- |
| Window load event | 4643.5 ms |
| First scene render submission | 4549.3 ms |
| First pixel readback | 4618.5 ms |
| Sample intervals | 21 |
| Mean frame interval | 215.8 ms |
| Median / p95 frame interval | 185.0 / 492.4 ms |
| Observed submission rate | 4.63 FPS |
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
| Touch | 844×390 | 2 | 338×156 | Rotate | Pass |
| Touch | 360×640 | 2 | 360×640 | Play | Pass |

The portrait checks verify canvas coverage and separate on-screen jump and light buttons. The landscape check verifies the rotation overlay and stopped movement.

## Quality and lifecycle

| Setting | Detail | Draws | Triangles |
| --- | --- | --- | --- |
| low | 0 | 45 | 70167 |
| medium | 1 | 45 | 107296 |
| auto | 2 | 45 | 118566 |
| high | 2 | 45 | 118566 |

The automatic quality controller received deterministic samples of 500 ms, 40 ms and 16 ms in sequence. Detail changed from 2 → 2 → 0 → 2. Functional checks after the native sample use controlled frame steps. The river test drives the character off checkpoint 2 repeatedly using the W key.

| Check | Result |
| --- | --- |
| Graphics preference low | Pass |
| Graphics preference medium | Pass |
| Graphics preference auto | Pass |
| Graphics preference high | Pass |
| Low detail reduces rendered triangles | Pass |
| Automatic detail ignores interruptions, scales down and recovers | Pass |
| Landscape blocks movement | Pass |
| Pause blocks movement | Pass |
| Freeze and restore retain the level and position | Pass |
| Repeated river falls reveal the star, short cue and optional explanation | Pass |
| Hints switch suppresses guidance | Pass |
| No growth in live geometry and texture counts on repeat visits | Pass |

## Two scene tours

The development tour loads the seven stages and returns home twice at high detail. Counts show single views on the second pass. Geometry and texture columns show live Three.js counts for the first and second passes. Build time measures synchronous scene replacement. First submit includes that work and the next frame. GPU presentation is asynchronous.

| Scene | Stone | Draws | Triangles | Geometries | Textures | Build ms | First submit ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| River | 2 | 24 | 42296 | 24 / 24 | 0 / 0 | 366.0 | 1119.6 |
| Wind | 4 | 27 | 52065 | 25 / 25 | 0 / 0 | 249.4 | 954.1 |
| Moth | 4 | 29 | 50621 | 25 / 25 | 0 / 0 | 455.0 | 1724.4 |
| Glowing Forest | 2 | 27 | 58356 | 27 / 27 | 0 / 0 | 474.4 | 1084.9 |
| Crystal Cave | 2 | 27 | 32427 | 28 / 28 | 0 / 0 | 137.4 | 1294.8 |
| Frozen Forest | 4 | 25 | 41300 | 25 / 25 | 0 / 0 | 115.3 | 1430.2 |
| Tree of Life | 2 | 25 | 49847 | 26 / 26 | 0 / 0 | 474.8 | 1622.7 |
| Home | 0 | 26 | 59445 | 26 / 26 | 0 / 0 | 598.7 | 1703.8 |

Chromium reported 8.54 MiB and 8.76 MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.

All scripted checks passed.
