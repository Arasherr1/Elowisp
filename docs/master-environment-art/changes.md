# Files and review order

[Gallery](README.md) · [Art direction](art-direction.md) · [Validation](validation.md)

Review the full update against `086b3a4`. [PR #19](https://github.com/Arasherr1/Elowisp/pull/19) contains the renderer and automated checks. The gallery, written review and longer browser timeout follow separately. New modules share scene lifetime, the per-view budgets, the deterministic seeds and the existing Three.js pipeline. The tables group the changes by their role in the scene.

## Shape and placement

| Files in `src/render/biomes/` | Responsibility |
| --- | --- |
| [botany.ts](../../src/render/biomes/botany.ts), [arbor.ts](../../src/render/biomes/arbor.ts), [background/grove.ts](../../src/render/biomes/background/grove.ts) | Common growth graph, near cross sections and simplified far limbs |
| [canopy.ts](../../src/render/biomes/canopy.ts), [trees.ts](../../src/render/biomes/trees.ts) | Crown shapes, attached sprays, instancing and migration of older woodland calls |
| [composition.ts](../../src/render/biomes/composition.ts), [landscape.ts](../../src/render/biomes/landscape.ts), [landmarks.ts](../../src/render/biomes/landmarks.ts) | Near bank sites, gaps and landmarks |
| [background/profiles.ts](../../src/render/biomes/background/profiles.ts), [background/terrain.ts](../../src/render/biomes/background/terrain.ts) | Authored ridge positions, relief families and tile continuity |
| [background/valley.ts](../../src/render/biomes/background/valley.ts), [background/scenery.ts](../../src/render/biomes/background/scenery.ts) | Distant planting, depth, bent trees and skyline openings |
| [background/lowlands.ts](../../src/render/biomes/background/lowlands.ts), [background/alpine.ts](../../src/render/biomes/background/alpine.ts), [background/caverns.ts](../../src/render/biomes/background/caverns.ts), [background/cliffs.ts](../../src/render/biomes/background/cliffs.ts) | Lowland stands, glacier shelves, crystal structure, canyon walls and bridge anchors |

## Surfaces and interaction

| Files | Responsibility |
| --- | --- |
| [biomes/mesh.ts](../../src/render/biomes/mesh.ts), [biomes/rocks.ts](../../src/render/biomes/rocks.ts), [background/materials.ts](../../src/render/biomes/background/materials.ts) | Indexed faces, pigment tags, grain and atmospheric falloff |
| [biomes/shore.ts](../../src/render/biomes/shore.ts), [biomes/water.ts](../../src/render/biomes/water.ts), [marsh.ts](../../src/render/marsh.ts) | Waterline, plant groups and static reflection field |
| [glades.ts](../../src/render/glades.ts), [meadow.ts](../../src/render/meadow.ts) | Gate wings, platform cliff bands, talus and grass breaks |
| [magic.ts](../../src/render/magic.ts), [world.ts](../../src/render/world.ts) | Pickup cue, light perimeter and reduced motion |
| [controls.css](../../src/ui/controls.css), [guide.css](../../src/ui/guide.css) | Touch control rim, portrait jump inset and compact wind display |

The integrated branch inherits the deck and timed crossing from [the existing obstacle library](../../src/render/obstacles). The material and level changes here fit those supports into the redesigned banks. Its timing, warning geometry, gate fittings and carrier offsets remain intact.

## Evidence

- `tests/trees.test.ts`, `tests/horizons.test.ts` and `tests/water.test.ts` cover connections, planting constraints, indexed pigments, relief, reflections and light feedback.
- `scripts/nature.mjs`, `scripts/silhouettes.mjs` and `scripts/living-forest.mjs` capture directed gameplay, unlit geometry and crossing states. `scripts/art-compare.mjs` checks both capture sets. `scripts/art-motion.mjs` and `scripts/art-buffers.mjs` measure movement and allocated data.
- `README.md` links here. `PROGRESS.md` records each step. This directory holds `README.md`, `art-direction.md`, `routes.md`, `changes.md`, `reproduction.md`, `validation.md` and the raw tables in `initial.md`, `before.md`, `after.md`, `samples.md`, `buffers.md`, `initial-coverage.md`, `integrated.md`, `integrated-buffers.md` and `coverage.md`.
- Image sheets include `stage-1.webp` through `stage-11.webp`, `wide-1.webp` through `wide-11.webp` and `moon`, `amber`, `cypress`, `gust`, `garden`, `homes`, `roots`, `silhouettes`, `values`, `dawn`, `webkit` and `detail` in WebP. None is a runtime dependency.

For a complete machine-readable list, run `git diff --name-status 086b3a4...HEAD` on this branch.
