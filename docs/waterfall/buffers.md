# Scene storage

High detail at entry, including offscreen geometry. Each pair reads before / after. Buffers include indices and instance attributes. The texture column counts CPU pixel data. Points count available point vertices including pooled effects, which can be inactive. Driver allocations, materials and object overhead are excluded.

| Stage | Geometry bytes | Texture bytes | Points |
| --- | ---: | ---: | ---: |
| River | 3419102 / 3419102 | 1826816 / 1826816 | 196 / 196 |
| Wind | 3998461 / 3998461 | 1992704 / 1992704 | 550 / 550 |
| Moth | 3217517 / 3217517 | 1734656 / 1734656 | 458 / 458 |
| Glowing Forest | 4239650 / 4239650 | 1992704 / 1992704 | 980 / 980 |
| Crystal Cave | 3333571 / 3630959 | 2177024 / 2177024 | 1207 / 1399 |
| Frozen Forest | 4354399 / 4354399 | 2084864 / 2084864 | 1906 / 1906 |
| Tree of Life | 3958585 / 3958585 | 2048000 / 2048000 | 987 / 987 |
| Still Marsh | 3302247 / 3302247 | 1697792 / 1697792 | 218 / 218 |
| Wind Cliffs | 2985131 / 2985131 | 1605632 / 1605632 | 409 / 409 |
| Echo Cavern | 2763941 / 2900513 | 1587200 / 1587200 | 627 / 723 |
| Dawn Summit | 3471439 / 3471439 | 1746944 / 1746944 | 1224 / 1224 |
