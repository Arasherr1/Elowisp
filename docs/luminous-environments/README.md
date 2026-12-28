# Elowisp • Eight playable environments

The clean base was `b06bda45057d432f1083c94684d9067e4ed19540` on origin/main. The renderer reviewed here is `34f3ae3`. A separate base worktree kept the original art and simulation available throughout. Only rendering, tests, diagnostics and documentation changed. The Worker, bindings, player data, controls, camera, physics, save validation and level files have no diff.

The [post-merge follow-up](garden-and-creatures.md) covers the bell and tail overlaps recorded below, garden rendering costs, and the combined spring and geodes.

## Gallery and stage map

Open each plate for two portrait entrances, two landscape midpoint views, a pair of 1:1 crops and two later movement frames. The first row of each pair is identified by revision. The WebP plates are display copies of local gameplay PNGs with the HUD. [Measurement notes](performance.md) and [art direction and study briefs](studies.md) accompany this gallery.

|Journey · gate|Matched images|Reference and interpretation|Gameplay cue to watch|
|---|---|---|---|
|Depths · 12|[Luminous Caverns](depths-12.webp)|F01–04, D01–03, S01. Broken stone mouths feed crooked falls. Violet gills and hanging moss mark the high bank. Thin spray gives way to a darker contact ring.|The player-controlled water path only fills between its actual endpoints.|
|Depths · 13|[Crimson Silk](depths-13.webp)|F06–07, D04–05, S02. Web spokes pull into an open hub. Looser nested links and knots carry the eye toward tiered scarlet stamens.|The foreground strand sags when slack. Only the bright taut strip carries the player.|
|Depths · 14|[Astral Ocean](depths-14.webp)|F08–12, D06–07, D10, S03. Dark open water, fine kelp, scalloped bells, pleated throat, lit spine, flippers and divided flukes.|The ferry crown stays under the passenger. The singer's pose follows the ride.|
|Depths · 15|[Ember Depths](depths-15.webp)|F05, F13–16, D08–09, S04. Basalt breaks into uneven uprights. Crust shears across a molten interior. The bird lifts articulated fans of feathers and trailing ribbons.|Stone crust and countdown edges belong to the crossing. The phoenix reacts to the last ride.|
|Beyond the Dawn · 12|[Rain Gardens](dawn-12.webp)|B00–01, folds and flow informed by F01–04. Rain-catching lobes fold around bent petioles. Garden escarpments, living braces and collector mouths give scale.|Read diverted water, falling stream, tank and growing steps separately.|
|Beyond the Dawn · 13|[Amber Conservatory](dawn-13.webp)|Original glasshouse. Oxidized copper braces frame warm groves and receding ridges. Runners and rivets cling to the timber lip.|Growth arrows and the light path stay clear between the panes.|
|Beyond the Dawn · 14|[Moonshadow Observatory](dawn-14.webp)|Original meridian ruins. Silver returns under cut arch blocks, paired spurs and a quieter broken arc behind.|Align the dial against the solid patterned shadow, away from the dim distant instruments.|
|Beyond the Dawn · 15|[Sea of Memories](dawn-15.webp)|Original drowned vaults. Suspended lights have ribbed caps, small reflected arcs and pale shelf supports. Dark columns fade at dawn.|Pearl dots, the recording ring and the echo retain their own silhouettes.|

## Ownership and integration

The two level lists in `src/levels/catalog.ts` and `src/levels/depths.ts` both use `meadow-12` through `meadow-15`. The fixture records the journey as well as the gate. The underlying game already distinguishes them. There is no remap, migration or extension to progression.

The coordinator allocated non-overlapping files before parallel implementation. Local +Y is up, +X advances, +Z faces the camera. Static forms use seeded world coordinates in the existing Grove, Shape and Scenery batches. Live owns the shared decorative clock. Reduced motion/effects retain simulation-driven transfers. Scene traversal disposes owned objects at teardown. No image fetch, separate render loop, new listener, global lighting change or render-target pass is needed for gameplay.

