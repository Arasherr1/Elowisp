# Elowisp portal art

[All eleven routes](routes.webp) · [Idle loop](idle.webp) · [Arrival pulse](arrival.png) · [Mobile](mobile.webp) · [Landscape](landscape.webp) · [Desktop](desktop.webp) · [Quality settings](detail.png) · [Measurements and checks](validation.md)

![Matched forest, locked gate, River start and exit. The original is on the left.](crossings.png)

## Reading the gates

Three structures mark the first fork in the forest. Look for the sun disc, the split crystal and the cupped flower. Their shapes continue down the sides of the arch. The same jewel and destination seal appear when looking back from the far side. The landscape inside the opening has a separate horizon, two overlapping banks, a path or reflection that widens toward the feet, and two thin strands rising out of the stone.

| Structure | Crown and opening | Destination seals |
| --- | --- | --- |
| Solar Relic | Twelve bronze rays, amber lens, terraced causeway and sparks | Wind • eight-point sun, Tree of Life • boughs, Wind Cliffs • gliding bird, Dawn Summit • first light |
| Verdant Astral Gate | Split facets, forked water channels, green banks and silver current | River • crescent and star, Glowing Forest • mushroom, Frozen Forest • snow crystal, Still Marsh • lotus and reflection |
| Blooming Sanctuary | Eight folded petals, amethyst, mirrored pond and drifting petals | Moth • wings, Crystal Cave • cleft facets, Echo Cavern • paired voices |

These are internal design names. All labels in the game still come from the [level catalog](../../src/levels/catalog.ts). The unlit lock, completion check, destination marks and flower retain their original locations above or inside the arch. The [route sheet](routes.webp) pairs the old and new home, return and exit views on each row. Tree of Life and Dawn Summit end at the tree and summit respectively, so there are 31 structures across 11 routes.

![Isolated portals at three times the native pixel size for inspection](carvings.png)

## Carving a family

[Three in-game studies](studies.png) used the central forest camera. A kept the bronze cuts legible, but its pillars looked exposed under the moss. B tied the stone into the roots, but lost the long vertical lines that show the approach light. C kept one long vine and left a clear band for the inscriptions. Draws stayed at 57 in all three studies, with 97,951, 98,143 and 98,491 triangles respectively. The final pass widened the relief, gave each route its own hand-drawn symbol and refined the reflections. The central view now draws 98,579 triangles.

The frame uses two stepped footings, beveled blocks with oblique joints, recessed dark panels, bronze clasps, monograms and small jewel seats. A narrow root wraps the base. Leaves fold around a ridge and grow from joints, with the longer trail on opposite sides in different families. The copper rail branches around the crown. The dense details stay at the joints so the central symbol, character and lock remain easy to see.

## Palette

The original central view has a night sky near `#0A0F1E`, russet foliage around `#90432D` and forest floor patches near `#111F2B`, `#0D2223` and `#173133`. The cut stone uses related cool shadows. Bronze catches the same warm light as the upper canopy. Each row lists sRGB anchors from shadow to selective highlight.

| Ramp | Dark | Low | Middle | Light | Accent |
| --- | --- | --- | --- | --- | --- |
| Stone | #101E28 | #26363E | #48585C | #70817D | #A5B1A4 |
| Moss and leaves | #102D2B | #234D48 | #376653 | #657B48 | #A1B76C |
| Bronze | #392B29 | #634731 | #997348 | #C49B58 | #EBD19A |
| Solar | #513326 | #94542E | #D88E39 | #EBC36A | #FFF0B0 |
| Verdant | #123C40 | #216E70 | #38A99F | #6BD9CE | #C7FFF0 |
| Bloom | #41263E | #783E64 | #B9618C | #E99AB9 | #FFDBE9 |

River keeps its bright spring bank. The first three gates use their unmodified energy ramps. Later routes blend the three middle steps toward their catalog tint at 41%, 62% for the violet family and 68% for Frozen Forest. The source tint is scaled to 50%, 72% and 94% for the three steps. Secondary variations include russet leaves, frosted moss and coral at dawn. Stepped shading, the existing Bayer pattern, darkened feet and edge light produce intermediate pixel colors. Global exposure and other materials are unchanged.

## Assets and motion

All artwork is original, generated locally in the existing Three.js 0.180 renderer. The lossless sources are mesh instructions, pixel masks and a shader. The portal code ships inside the application bundle with no extra asset requests or dependencies. The PNG and lossless WebP files here are review captures only.

- [gate.ts](../../src/render/models/gate.ts) preserves the exterior courses, the moss profile and the recessed opening. A scene builds a frame on first use per family. A single brightness parameter covers available (1), completed (0.85) and locked (0) states. One shared threshold plane receives colored spill and allows shadow under the footing.
- [gateCarving.ts](../../src/render/models/gateCarving.ts) builds the relief in the same opaque mesh as its support. Stone, foliage, opening, bronze, inlay and jewel use six byte identifiers. The shader shades each surface in local space. There is one frame draw plus one ground draw when lit. The original inscription overlay remains separate.
- [gateSeals.ts](../../src/render/models/gateSeals.ts) packs each 15 × 15 drawing into fifteen integer rows. Its leftmost pixel is bit zero. The interior uses integer lookup, with no sampling between adjacent marks.
- [gateMagic.ts](../../src/render/models/gateMagic.ts) draws stepped light, layered mist, currents and moving flecks inside the original opening. A bounded cell pattern replaces individual particle objects. The six-second cycle runs on the existing scene clock. A stationary seal anchors the moving energy.
- [home.ts](../../src/render/home.ts) and [world.ts](../../src/render/world.ts) supply the route and scene detail. The player position drives a gradual response between 2.13 and 0.42 units. [main.ts](../../src/main.ts) cues the 640 ms pulse on a confirmed visit, an exit at completion, or a return to the matching forest gate. Departure follows the existing 180 ms return fade even while the scene clock is stopped. Pausing, selecting quality or rebuilding the scene never initiates a visit.
- Reduced motion or reduced effects freezes the idle clock and suppresses approach highlights and transition pulses. The lock, seals, flowers and checkmarks stay legible. Low detail drops fine cracks, some leaves, star fields, flecks and a secondary strand. Medium and High differ in moving fleck density. Auto uses the same detail levels.

![Four samples of the arrival cue with the same stationary portal](arrival.png)

The filmstrip triggers the visual cue in a controlled forest pose. [The mobile sheet](mobile.webp) shows the actual first three map selections with the normal HUD. [The six-second loop](idle.webp) samples the in-game shader at ten frames per second for review.
