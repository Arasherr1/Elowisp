# Route and checkpoint review

[Gallery](README.md) · [Art direction](art-direction.md) · [Validation](validation.md)

Difficulty here describes the expected coordination at the harder part of a route. No player telemetry was collected. The numbers are existing checkpoint x positions, in save order. Repeated coordinates in Moth recover different encounter states. Scene art never writes them.

| Route and purpose | Main task and secondary challenge | Recovery points | Phone risk and response |
| --- | --- | --- | --- |
| **1 · River** · discovery | Easy. Teach carrying, throwing and jumping between lilies. Combine them on the ferry. | 0, 4.65, 10.2, 17.2, 22, 33.7, 44 | Bright water can compete with a gold target. Group the pads and highlights around the bank, with still water and a view to the aqueduct between groups. |
| **2 · Wind** · confidence | Moderate. Read the direction and change throw timing. Watch the thief near the exit. | 0, 5.6, 14, 21, 27.6, 33, 43, 55 | Losing sight of a mill makes direction harder to read on a narrow screen. Leave three mill corridors between leaning boughs. Keep the wind display above contextual help. |
| **3 · Moth** · tension and release | Higher. Observe telegraphs, guide the ram and time successive flights. | 0, 9.5, 19, 23, 23, 23 | A bright sunset can hide warning shapes. Keep the arena open above the dark rock shelf. Seat broken arches on complete, shadowed piers. |
| **4 · Glowing Forest** · wonder | Moderate. Spring to the upper flower, place the star and cross before the leaves drain. | 0, 8.5, 19, 35.3, 52.5 | The upper branch and lower socket share the screen. A left-hand elder and a gap below the moon show both elevations. The portrait jump control moves inward from the socket. |
| **5 · Crystal Cave** · concentration | Increasing. Turn one facet, visit a side vault, then align up to four prisms. | 0, 15.2, 31.3, 51, 67.1 | Decorative facets can resemble the active mirror. Cluster single-hue crystals along a shared seam, with broad breaks between waterfalls. Preserve the bright receiver and directional markers. |
| **6 · Frozen Forest** · patience | Higher. Thaw locks, slide, find the waterfall and cross before refreezing. | 0, 9, 21.8, 31.5, 40.3, 54.4 | Pale trees can merge with a solid ice obstacle. Frame cold shelves with dark fir branches, snags and open sky. Keep the ice wall, its actual grip and the original warning. |
| **7 · Tree of Life** · restoration | Higher. Combine a timed vine, a mirror circuit and the retracting third root before returning light to the heart. | 0, 18.5, 35.4, 49.3 | Gold bark, light and the socket can overlap. Asymmetric maples yield to an open approach to the heart. The third wall uses the existing living roots, with normal footing. |
| **8 · Still Marsh** · trust | Moderate. Station the companion, hand off one light, time lily rows and steer the two-part ferry. | 0, 11.5, 25 | Reeds can hide the next stump. Leave lanes between coves and keep the intentionally revealing fringe separate from decorative reeds. Broken pillars sit beyond open water. |
| **9 · Wind Cliffs** · coordination | Higher. Shelter the companion, lure the thief from its branch and use the two gust directions. | 0, 11.5, 22.5 | The second deck must read as a crossing. Give it grain, edge pegs, a continuous beam and the gold warning stripe. Gap the wind-shaped trees around the distant suspension spans. |
| **10 · Echo Cavern** · shared attention | Higher. Use two sources to power receivers and direct the ram toward the heavy mirror. | 0, 9.45, 23.8 | Competing mineral tips can hide the beam split. A low leaning mineral seam leaves a view to the nested violet arch. Short side falls replace the repeated cascade wall. |
| **11 · Dawn Summit** · reunion | Higher. Combine a thawed ride, shelter, two mirrors and simultaneous roots. Return to the restored garden. | 0, 12.32, 26.37 | Dense snow and the brightening sky can wash out the companion. Keep dark isolated firs and snags below the purple divide. Retain the existing sunrise, final flower and save timing. |

## Progression and return

The first seven gates move from direct throws to timing, branching paths and combined puzzles. The last four revisit those skills through companion commands. Each set starts with a short approach before an exposed crossing. Repeated failure, pause, reload, falling during a timed action and revisiting an opened gate must leave the player able to retry.

The restored garden already supports replay, hidden flowers, planting, awakened locations, lantern responses and a visible return from Dawn Summit. The update frames those places with changing tree groups and keeps the original garden rewards. There is no new collectible tier, unlock condition, stage or recurring task. [Level data](../../src/levels/catalog.ts), checkpoint indices, recovery rules, client cache format and server schema remain unchanged.
