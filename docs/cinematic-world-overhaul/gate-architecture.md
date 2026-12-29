# From map row to playable route

[destinations.ts](../../src/levels/destinations.ts) joins the existing level objects to a region, unique ID, display name, environment colour and arch position. The first eleven entries use the `original.` namespace. The next eight use the following pairs.

| Physical ID | Physical ID | Shared durable key | World coordinates (±X, Z) |
| --- | --- | --- | --- |
| `dawn.rain-gardens` | `depths.luminous-caverns` | `meadow-12` | 26.8, 0.48 |
| `dawn.amber-conservatory` | `depths.crimson-silk` | `meadow-13` | 31.1, −1.72 |
| `dawn.moonshadow-observatory` | `depths.astral-ocean` | `meadow-14` | 35.4, −1.72 |
| `dawn.sea-of-memories` | `depths.ember-depths` | `meadow-15` | 39.7, 0.48 |

Dawn uses negative X. Depths uses positive X. The pair's rank is still the level number. The one-based `data-gate` attributes 16–19 belong to the map only. The qualified `data-destination` and Three portal name identify the route across the two presentations. The API catalog remains fifteen levels long.

## Entry and return

1. [Home interactions](../../src/game/home.ts) and [the map](../../src/ui/map.ts) use the same ordered destinations. [canEnter and destinationState](../../src/game/destinations.ts) resolve access, the resume stone, the completion mark and the flower for each.
2. A physical approach arms the existing latch outside the gate circles and triggers on grounded entry at height zero within 0.78 units. Menu selection checks the same access rule. The selected level object determines the actual Journey in Run.
3. [main.ts](../../src/main.ts) uses the level object's identity to find its destination again. On completion it records the milestone before starting the ending. The entry arch or menu can return early without granting a clear. Return places the walker 1.16 units in front of the appropriate gate, outside the latch radius.
4. The old `elowisp.paths` preference influences the compass. All nineteen approaches stay available in the same scene. Graphics rebuilds draw the current state.

[Destination tests](../../tests/destinations.test.ts) cover the nineteen-to-fifteen mapping, every access rank, the front walking lane, distinct radii and return positions. The [forest browser fixture](../../scripts/forest-views.mjs) exercises touch, focus, labels and both viewport shapes.