|Owner|Changed files under `src/render/`|Integration contract|
|---|---|---|
|A · coordination, backgrounds, art direction and acceptance|`depths/index.ts`, `depths/scenery.ts`, `depths/relief.ts`, `depths/crossings.ts`, `biomes/background/beyond.ts`, `biomes/background/headlands.ts`, `biomes/water.ts`, `amber.ts`, `moon.ts`, `memory.ts`, `tidegarden.ts`|Seed families 5600–5623. Use existing distance and biome ramps. Break distant rock and canopy into layers. Keep hero landmarks in clear space. Preserve existing active bits, points and interpolation.|
|B · botanical and surface craft|`rain/botany.ts`, `depths/growth.ts`, `depths/silk.ts`|Collector support stays level. Shelf growth joins the grotto mesh. Separate radial thread hierarchy and sea colonies.|
|C · water, molten rock and contact|`depths/flows.ts`, `rain.ts`|Route samples, lip, turning points and landing pools share an axis. Project local highlights from the corresponding plunge. Reservoir and branch state come from the game.|
|D · creatures and atmosphere|`depths/ocean.ts`, `depths/fire.ts`|Reuse instanced bell geometry, displace markings with their body, articulate long flight feathers. Independent secondary motion stays on the ambient clock.|
|E · independent inspection|Read-only product review, with separate local analysis outputs|Review on 5b0e10b / 55e335b and the integrated 34f3ae3 captures. The coordinator retained stage wiring, shared settings, final fixes and acceptance.|

Initial playable inspections led to slimmer staircase braces, quieter silk, a correction to Low web random consumption, and registration of the reflected tongue to the actual pool. A camera-matrix projection check found a raised fluke outside the wide top edge. Only the decorative singer changes scale, depth of bend and vertical offset with aspect. Across 400 sampled idle poses at each of three stones the estimated minimum upper tip moved from −37.6 to +54.3 CSS px at 800×360. The final captures confirm clearance there. These estimates do not cover every vertex or exit pose. The whale occasionally crosses a decorative jelly, and the lower phoenix tail briefly blends into the bright fall at the third hearth. The player and usable path stay clear.

The coordinator also changed `tests/luminous.test.ts`, `scripts/luminous.mjs`, `scripts/luminous-fill.mjs`, `scripts/luminous-bench.mjs`, `DESIGN.md`, `PROGRESS.md` and the evidence in this directory.

## Evidence by stage

All rows have a source audit, integrated render changes, a matched visual inspection with controls in both orientations, simulation tests and an isolated High performance sample. The route column below records the gameplay assertions in the executed Vitest suite. The movement evidence in each plate covers two samples around a real directional input. Longer browser playthroughs and additional configuration checks are reported separately in the pull request to keep this record tied to the test revision.

|Scene|Route verified in simulation|Rendered state inspected|Open observation|
|---|---|---|---|
|Luminous Caverns|Four transfers, secret, reservoir drain, missed edge|Stay and filled water ribbon|Fast foam on a phone remains unmeasured|
|Crimson Silk|Four transfers, secret, tension on recall|Slack to tight, moving approach|Thin webs need a physical display check|
|Astral Ocean|Four transfers, secret, recalled ride|Bell activation, passing flukes|Decorative bell overlap|
|Ember Depths|Four transfers, secret, warning, reheat|Cooling plate and raised wings|Tail crosses the fall|
|Rain Gardens|Diversion, companion supply, Rainflower and fall recovery|Turn leaf, active channel, staircase area|Higher measured frame times|
|Amber Conservatory|Growth, return, roof and optional balcony|Changed growth and sun path|Higher build and median times|
|Moonshadow Observatory|Alignment, alternate projection, recall warning|Stay, dial area and illuminated shadow|Higher measured frame times|
|Sea of Memories|Ordered recording, fragments, echo, optional bloom, final walk|Recording start, middle island, dawn|Phone reflection contrast unverified|

The plate links and [performance report](performance.md) distinguish sampled evidence from complete-route claims. No physical device testing was available. There are no dependencies on the reference archive, generated concept sheets or external content services.
