# Rendering budgets by view

Each cell gives **draw calls / rendered triangles** from the canvas in Chromium. The first two columns of measurements take separate maxima across three checkpoints at both 360 × 640 and 844 × 390 on High. The next three use the same middle checkpoint at 360 × 640. The last column takes separate maxima across all seven screen sizes, including desktop and tablet, and the three mobile quality samples.

| Stage | Base peak | Update peak | Low | Medium | High | All updated views |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| River | 39 / 55,631 | 54 / 65,555 | 32 / 22,195 | 37 / 32,072 | 37 / 44,087 | 54 / 65,555 |
| Wind | 43 / 57,861 | 63 / 69,465 | 39 / 24,416 | 44 / 37,447 | 44 / 49,819 | 63 / 69,465 |
| Moth | 45 / 59,804 | 59 / 67,438 | 35 / 28,496 | 40 / 38,100 | 40 / 48,839 | 59 / 67,438 |
| Glowing Forest | 35 / 62,301 | 54 / 75,569 | 39 / 37,249 | 44 / 50,625 | 44 / 62,575 | 54 / 75,569 |
| Crystal Cave | 34 / 38,516 | 56 / 51,614 | 39 / 23,619 | 42 / 29,974 | 42 / 35,477 | 56 / 51,614 |
| Frozen Forest | 36 / 52,273 | 54 / 61,761 | 35 / 24,597 | 38 / 29,800 | 39 / 36,704 | 54 / 61,761 |
| Tree of Life | 38 / 64,375 | 53 / 73,183 | 35 / 24,564 | 40 / 34,521 | 40 / 45,362 | 53 / 73,183 |
| Still Marsh | 53 / 58,712 | 68 / 73,234 | 47 / 29,514 | 51 / 38,924 | 51 / 51,043 | 68 / 73,234 |
| Wind Cliffs | 50 / 56,129 | 68 / 66,359 | 44 / 31,936 | 49 / 41,934 | 49 / 52,310 | 68 / 66,359 |
| Echo Cavern | 42 / 37,167 | 63 / 50,681 | 43 / 22,366 | 46 / 28,729 | 46 / 34,771 | 63 / 50,681 |
| Dawn Summit | 45 / 46,190 | 64 / 55,211 | 41 / 23,846 | 43 / 27,162 | 44 / 35,769 | 64 / 55,211 |

The capture script checked all 143 updated views against the 100 draw and 150,000 triangle ceilings. The highest counts in those views were 68 / 75,569. The 66 original and updated pairs have matching player coordinates. The additional desktop, tablet and phone views use the same middle stones. The 11 High comparison stops were sampled again after separating the shore landmark seeds.

These are individual views. They exclude the central hub, menu and end cinematics. See the [separate performance run](after.md) for timings, additional viewpoints and repeated scene loads.
