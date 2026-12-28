# Pixel rendering

## Raster and materials

The renderer draws directly into a WebGL canvas. Antialiasing stays off. The CSS presentation retains pixelated sampling and the existing texture filters. The camera uses the resolved aspect ratio and the same short-axis field of view. The 360-unit design grid still establishes camera proportions and physical point sizes. Actual raster density comes from [the device resolver](quality-presets.md). The tree cutaway centre and radius, light sprites and new point emitters use drawing-buffer dimensions.

New surface lighting derives a face normal from position derivatives. Two thresholds give three directional bands, with occasional dark seams and lit graining anchored to the material plane. Underwater faces lose warm light. Thin water highlights follow the bank field. The spirit has three underside tones, dark eyes and the existing contact shade. The star opens foliage and lightens nearby ribbons. Foreground cutaways, beam alignment, local shade, dithered halos and the portal spill are inherited. There is no screen-wide glow, shadow-map pass or reflection render target.

## Moving habitat

* A Live group shares a simulation clock, star, gust and restoration fraction. Its Catmull–Rom curtains sample length once, clamp to 16–150 segments and rotate toward the basin at contact. UV distances carry the flow bands. The existing riverbed supplies shallows, shoreline reaction and stylised reflection. Curtains and spray have no collision.
* The lava plane uses drifting seams, dark crust and a bounded orange core. A separate two-sided indexed deck displays physical charge, support and remaining time from Crossing. Distinguish broken teeth from a filled causeway. A contraction never changes the actual width of the collision field. The silk sling takes the same lateral term as the support surface.
* Floating seed positions live in typed attributes. One draw animates each bounded field in the vertex shader. The whale's body, forked flukes, flippers and wake use a common sampled buffer with per-part motion. Jellyfish schools share two instanced batches. A rider uses one moving bell. The phoenix has two pivoting wing groups, mesh vanes, a shader-bent feather train and a separate spark field.
* Reduced motion or effects stops decorative clocks, suppresses dust and switches to shorter static reveals. Real traversal, timers, structured edges, the wing, arrows and text remain. Final sequences are skippable. Wide-screen guardian framing is bounded to extra distance 4.7 and lift 2.08 world units, eased by the existing camera.

See [typed-buffer accounting](buffers.md) and [native and controlled measurements](performance.md) for costs. The sound mixer now has four additional procedural palettes. Filtered water and falling tones, short plucks, pitch-bent whale calls, and a low volcanic bed with transient crackles share the inherited bus lifecycle.
