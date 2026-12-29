# Source and runtime assets

The editable source is TypeScript and GLSL. No texture download or preparatory export step is required. Builders run on entry or detail rebuild. All scene-owned geometry, materials and GPU textures attach to the normal scene tree and are released by the existing disposal traversal.

| Source | Construction | Runtime form |
| --- | --- | --- |
| geology and kingdom | Seeded strata, wrapped ridge profiles, slab piers, ashlar, bridges, hanging chambers | Indexed sectors, a 256² four-channel relief tile and a far-depth sky |
| magma and cataracts | Vent splines and a raster of contact, flow and bank data | World-aligned tiled relief at 128² or 256², packed flow field, strip batch, spray |
| sanctuary | Actual land extents, seeded chipped paving, concentric stone courses and feather tracery | One solid batch per island, one scoria tile at 64², 128², 256² or 512² |
| fire and plumage | Body sections, curved strips, asymmetric feather families | Joint material groups, seven pigment bands and one larger [quill map](phoenix-model.md) |
| ritual | Timed spline samples, signed ribbon edges, plume seeds, gift vane | One ribbon, one corona, one bounded burst emitter, one quill and the ordinary ambient mote batch |

Seeds include 1537 for masonry grain, 7422 plus island index for paving, 1154 for the burst, 16775 plus vent index for spillways and 2718 in the shared relief baker. The scoria tile is cached for the last size. Up to two pigment strips per tier and two clinker tiles are cached as immutable CPU data across visits. No resident scene or renderer reference is held in those caches. Pixel pigments use nearest sampling with protected mip boundaries. Flow data is interpolated and evaluated on a quantized world grid.

For a deterministic development preview, use the local Vite route `/?level=15&depths&finish=6.9`. Omit finish for normal play. The existing preview path is guarded by Vite's DEV constant. Run the Playwright gallery for matched player poses. See [verification](testing.md) for commands.
