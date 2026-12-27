# Scene storage

High detail at entry, including offscreen geometry. Each pair reads before / after. Buffers include indices and instance attributes. The texture column counts CPU pixel data. Points count available point vertices including pooled effects, which can be inactive. Driver allocations, materials and object overhead are excluded.

| Stage | Geometry bytes | Texture bytes | Points |
| --- | ---: | ---: | ---: |
| River | 4669280 / 3377825 | 1826816 / 1826816 | 196 / 196 |
| Wind | 4746000 / 3882168 | 1992704 / 1992704 | 550 / 550 |
| Moth | 4303080 / 3322518 | 1734656 / 1734656 | 458 / 458 |
| Glowing Forest | 6102774 / 4028291 | 1992704 / 1992704 | 1318 / 980 |
| Crystal Cave | 4012141 / 3196434 | 2177024 / 2177024 | 1235 / 1207 |
| Frozen Forest | 5600738 / 4415490 | 2084864 / 2084864 | 1906 / 1906 |
| Tree of Life | 5239843 / 3759426 | 2048000 / 2048000 | 1212 / 987 |
| Still Marsh | 4911003 / 3344201 | 1697792 / 1697792 | 218 / 218 |
| Wind Cliffs | 3826888 / 3063306 | 1605632 / 1605632 | 409 / 409 |
| Echo Cavern | 3542213 / 2952378 | 1587200 / 1587200 | 661 / 627 |
| Dawn Summit | 4681635 / 3551920 | 1746944 / 1746944 | 1224 / 1224 |
