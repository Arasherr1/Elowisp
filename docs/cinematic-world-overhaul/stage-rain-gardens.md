# Rain Gardens

`dawn.rain-gardens` · Dev entry `?level=12&stone=1`

Keep the horizontal walking leaves distinct from the [curved, ribbed collectors](../../src/render/rain/botany.ts). [Terrace planting](../../src/render/rain/terraces.ts) follows the seams of the masonry. Ferns and broad shield leaves overlap in silhouette, ginger breaks up the green and ivy hangs below the ledge. The distant shelves sit outside the landing corridor.

[Rain streaks](../../src/render/rain/showers.ts) vary with depth. Contact droplets use a single point batch seeded from sampled rims. These are representative impacts. The [channels](../../src/render/rain.ts) trace actual diversion routes. A basin spills only when its corresponding `stage.filling[i]` is true and `stage.fill[i]` reaches one.

**Play check.** Divert a full basin, reveal the rear flower, then use the companion channel. Confirm that overflow stops on diversion and the final Rainflower remains legible through the curtain. Profile transparent overdraw here on physical mobile hardware, especially in landscape.
