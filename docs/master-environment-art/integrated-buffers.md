# Scene storage

High detail at entry, including offscreen geometry. Each pair reads before / after. Buffers include indices and instance attributes. The texture column counts CPU pixel data. Points count available point vertices including pooled effects, which can be inactive. Driver allocations, materials and object overhead are excluded.

| Stage | Geometry bytes | Texture bytes | Points |
| --- | ---: | ---: | ---: |
| River | 4734437 / 3443081 | 1826816 / 1826816 | 196 / 196 |
| Wind | 4884696 / 4020904 | 1992704 / 1992704 | 550 / 550 |
| Moth | 4220110 / 3239576 | 1734656 / 1734656 | 458 / 458 |
| Glowing Forest | 6374490 / 4263629 | 1992704 / 1992704 | 1318 / 980 |
| Crystal Cave | 4171436 / 3355630 | 2177024 / 2177024 | 1235 / 1207 |
| Frozen Forest | 5586047 / 4378378 | 2084864 / 2084864 | 1906 / 1906 |
| Tree of Life | 5483927 / 3981028 | 2048000 / 2048000 | 1212 / 987 |
| Still Marsh | 4891380 / 3326226 | 1697792 / 1697792 | 218 / 218 |
| Wind Cliffs | 3830803 / 3007574 | 1605632 / 1605632 | 409 / 409 |
| Echo Cavern | 3375825 / 2786000 | 1587200 / 1587200 | 661 / 627 |
| Dawn Summit | 4623431 / 3493882 | 1746944 / 1746944 | 1224 / 1224 |
