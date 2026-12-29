# Engraving and glaze

[Source](../../src/render/pigments.ts) paints 16 distinct wrapping tiles into a 512 × 512 two-channel unsigned byte sheet. R encodes signed relief around 128. G marks glaze or exposed seams. The sheet costs 512 KiB before driver overhead and has no mip chain. No normal, displacement or physics map is generated. Silhouettes still come from model geometry.

| Row | Tile order | Drawing logic |
| --- | --- | --- |
| 0 | stone, bark, moss, soil | Stratified cuts, forked furrows with knots, raised pads, compact grains |
| 1 | leaf, cap, petal, wood | Rib and lateral veins, lifted scales, bowed ribs, sawn fibres |
| 2 | carved, metal, glass, ice | Offset seams, cut bands, glints and frozen clefts |
| 3 | crystal, silk, coral, shell | Mineral fissures, sloping threads, dark pores and fluted arcs |

`Grove.surface` keeps the old packed bark and stone bytes (127 and 255). Zero is unpainted. Other IDs are one-based. Do not share a vertex across mismatched materials. For a Basic mesh set `userData.surface` on the mesh or parent. Share a material only among receivers of the same pattern. The projection picks a dominant plane of the undeformed surface. Keep consistent local scales when joining modules.

The sheet supplies detail to selected large surfaces. Dedicated art takes precedence for the gills, singer, leaf silhouettes and molten caldera. The library also includes optional tiles for future tagged props. It does not impose a single look on every shell, glass pane or strand. See [lighting](lighting.md) and the [source inventory](asset-provenance.md).
