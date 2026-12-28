# Quality and orientation sweep

The test visited the forest and nineteen playable routes for every row. These are separate sample maxima at fixed starting positions. The two reduced rows use High. The shared 360 × 640 CSS viewport at DPR 3 is rotated for the second half. Auto is sampled at entry.

| Orientation | Mode | Buffer | Calls | Triangles | Geometries | Textures |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Portrait | low | 360×640 @ 3.000× | 55 | 77480 | 52 | 6 |
| Portrait | medium | 480×854 @ 2.250× | 50 | 55817 | 50 | 6 |
| Portrait | high | 720×1280 @ 1.500× | 51 | 56534 | 51 | 6 |
| Portrait | ultra | 1080×1920 @ 1.000× | 51 | 56534 | 51 | 6 |
| Portrait | auto | 720×1280 @ 1.500× | 51 | 56534 | 51 | 6 |
| Portrait | reducedMotion | 720×1280 @ 1.500× | 51 | 56534 | 51 | 6 |
| Portrait | reducedEffects | 720×1280 @ 1.500× | 51 | 56534 | 51 | 6 |
| Landscape | low | 640×360 @ 3.000× | 59 | 55334 | 59 | 6 |
| Landscape | medium | 854×480 @ 2.250× | 62 | 59941 | 62 | 6 |
| Landscape | high | 1280×720 @ 1.500× | 62 | 63867 | 62 | 6 |
| Landscape | ultra | 1920×1080 @ 1.000× | 62 | 63867 | 62 | 6 |
| Landscape | auto | 1280×720 @ 1.500× | 62 | 63867 | 62 | 6 |
| Landscape | reducedMotion | 1280×720 @ 1.500× | 62 | 63867 | 62 | 6 |
| Landscape | reducedEffects | 1280×720 @ 1.500× | 62 | 63867 | 62 | 6 |

No sample crossed the 100-call or 150,000-triangle ceiling. After intentional WebGL context loss and restoration, the browser submitted another frame with the same player coordinates, light mode and checkpoint. The [native sample](after.md) includes the opening scene, frame intervals and repeat visits. These counts alone do not measure frame rate.
