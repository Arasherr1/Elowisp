# HD measurements

The [baseline](before.md) and [updated diagnostic](after.md) use Chromium 158.0.8127.0, SwiftShader, Vite, a 360 × 640 CSS touch viewport and DPR 2. In the opening native measurement the effective initial raster increases from 360 × 640 to 720 × 1280. The bench uses the same orbit and camera setup. The cloud executor restarted between measurements. Hardware scheduling is uncontrolled. The figures compare the delivered defaults and include differences in scene complexity, startup and raster cost.

| Measurement | Baseline | Updated |
| --- | ---: | ---: |
| Submission interval, mean | 26.9 ms | 58.3 ms |
| Median | 16.6 ms | 24.1 ms |
| P95 | 110.0 ms | 372.5 ms |
| Observed submissions per second | 37.15 | 17.17 |
| First render submission from navigation | 1328.2 ms | 1818.9 ms |
| First synchronous pixel readback | 1913.2 ms | 2853.3 ms |
| JS heap after tour 1 / 2 | 10.72 / 11.46 MiB | 11.57 / 12.19 MiB |
| Production dist | 975,384 B | 1,023,399 B |
| Largest file, Three.js | 508,649 B | 508,649 B |
| Cold title response bodies, encoded | 305,880 B | 324,031 B |
| Cold title transfer including browser-reported overhead | 307,080 B | 325,231 B |
| Cold title decoded | 959,538 B | 1,007,553 B |

The 31 native home intervals exclude warm-up and manual stepping. Each route has 13 idle native intervals. Short P95 samples are sensitive to compilation and host load. Synchronous readback is a first-pixel proxy. CPU-side scene creation and first submission include different work and are reported separately. No hardware GPU timer or scan-out measurement was available. The previous eleven stages and the four earlier outer routes retain their original sample positions. The updated diagnostic includes four more scenes on each lap.

| Depths stone 2 | Calls | Triangles | Build / first submit, ms | Mean / median / P95 interval, ms |
| --- | ---: | ---: | ---: | ---: |
| Luminous Caverns | 26 | 46374 | 78.1 / 210.2 | 160.0 / 193.6 / 376.1 |
| Crimson Silk | 28 | 36662 | 146.7 / 336.4 | 218.0 / 215.3 / 652.8 |
| Astral Ocean | 29 | 56534 | 131.7 / 307.9 | 204.1 / 221.5 / 458.7 |
| Ember Depths | 31 | 17381 | 53.0 / 180.5 | 212.8 / 228.0 / 451.8 |

The [scene storage table](buffers.md) counts typed arrays and CPU texture payloads even when culled. Repeated visits produced no additional live geometries or textures at matched camera positions. The small heap change warrants a longer device soak. The timing snapshot preceded the last pressure-controller refinement and the travelling bell. The full asset and screenshot checks include those refinements. No additional assets are streamed during traversal.

The file and transfer rows include the final change to the PUT deadline. The cold title test runs both production directories through local Vite preview. It reads navigation and resource timing at first canvas submission. HTML, CSS and both application chunks account for this sample. The dist figure additionally includes the existing icons and manifest. The original large-chunk warning remains. There are no new runtime dependencies.

## Interpretation

Four times the raster area at High was expensive for software rendering. The 60 Hz simulation target does not establish 60 FPS. Test sustained interaction and thermal behaviour on phones before treating High as validated on any hardware class. Auto reduces decorative geometry before reducing density. Check Low first on software renderers. Use the [reproduction instructions](reproduction.md) to measure a target device or compare another build.
