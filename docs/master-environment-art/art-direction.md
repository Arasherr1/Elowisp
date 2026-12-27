# Art direction and extension guide

[Comparison gallery](README.md) · [Route and checkpoint review](routes.md) · [Measurements](validation.md)

## Start with the view

Frame the white wisp and two dark eyes against a quiet area. Leave a strip of clear ground between the feet and the first drop. Use cream and gold for usable light and moving cues. Break up silhouettes at crown tips and between trees. Keep the most detailed groups out of the route centre. Read the scene first at a phone's CSS size, then at one internal pixel per display pixel.

The approved reference in **Glowing Forest** uses a bent elder to the left, the moon in clear sky on the right, and a gap through the middle to a waterfall and the opposite bank. Check it both at the approaching stone and on the flower ledge. More foliage between these two views can hide the landing even if each endpoint looks good.

![Before and after at the upper flower ledge](moon.webp)

## Diagnosis at 602f999

The base already has eleven stages, procedural character animation, a living third root, motion preferences, quality tiers, floating plants and a restored garden. The intro has a specific art and camera contract in [AGENTS.md](../../AGENTS.md). The environment pass keeps those mechanics and the authored intro intact.

| Observation | Cause in the base | Intervention |
| --- | --- | --- |
| Moon and far paths disappear behind crowns | Near shore, giant trees and the far tree line each populated the same line of sight | Author open intervals and asymmetric tree sites. Check the opening at both heights. |
| Mechanical branches, stilts and arches | Endpoints and offset clumps were chosen independently. Swamp roots were mirrored. Autumn repeated a pair of bent posts at a fixed pitch. | Share a spine between bark, forks and root starts. Use staggered buttresses and slanted maple groups around the world tree. |
| Mountains cut into small repeated peaks | Evenly spaced survey samples and fine height variation competed with the major divide | Place each summit and saddle in world space. Separate the large profile from erosion and rock grain. |
| Bright clutter around the shoreline | Equal clump spacing, per-face speckles, grass triangles and similar glints over the entire channel | Vary plant density in groups. Reduce grain with distance and confine highlights to exposed moving water. |
| Uniform vertical posts below islands | Nearly identical cliff columns and pointed blades repeated every half unit | Join adjacent bedrock cuts. Reserve breaks for cracks, hanging moss and rockfall. |
| Deck and wind information compete in portrait | The branch used broad flat blocks. Two stacked messages covered the distant bridge. | Align transverse boards, beams and fittings to the safe lane. Fit the wind status between persistent controls. |
| Extra vertex work | The near mesh builder expanded every polygon into independent triangles | Index the fan within each face and carry a material byte with the original pigment. |

### Keeping the updated obstacles

