# Rendering budget and cost

## Draw counts in the gallery

Each column reports a separate maximum across both orientations and all four manual tiers. All frames had zero WebGL errors. The [ledger](gallery/measurements.csv) includes requested checkpoint, physical buffer, calls, triangles, geometries, textures, points and programs for both revisions. A geometry or texture here counts an uploaded Three.js resource. Neither counter measures bytes. Program counts can depend on scene order.

| Scene | Calls before → after | Triangles before → after | Geometries after | Textures after |
| --- | ---: | ---: | ---: | ---: |
| Restored home | 67 → 68 | 123,129 → 123,251 | 61 | 5 |
| Luminous Caverns | 30 → 34 | 48,707 → 65,562 | 34 | 7 |
| Crimson Silk | 30 → 33 | 36,022 → 51,946 | 33 | 6 |
| Astral Ocean | 39 → 41 | 33,617 → 51,225 | 41 | 7 |
| Ember Depths | 39 → 39 | 68,559 → 68,559 | 39 | 8 |
| Rain Gardens | 48 → 54 | 60,162 → 68,956 | 54 | 7 |
| Amber Conservatory | 63 → 78 | 62,903 → 87,344 | 74 | 7 |
| Moonshadow Observatory | 47 → 54 | 26,835 → 32,450 | 54 | 7 |
| Sea of Memories | 41 → 53 | 39,787 → 58,420 | 52 | 8 |

The restored forest has the largest triangle count. Amber's open crown adds small dense clusters. The independent [profile matrix](measurements/matrix.json) covers different views and both reduction switches, including real context restoration. Keep the local guardrails of 100 draws and 150,000 triangles per view. The [portal ledger](measurements/portals.json) walks the two outer banks.

## Native frame intervals

These numbers describe **headless CPU rendering** in the development build. Competing browser work changed the load across stages and between runs. The figures document stalls. Different host loads preclude a reliable speed ranking. The 30 and 60 FPS phone goals still need hardware data.

[Before](measurements/before-bench.json) and [after](measurements/after-bench.json) used Chromium 156 with SwiftShader. Run `node scripts/luminous-bench.mjs http://127.0.0.1:5173/ ../sample.json revision` with CHROMIUM_PATH set. Each run used the first stone at High, CSS 360 × 800 and DPR 2, measured 720 × 1600. Each row covers 24 native animation frame intervals after six warmups. The second visits in the JSON sample resource use.

| Scene | Mean before → after, ms | Median before → after, ms | P95 before → after, ms | Worst before → after, ms |
| --- | ---: | ---: | ---: | ---: |
| Luminous Caverns | 679.1 → 873.2 | 580.2 → 801.0 | 1488.2 → 1717.8 | 1746.9 → 1874.6 |
| Crimson Silk | 355.3 → 915.8 | 317.8 → 807.5 | 646.8 → 2202.9 | 679.6 → 2283.0 |
| Astral Ocean | 469.0 → 699.6 | 328.0 → 558.0 | 1270.8 → 1596.7 | 1551.4 → 1987.3 |
| Ember Depths | 1013.0 → 824.1 | 781.5 → 686.3 | 2805.7 → 1516.3 | 2894.9 → 1758.0 |
| Rain Gardens | 404.5 → 971.7 | 379.5 → 786.4 | 675.6 → 1847.4 | 843.7 → 3332.8 |
| Amber Conservatory | 377.7 → 802.9 | 360.1 → 738.5 | 740.4 → 1221.7 | 768.4 → 1754.2 |
| Moonshadow Observatory | 272.4 → 414.3 | 222.6 → 343.1 | 597.8 → 1167.3 | 877.2 → 1180.1 |
| Sea of Memories | 571.0 → 590.0 | 462.2 → 498.5 | 1053.4 → 1171.2 | 1750.0 → 1377.4 |

The separate [llvmpipe diagnostic](measurements/browser.md) sampled the active home and 19 routes, checked nine layouts and made two complete scene tours. Geometry and texture counts matched across laps. Heap after forced collection was 16.08 then 16.73 MiB. This is insufficient for a long-session memory claim. Browser submissions are asynchronous.

## Synchronized software comparison

[Paired samples](measurements/paired.json) were collected separately, after the capture and frame sampling browsers finished. On the same headless llvmpipe driver, alternate the order of the two revisions. Hold 360 × 640 CSS at DPR 2. At each budget submit three warmups followed by eight timed steps at the same simulated cadence. Include a blocking one-pixel read each time. This compares cost with the command queue drained. It deliberately prevents normal GPU overlap. These values cannot be converted to gameplay FPS.

```sh
node scripts/cinematic-cost.mjs http://localhost:5174/ http://127.0.0.1:5173/ ../paired.json
```

| Scene | Low mean before → after, ms | High mean before → after, ms | High worst after, ms |
| --- | ---: | ---: | ---: |
| Restored home | 57.4 → 63.2 | 115.1 → 151.9 | 244.1 |
| Luminous Caverns | 20.7 → 39.1 | 55.1 → 85.3 | 127.8 |
| Crimson Silk | 18.9 → 46.5 | 52.0 → 93.0 | 135.7 |
| Astral Ocean | 19.0 → 23.9 | 59.4 → 77.9 | 107.9 |
| Ember Depths | 49.9 → 33.3 | 64.7 → 54.6 | 58.2 |
| Rain Gardens | 33.2 → 28.6 | 101.7 → 82.2 | 114.7 |
| Amber Conservatory | 22.0 → 25.1 | 63.1 → 89.8 | 113.3 |
| Moonshadow Observatory | 12.4 → 14.6 | 52.2 → 59.6 | 78.3 |
| Sea of Memories | 12.6 → 19.4 | 62.3 → 57.5 | 65.1 |

### Where to investigate first

The additional art has a measurable cost. At High the synchronized mean rose in six of nine locations. The largest increases were Silk, the restored forest and Caverns. One 166.4 ms Low Silk step also affected its eight-sample average. The unchanged Ember chamber varied between runs, which illustrates the noise in a small CPU sample. On a phone, measure thin geometry coverage and overlapping wet or illuminated surfaces there before raising any presets. In Amber compare a closed roof against the full crown. In Rain inspect high overdraw at the last collector. No hardware frame target is signed off.

## Build and practical limits

The production build produced 1,257,927 static bytes over 9 files. The largest JavaScript asset was 710,337 bytes (304.21 kB gzip). Three was 509.09 kB (129.00 kB gzip). Both exceed the Vite 500 kB chunk advisory. The local compliance harness measured 35,243 bundled Worker bytes. The evidence gallery, offline reader and Python utilities stay outside dist. Local projections cannot confirm account quotas or production traffic.

The shared ink path samples once on lighter tiers and adds a weathering lookup above Medium. Instanced cutouts and indexed rain keep submissions down but the extra pixels still cost time. Check shader compilation, long-session memory, small triangle coverage and thermal behavior in the [device pass](known-limitations.md).
