# Luminous Caverns · fluted spring geodes

This pilot decorates **the Depths path at gate 12**. The first path at this gate is Rain Gardens. The three existing stone numbers, wings, water supports and cave flower remain in the simulation. A split crown of teal and violet minerals grows out of dark fluted columns behind the falls. Pendant fronds tie the mineral clusters to the mushroom silhouettes. The central stream and gold interaction symbols keep the bright foreground colours.

## Generate and inspect

Use Node 22.18+ with native TypeScript stripping, or Node 24. The offline generator uses only Node standard modules and the game's own small facet decoder. Run from a reviewed checkout in an unprivileged workspace. Choose an absolute private artifact directory outside the checkout.

```sh
out="$(mktemp -d)"
node studio/graphics/generate.mjs "$out" --check
node studio/graphics/garden.spec-node.mjs
cat "$out/manifest.json"
```

Omit `--check` to preview changed authoring inputs. To adopt a design in a feature workspace, run the following after inspecting the previews.

```sh
node studio/graphics/generate.mjs "$out" --integrate
git diff -- src/render/depths
```

Only `src/render/depths/spring.generated.ts` is promoted. The generator rejects a destination inside the checkout, a symlinked destination, or a conflicting artifact. It will replace its own marked generated TS module in integration mode. Use a fresh output directory for each seed, input revision or toolchain. A normal Vite build reads the committed module. No generator, model service, network connection or external texture is needed for that module.

| Private file | Review purpose |
| --- | --- |
| `source.json` | Unindexed source polygons and sites at full sampling density |
| `spring.generated.ts` | Optimized candidate for byte comparison and integration |
| `preview.png` | Three orthographic views at −0.48, 0 and +0.48 radians |
| `comparison.png` | Source, optimized High and optimized Low at the same projection |
| `materials.png`, `materials.json` | 32 × 32 periodic pigment tiles and layout, offline only |
| `manifest.json` | SHA-256 digests, node and zlib versions, counts, byte lengths and preview deltas |

These PNGs are CPU inspections of the asset. They omit the game's atmosphere, movement, UI and shader logic. Use the paired browser capture to judge the result in play.

## Art inputs and controls

- `spring.json` version 1 fixes the seed, simplification tolerance in world units, four five-colour sRGB ramps and the authored site list. A site is `[x, z, width, height, swap]`. Negative width mirrors the fan. Swap exchanges the azurite and iolite ramps. The art pass uses a private random sequence. It never advances the scene's other generators.
- `garden.mjs` generates swept stone ribs, angled crystals with bevels and cleavage bands, hanging fronds and folded leaf crowns. Their rear faces are open because the game camera has a fixed view direction. Reconsider the mesh before enabling a free camera. All vertices must remain behind the existing ridge boundary at z < −12. The optional landing ends at z = −9.1. No gameplay surface or reflection field receives a decoration stamp.
- `pack.mjs` simplifies each strip by discarding cross-sections below the maximum interpolation error. It keeps matching boundaries, quantizes to 1/128 world unit and welds identical positions. Triangle and quad flags store the palette index, minimum detail and face size. All indices and biased coordinates are little-endian 16-bit integers. Base64 keeps the compact stream in an ordinary TS module. The decoder expands the selected faces into the existing Grove ridge batch. Detail 0 keeps the main silhouettes, detail 1 adds bevel highlights and another frond, and detail 2 adds smaller foliar facets. Ultra shares detail 2. Auto retains its existing thresholds.
- `materials.mjs` provides tileable five-band fibre, stone, vein, tuft, ripple and prism patterns. The palette index describes each of 18 preview tiles, including bark, quartz, ice, bronze, magma and water. Sampling at integer multiples of each tile's period keeps the wrap continuous. Duplicate style and ramp pairs share a tile. These swatches are reusable art inputs. The pilot uses vertex pigmentation and the existing per-pixel grain and haze, with no new texture allocation or shader variant.

Generator checks enforce the 8 KiB module budget, finite nondegenerate faces before and after quantization, a 4,200 triangle limit for the addition, and fewer than 8,000 face vertices. A source comparison blocks a change to 5% or more of occupied pixels or 1% or more of the silhouette at the front. The independent tests repeat the comparisons from oblique views and verify regeneration, checksums and unsafe-output handling. The image fractions are heuristic limits to review if the art changes. Inspect the result visually even when they pass.

## CPU scene measurement

Use two approved source trees. The following example extracts only tracked application sources for the original baseline. The Node hook handles extensionless TypeScript imports. Import resolution checks are an additional guard. A scene executes project code, so never point this at an untrusted pull request.

```sh
base="$(mktemp -d)"
git archive b06bda45057d432f1083c94684d9067e4ed19540 src package.json | tar -xf - -C "$base"
node --experimental-transform-types studio/graphics/scene.mjs "$base" > "$out/scene.json"
```

With a separate verified offline cache, append the absolute path to the unmodified Three.js r180 `three.module.js` as a second argument. Keep the matching `three.core.js` beside it. Both inputs are checked by SHA-256. The default uses the project's installed Three.js module. Use a new local process per comparison. JSON goes to stdout and Node may write an experimental-feature notice to stderr.

The report compares the same entry state on Low and High in alternating order after one warm-up per variant. Five measured constructions are followed by one update and disposal each. The timing covers `world()` only. Typed storage follows the same accounting as `scripts/art-buffers.mjs`. Triangle totals describe the full scene including invisible and culled objects. Disposal events attest to scene cleanup calls. Neither quantity measures a GPU frame. Measure draw calls, shader compatibility, first submission and interactive frame times in a browser. Repeat the profile on a physical phone for thermal and driver behavior.

At seed 141206 the authoring JSON occupies 158,315 bytes for 1,192 triangles per source fan. The 7,272-byte module represents 450 triangles per optimized High fan with 469 unique positions. This 21.77× ratio compares two different authoring formats. Actual transfer cost comes from the built client measurement. A matched local check against the above baseline found these increments across the seven sites.

| Metric at entry | Low | High |
| --- | ---: | ---: |
| Whole-scene triangles added | 2,597 | 3,150 |
| Typed geometry bytes added | 104,622 | 131,572 |
| Extra geometry objects, materials, texture bytes | 0 | 0 |
| Disposal events per scene, unchanged | 143 | 154 |

## Integration review and provenance

Keep the comparator at Depths stone 2 for both orientations and verify the opening, flower spur and last shelf. Check that the small fronds do not suggest a carryable light. Confirm optional effects freeze, bank profiles remain readable, the original waterfall is visible and foreground symbols stand apart from the crystals. Compare Low with High. Recheck all current repository performance ceilings and the Free validator before an owner review.

The geometry, palette design and preview patterns are original contributions created for Elowisp under the project's source terms. No external artwork, model, font, screenshot or music is embedded. The decoder uses the browser's built-in `atob`. Three.js stays pinned by the project lockfile under its existing MIT license. The separate offline copy used for CPU analysis is development infrastructure only. No new runtime or development dependency was added.
