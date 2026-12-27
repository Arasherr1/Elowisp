# Scene storage

High detail at entry, including offscreen geometry. Each pair reads before / after. Buffers include indices and instance attributes. The texture column counts CPU pixel data. Points count available point vertices including pooled effects, which can be inactive. Driver allocations, materials and object overhead are excluded.

| Stage | Geometry bytes | Texture bytes | Points |
| --- | ---: | ---: | ---: |
| River | 3443081 / 3419102 | 1826816 / 1826816 | 196 / 196 |
| Wind | 4020904 / 3998461 | 1992704 / 1992704 | 550 / 550 |
| Moth | 3239576 / 3217517 | 1734656 / 1734656 | 458 / 458 |
| Glowing Forest | 4263629 / 4239650 | 1992704 / 1992704 | 980 / 980 |
| Crystal Cave | 3355630 / 3333571 | 2177024 / 2177024 | 1207 / 1207 |
| Frozen Forest | 4378378 / 4354399 | 2084864 / 2084864 | 1906 / 1906 |
| Tree of Life | 3981028 / 3958585 | 2048000 / 2048000 | 987 / 987 |
| Still Marsh | 3326226 / 3302247 | 1697792 / 1697792 | 218 / 218 |
| Wind Cliffs | 3007574 / 2985131 | 1605632 / 1605632 | 409 / 409 |
| Echo Cavern | 2786000 / 2763941 | 1587200 / 1587200 | 627 / 627 |
| Dawn Summit | 3493882 / 3471439 | 1746944 / 1746944 | 1224 / 1224 |
| Forest, all gates | 5499153 / 5691846 | 55296 / 55296 | 104 / 104 |