The obstacle pass in [#18](https://github.com/Arasherr1/Elowisp/pull/18) landed during this work. The combined branch starts at `086b3a4`. Its timber and woven crossings already supply the structure, warning stripe, anchor points, carved pegs and countdown leaves described above. The combined renderer uses those models directly. The shelf starts below the new worn edge, preserving the metal and feather settings on top. The old and new collection rules, pickup radius and collision geometry agree.

## Growing a tree

[botany.ts](../../src/render/biomes/botany.ts) describes habits in fractions of tree height. Direction reflects the spine and reach. Height, site, age through girth and a private seed control local variation. A parent is a polyline. Use `along` on that polyline to locate the base of the next limb. A fork can turn into the light or split into a secondary twig. A crown or an overhanging spray grows around that attachment. A root terminates just under the local floor. A new sloping site can supply a height sampler.

| Habit | Construction and use |
| --- | --- |
| Elder | Flared trunk, low opposing limbs of unequal weight, high forks, exposed toes and ferns in the bends. Frame large clearings. |
| Moonwood | Alternating curves, higher crown and trailing sprays. Leave small gaps to the next trunk. |
| Willow | Long lateral reach, arcing boughs and pendants. Reserve open water beneath it. |
| Cypress | High forks, irregularly spaced knees and two split toes at the waterline. |
| Wind | Low sweeping elbow and an extended lee crown. Face the broad prevailing direction in the highlands. |
| Maple | Staggered fans build shelves of copper and amber. |
| Fir | Thirteen asymmetrical descending branch fans. Keep the upper stem visible. Snow caps sit on the main sprays. |
| Snag | Broken crown and a single surviving fork. Use sparingly where a busy landmark needs space. |
| Sapling | Narrow base and three rising forks for small islands and woodland gaps. |

![Tree silhouettes in table order, read across each row](silhouettes.webp)

[arbor.ts](../../src/render/biomes/arbor.ts) sweeps tapered rings in the plane of each bend. Adjacent pieces use the same ring endpoints. Bark ridges change value toward the primary light. [grove.ts](../../src/render/biomes/background/grove.ts) uses strips for the distant stems. It shares the branch graph and drops the ring depth. Shape and pivot data are independent of foliage quality.

[canopy.ts](../../src/render/biomes/canopy.ts) packs six foliage shapes and two trailing forms into a single nearest-filtered 96 × 576 single-channel texture. A broad backing spray carries the dark underside, smaller fans overlap along a lit rim and short connected clusters break its edge. Keep the silhouette clear in solid black before adding a new atlas cell. Avoid uniformly punched holes. The atlas is generated once and shared through the existing scene lifetime.

## Placing a landmark

1. Start with [profiles.ts](../../src/render/biomes/background/profiles.ts) and [composition.ts](../../src/render/biomes/composition.ts). Choose a large silhouette and a sightline across each puzzle. Place a sparse group on one side. Keep trunk bases outside the reserved intervals. Full crowns can reach toward the opening, so check actual pixels too.
2. Choose sites by stage number. Meadow shares near material families between the first seven routes and the last four. The actual stage selects its own skyline, light, plants and spaces. The two caves keep their open intervals for mineral seams and waterfalls.
3. Use separate deterministic streams for major forms and small decoration. Quality can remove optional strokes or grass. It must preserve the position of a bridge, mushroom, ruin, tree, or crystal tip. Keep the central garden portal clear at the extremes of the orbit.
4. Align roots with soil, stone with the bank, and deck supports with the canyon lip. Inspect jumps, the return direction, tall screens and the widest aspect ratio. Cover any new clearance rule in a unit test.

## Stone, light and water

[terrain.ts](../../src/render/biomes/background/terrain.ts) maps the authored elevations to strictly increasing peak positions. A mesa rises sharply over a narrower shoulder. Alpine slopes use a longer diagonal. Secondary folds, shelf heights and erosion use a common world-space field. Adjacent 20-unit tiles sample the same gradients across their shared border. A continuous cap ties the glacier faces together. Rock stacks carry recessed shadow planes, tilted beds and a resistant lip. Place bridge anchors on the returned lip centre.

Use the sRGB byte ramps in [palette.ts](../../src/render/biomes/palette.ts). The sky and far relief use profile light and mist. The same horizontal light sign chooses lit bark and rock facets near the shore. Mark the surface when adding a face to [Grove](../../src/render/biomes/mesh.ts). The fourth pigment byte selects plain, elongated bark or tilted stone grain. Keep far grain faint and cluster nearby moss and highlights. Stepped light and a small Bayer transition retain a stable internal pixel scale. Use the existing pixel pipeline, separate HTML controls and nearest filters.

[water.ts](../../src/render/biomes/water.ts) keeps a 12-texel-per-unit field in world coordinates. R tracks distance to land, G carries projected silhouettes, B holds shallows and A measures shelter. Project the actual taper of major branches into G once. A 128-square tile and crossing waves displace the lookup. Shelter and silhouette coverage suppress bright glints. A submerged contact, a wake, or a short ripple is usually enough. This approximation has no live reflection camera. It cannot mirror arbitrary moving geometry.

## Playable surfaces and motion

The original land data, floor queries, controller, camera, level order, save record and audio remain authoritative. The upper bank ring stays at the landing height. [meadow.ts](../../src/render/meadow.ts) connects strata under it. The [existing timber builder](../../src/render/obstacles/timber.ts) from the obstacle update places the moving and fixed decks over the two intervals in [Cliffs.floor](../../src/game/cliffs.ts). Keep those values paired if a level ever moves. Its [woven crossing](../../src/render/obstacles/crossing.ts) creates the complete deck and runners before the warning markers. Only the latter disappear during a countdown. Use the existing slot for the grabbed star, including its display offset over the thief.

The four small ticks on the light's perimeter identify held or reachable light. The ground radius describes the powered area. The pickup action still uses the shorter grab distance. Wind direction and strength, the cross on an invalid throw and the countdown leaves remain visible without relying on hue alone.

Keep animation on the existing simulation clock. Canopy bends use individual phases. Reduced settings freeze decorative time and suppress the vegetation gust offset. The gameplay wind, countdown, bridge and thaw state remain available. The Low tier uses fewer sides and canopy columns. Terrain uses 32, 64 or 128 samples per tile. Use the existing Auto controller to select between them. Keep a single batch per visible section and reuse texture bytes. Add disposal coverage for any new resource. The current ceiling is 100 draws and 150,000 triangles per view.
