# Pixel density and motion

[Resolution](../../src/render/pixel.ts) measures CSS width and height times devicePixelRatio once. Keep renderer pixel ratio at one. The short axis sets the ideal scale. At 360 use the nearest whole factor. Above Low prefer whole replication if it changes the requested density by at most 12%. Distribute any fractional remainder across the canvas. Avoid extra samples beyond physical pixels. The limiting edge comes from viewport, renderbuffer and texture limits. Reported memory up to 2 or 4 GiB caps the buffer at 600,000 or 1,400,000 pixels. The default cap is 2,800,000.

At CSS 360 × 640 and DPR 3 the uncapped targets are 360 × 640, 480 × 854, 720 × 1280 and 1080 × 1920. Confirm the **actual** result with the gallery CSV. Rotating transposes the axes. At DPR 1 the same screen can show richer Ultra art in a 360 × 640 buffer.

The resize handler refreshes projection and the occlusion radius. A DPR media query re-arms when moving displays. Only horizontal layout changes reset touch anchors. The tracked camera follows the existing fixed step. Avoid snapping the world camera to CSS pixels during a throw.

Use discrete pigment lookups on the rest pose and shade at the deformed position. The ink shader estimates projected footprint from spatial derivatives. Attenuate detail from 0.63 through 2.4 texels per fragment. Broad silhouette edges and puzzle surfaces stay intact. Check thin web lines and horizontal sparkle at fractional scales on hardware. A still cannot measure shimmer.
