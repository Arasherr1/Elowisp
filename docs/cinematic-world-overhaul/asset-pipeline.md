# Building a runtime asset

Start with the [art bible](art-bible.md). Pick one landmark, its camera distance and the interactive object it must leave clear. Block the landmark in a fresh scene with the stage's real seed. Fix any overlap at the narrowest portrait aspect before doing surface work.

* Use a Shape, indexed sections or a Grove batch for a real silhouette. Keep the root in world units. Use one group of geometry for parts that always move together. Use separate pivots or a shared vertex field when parts move independently.
* Draw small foliage into a local indexed sheet. Leave space for the clear edge. Sample at texel centres, cut away the uncovered pixels and bend around the root. Use folded instanced ribbons where a leaf needs a lit and a shaded plane.
* Add marks at their projected size. The gill pattern and the whale's emission require different channels. Use the [shared pigment library](material-system.md) on surfaces whose construction can be described without bespoke UVs.
* Seed each new family independently of the level and of previous landscape builders. Regenerate through Vite or the tests. Do not add a generated source dump to the bundle. Check the first and last supported budgets. Dispose the scene twice in succession with a new instance in between.
* Capture with the [gallery recipe](gallery.md). Compare at native resolution, then in game at phone size. Inspect the companion, the far landing, the unsafe state and the nearest transition. Check the worst visible population in both orientations. Add provenance and update the draw ledger when replacing assets.

No additional compiler or build step is needed. The game executes the source painters locally, shares their typed data and uploads the textures needed by each active view. The optional Pillow utility assembles evidence outside the game. The CPU studio and the previous spring pilot stay independently reproducible.
