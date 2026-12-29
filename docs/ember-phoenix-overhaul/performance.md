# Rendering measurements

Chromium 156 in Playwright used ANGLE Vulkan SwiftShader on a shared Linux cloud CPU. There was no physical phone or hardware GPU. These timings include the software renderer, browser scheduling and host contention. They cannot establish 30 or 60 FPS on a device.

## Draw and storage costs

The [190 samples](frames.csv) contain 66 original and 124 remastered captures. The object counts are renderer counters for the last frame. Program counts are resident programs at that point. Columns in the following table are independent maxima across both orientations. The short side is 480 / 720 / 1080 pixels at Medium / High / Ultra on the 360 × 720 CSS viewport at DPR 3. Rotation swaps the axes.

| Tier | Play, calls before → after | Play, triangles before → after | Finale, calls before → after | Finale, triangles before → after |
| --- | ---: | ---: | ---: | ---: |
| Medium | 42 → 43 | 27,620 → 46,109 | 34 → 33 | 24,591 → 45,094 |
| High | 42 → 43 | 29,748 → 54,041 | 34 → 32 | 26,449 → 52,878 |
| Ultra | 42 → 43 | 29,748 → 61,829 | 34 → 32 | 26,449 → 61,160 |

The largest play submission was Hearth II in landscape. The largest ending submission was the high turn at 20 seconds in Ultra landscape. The original ending lasted 4.8 seconds and could not contain equivalent later shots. The project ceilings are 100 calls and 150,000 triangles.

| Tier | Attribute and index bytes before → after | New raw data texture bytes | Peak submitted points |
| --- | ---: | ---: | ---: |
| Medium | 1,938,424 → 3,666,846 | 1,122,304 | 709 |
| High | 2,095,748 → 4,159,678 | 1,515,520 | 1,268 |
| Ultra | 2,095,748 → 4,703,618 | 2,301,952 | 1,720 |

These are deduplicated typed arrays in the scene, excluding driver copies, unused mip levels, render targets and WebGL overhead. Texture source bytes were collected only in the new harness. Peak counts rose from 42 to 43 uploaded geometries and 2 to 8 textures, including the gift. Up to 23 programs were resident versus 20 before. The largest combined shader source was 175,022 characters versus 211,050 before. Source length is a complexity diagnostic, not a GPU time estimate.

## Frame intervals

[Raw timing](timing.json) includes both passes. The final run used natural browser callbacks for 32 intervals after eight warm-ups at the third Hearth. Each pair ran serially at the same resolution. High reverses the order of the two pages. Submission measures time spent inside the browser callback and may include stalls. First submission includes local Vite loading and compilation.

| Revision | Callbacks/s | Median interval ms | p95 ms | Median submit ms | First submit ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Medium original | 7.65 | 125.5 | 194.9 | 4.6 | 3,878 |
| Medium new | 5.24 | 166.0 | 459.1 | 2.6 | 3,251 |
| High original | 5.52 | 163.9 | 421.4 | 1.6 | 2,258 |
| High new | 3.11 | 304.4 | 734.3 | 1.7 | 2,728 |

**Frame delivery regressed on software WebGL.** The first timing pass also showed a slowdown, with Medium at 10.51 → 3.56 callbacks/s and High at 5.09 → 3.12. Repeated measurements varied substantially. No precise speedup is attributed to the optimization pass.

Removing layers separately in a temporary diagnostic identified the wall and lava as the main costs. A separate depth prepass added 18,104 triangles in the test view without a reliable win. It was discarded. Opaque stone, sea, distant relief and far-depth sky now draw behind the nearer islands. Immutable baked CPU pixels are reused across revisits. No real shadow maps, scene reflections or extra framebuffer passes are used. The final order and caching pass was checked against seven Ultra gallery poses. Mean absolute RGB differences were below 0.01 on a 0–255 channel scale.

### Expensive finale shots

Eight repeats per Ultra landscape pose at 2160 × 1080, after the initial draw. A one-pixel WebGL readback synchronizes each sample. These are deliberately blocking times and should not be compared with the natural callback rates above.

| Seconds | Median submit ms | Median through readback ms | Slowest ms |
| --- | ---: | ---: | ---: |
| 8.7 | 3.1 | 1,037.2 | 1,266.1 |
| 14 | 3.6 | 1,289.1 | 1,671.2 |
| 20 | 1.3 | 697.2 | 1,601.6 |
| 26.5 | 1.2 | 1,154.6 | 1,340.9 |
| 33 | 1.2 | 691.8 | 794.4 |

The dive over the falls was slower than the maximum-triangle view. High and Ultra require device testing before a performance sign-off.

## Lifecycle and build

Three Low re-entries each returned to 30 geometries, 7 textures and 20 programs. Four home returns each had 29 geometries, 3 textures and 14 programs. Unit tests checked scene-owned GPU releases. This is a bounded replay check, not an extended heap soak.

Vite's summed HTML, CSS and JS increased from about 1,048 to 1,105 kB (gzip about 344 to 367 kB). The pre-existing 500 kB JavaScript chunk warning remains. Neither the comparison images nor the proof film ships in the bundle.
