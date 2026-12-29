# The two outer banks

Keep the opening orbit, ivory figures, rose mushroom and mossy threshold recognizable. In exploration mode the existing central garden connects to both new banks through the original glades. The inner two arches on each bank sit farther back than the entrance and far arch. The lane near Z = 2.45 runs past all four. The back edge follows each arch's depth in both the [rendered bank](../../src/render/glades.ts) and [walkable surface](../../src/game/home.ts).

The west bank uses jade ground, bells, goldenrod and elder trees. The east bank carries blue-black basalt, hanging canopy, sharp cyan stone and coral. [Crown geometry](../../src/render/models/gateCrowns.ts) preserves a clear opening and a separate crest, lock, completion check and flower mark.

| West arch | Crown | East arch | Crown |
| --- | --- | --- | --- |
| Rain Gardens | Cupped leaves and suspended drops | Luminous Caverns | Fluted caps, facets and trailing stems |
| Amber Conservatory | Copper ribs, panes and a finial | Crimson Silk | Paired radial webs and pearl knots |
| Moonshadow Observatory | Double arc, crescent and pendants | Astral Ocean | Two bell silhouettes with hanging arms |
| Sea of Memories | Broken vaults around a rising pearl | Ember Depths | Basalt spurs and an outspread feather fan |

The gate kit shares masonry within the scene. Each ornament is batched into a mesh. Grove splits vegetation and bank geometry by depth and horizontal section for culling. A seeded, instanced herb layer animates near the clearing. The moonlit leaf and cap surfaces use the shared engraved texture. Foreground cutaways still follow both spirits. The title omits locked gates. The explorable forest includes them.

The seven planting sites keep their IDs and coordinates. Lifting a flower preserves its awakened site. The original leaf bridges, springs, lanterns and garden greetings remain driven by the save. The fountain, seed tree and two lantern keepsakes follow the original rank thresholds along the west bank. They cannot establish which journey earned a rank.

[Capture the forest](../../scripts/forest-views.mjs) using a local Vite URL and an output directory. The restored fixture gives the walker every inventory flower and fills all seven sites. It records the eight arch crops at their actual drawing-buffer scale and checks the map at 320 × 568 and 640 × 360 CSS pixels.
