# Scene storage

High detail at entry, including offscreen geometry. Each pair reads before / after. Buffers include indices and instance attributes. The texture column counts CPU pixel data. Points count available point vertices including pooled effects, which can be inactive. Driver allocations, materials and object overhead are excluded.

| Stage | Geometry bytes | Texture bytes | Points |
| --- | ---: | ---: | ---: |
| Home | 6741169 / 7826125 | 55296 / 55296 | 104 / 180 |
| River | 3419102 / 3575726 | 1826816 / 1826816 | 196 / 576 |
| Wind | 3998461 / 4128301 | 1992704 / 1992704 | 550 / 930 |
| Moth | 3217517 / 3403517 | 1734656 / 1734656 | 458 / 838 |
| Glowing Forest | 4239650 / 4835446 | 1992704 / 1992704 | 980 / 1360 |
| Crystal Cave | 3630959 / 3842879 | 2177024 / 2177024 | 1399 / 1779 |
| Frozen Forest | 4354399 / 4656175 | 2084864 / 2084864 | 1906 / 2286 |
| Tree of Life | 3958585 / 4174825 | 2048000 / 2048000 | 987 / 1367 |
| Still Marsh | 3302247 / 3481911 | 1697792 / 1697792 | 218 / 598 |
| Wind Cliffs | 2985131 / 3089051 | 1605632 / 1605632 | 409 / 789 |
| Echo Cavern | 2900513 / 3043313 | 1587200 / 1587200 | 723 / 1103 |
| Dawn Summit | 3471439 / 3641887 | 1746944 / 1746944 | 1224 / 1604 |
| Rain Gardens | 3723245 / 3723245 | 1882112 / 1882112 | 211 / 211 |
| Amber Conservatory | 4140641 / 4140641 | 1977344 / 1977344 | 461 / 461 |
| Moonshadow Observatory | 2325649 / 2325649 | 2060288 / 2060288 | 207 / 207 |
| Sea of Memories | 3341246 / 3341246 | 2203136 / 2203136 | 212 / 212 |
| Luminous Caverns | – / 3807120 | – / 1601536 | – / 892 |
| Crimson Silk | – / 2952210 | – / 1601536 | – / 602 |
| Astral Ocean | – / 3177546 | – / 1601536 | – / 6324 |
| Ember Depths | – / 1754152 | – / 0 | – / 830 |
