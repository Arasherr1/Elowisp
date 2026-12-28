# Device graphics

The device key remains `elowisp.settings.v1`. Old Auto, Low, Medium and High values round-trip. Ultra is opt-in. No quality preference travels with a player save.

| Preference | Short side target | Detail | 360 × 640 CSS, DPR 2 | Same viewport, DPR 3 |
| --- | ---: | --- | --- | --- |
| Low | 360 | 0 | 360 × 640 at 2× | 360 × 640 at 3× |
| Medium | 480 | 1 | 480 × 854 at 1.5× | 480 × 854 at 2.25× |
| High | 720 | 2 | 720 × 1280 at 1× | 720 × 1280 at 1.5× |
| Ultra | 1080 | 2 | 720 × 1280 at 1× | 1080 × 1920 at 1× |
| Auto | 720 initially | 2 initially | Same as High initially | Same as High initially |

Examples assume sufficient caps. The denominator is the requested scale before rounding the residual row. Inspect `document.querySelector('canvas').dataset.resolution` and the canvas width and height. Rotation swaps the axes. Derive the physical viewport once from CSS and DPR. Never oversample beyond that viewport. Preserve Low's original integer rule. Otherwise use integer replication when the result is within 12% of the target. Distribute fractional residuals over the whole raster with pixelated presentation. Ceiling a partial final row avoids an uncovered edge. Round down when that row would breach a hardware limit.

The stricter WebGL viewport, texture and renderbuffer edge governs. Pixel caps are 0.6 MP for a reported device memory up to 2 GB, 1.4 MP through 4 GB and 2.8 MP otherwise. These are conservative allocation limits, not measures of free VRAM. On a narrow viewport the cap can make two adjacent presets identical.

Auto uses 4 seconds of samples with individual contributions capped at 70 ms. Frames at least 500 ms apart, scene changes, resizing and visibility transitions reset the measurement. Four seconds of severe visible load can also close the window early. Mean above 23 ms steps down, first to medium detail at 720, then low detail at 480, then 360. Five consecutive windows below 18 ms are needed for a promotion. Auto never chooses Ultra. This reduces repeated geometry churn. A sustained sequence of half-second stalls remains outside the controller's measurement range.

Detail drives segment density, foliage layers, moving points and guardian complexity. Per-field point ceilings are 64, 192 and 448. Body sample counts start at 720, 1700 and 3200 before fins and trails. Soft post-processing is disabled throughout. The three detail budgets group effects rather than exposing separate user switches for each shader.
