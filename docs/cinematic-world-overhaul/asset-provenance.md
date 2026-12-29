# Original source inventory

The following work was authored in the repository for this initiative. Every runtime input is code, palette data or the existing project's assets. No generated provider images, purchased packs, imported characters or external audio were used. The gallery contains render captures from Elowisp and two map screenshots. It is outside the production asset tree.

| Source under src/render | Runtime use |
| --- | --- |
| [pigments](../../src/render/pigments.ts) | 512 × 512 RG8 relief and glaze, sixteen wrapping tiles |
| [bankSprays](../../src/render/biomes/bankSprays.ts) | Eight indexed 80 × 80 plants, seeded from 451 and placed with a second stream |
| [herbarium](../../src/render/beyond/herbarium.ts), [fronds](../../src/render/beyond/fronds.ts) | Eight 64 × 96 Dawn cutouts, an RGBA colour sheet and folded meshes |
| [botany](../../src/render/depths/botany.ts), [nursery](../../src/render/depths/nursery.ts) | Eight 80 × 80 indexed forms with three local ramps |
| [lamellae](../../src/render/depths/lamellae.ts), [growth](../../src/render/depths/growth.ts) | 128 × 128 cap pattern, tapered caps, stalks and gills |
| [mantle](../../src/render/depths/mantle.ts), [whale](../../src/render/depths/whale.ts) | Procedural RGBA hide up to 512 × 256, articulated sections and song animation |
| [ocean](../../src/render/depths/ocean.ts), [shoal](../../src/render/depths/shoal.ts) | Ferry, bell families, swimmers and insects |
| [silk](../../src/render/depths/silk.ts), [atrium](../../src/render/depths/atrium.ts) | Woven radial structures, broken bathhouse and shafts |
| [terraces](../../src/render/rain/terraces.ts), [forge](../../src/render/beyond/forge.ts) | Garden construction, fanlights, joints, roots and branch forms |
| [orrery](../../src/render/beyond/orrery.ts), [vaults](../../src/render/beyond/vaults.ts), [echoes](../../src/render/beyond/echoes.ts) | Celestial instruments, drowned supports, reflection bands and memory trails |
| [gateCrowns](../../src/render/models/gateCrowns.ts) | Eight additive portal silhouettes, one mesh each |

The [volcanic kingdom](../../src/render/depths/ember/kingdom.ts), firebird, Last Feather and Phoenix Rebirth arrived in the base revision. Keep their attribution and [existing history](../ember-phoenix-overhaul/README.md). See [audio](audio.md) for the new Web Audio effects.
