# Original world visual review

Compared the [baseline](baseline.md) with the branch at High in portrait (720 × 1280) and landscape (1280 × 720). The [capture script](../../scripts/cinematic-views.mjs) uses checkpoint 1 at about 2.82 seconds for each route and the central clearing for home. All 24 pairs matched camera matrices, recorded player positions and simulation times. We inspected the pairs at equal scale and checked selected foreground crops at 1:1.

Most changes sit within a few steps of the spirits. [Ground materials](../../src/render/meadow.ts) break up broad faces. [Instanced plants](../../src/render/biomes/bankSprays.ts) sit behind the path or hang down the front lip. The distant compositions remain familiar.

| Route | Reading at the checkpoint |
| --- | --- |
| River | Speckled turf and a darker rock lip frame the first jump. The first lily still overlaps the bank in projection. |
| Wind | Warm grain distinguishes turf from the grey stepping stones. The windmill and distant wheat retain their silhouettes. |
| Moth | Rust-coloured trailing stems sit below the bridge. The moth keeps its silhouette. Wing and body material changes are subtle at this distance. |
| Glowing Forest | Small caps appear along the edges of the platforms. The large violet caps and distant fall retain their earlier shapes. |
| Crystal Cave | Pale growth and fine mineral seams break up the violet slab. The gold receiver and mirror arrows remain distinct. |
| Frozen Forest | Frost marks stop at the cyan sliding strip. Its straight edge and angular cracks remain visible. |
| Tree of Life | Flower sprays and streaked rock enrich the golden shelf. This view does not show the final tree awakening. |
| Still Marsh | Fine pale seed heads stand in front of the tall reeds. The marked landing remains clear beyond the lilies. |
| Wind Cliffs | A more varied bank leads to the planks. The animal remains distinct against the dark cliff face. |
| Echo Cavern | Mineral grain and hanging growth soften the ledge. The cyan and gold instruments retain their spacing. |
| Dawn Summit | Frosted shrubs outline the far edge. The pink prisms stand out against the pale ground. |
| [Home](home-forest.md) | Veins on foreground leaves and markings on the rose cap are easier to see. The clearing, central gates and both spirits retain their positions. |

## Revisions and limits

The first snow pass competed with the thin gold light radius. Summit now shares the [ice finish](../../src/render/biomes/mesh.ts) with Frozen Forest at strength 0.37. Repeat captures show quieter snow, though the ring still has less contrast over the brightest patches. In Still Marsh and Wind Cliffs the companion stays close to the left portrait edge in both revisions.

Each sampled view added one draw and two textures. The routes added 156–352 triangles each. Home added 48 in portrait and 112 in landscape. These counts exclude the cost of extra fragment shading.

The pass retains existing skylines, puzzle models and most wildlife. Still captures cannot establish motion stability, HUD clearance, performance on a phone or readability along the entire route. Recheck the snowy rings in motion and the companion near the screen edge with touch controls visible.
