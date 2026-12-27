# Elowisp · A view through the forest

[Art direction and implementation](art-direction.md) · [Playing each route](routes.md) · [Performance and tests](validation.md) · [Reproduce](reproduction.md) · [Changed files](changes.md)

In **Glowing Forest**, climb past the spring to the hidden flower. An elder tree leans in from the left. Through the fork you can follow the water from the old aqueduct to the opposite bank. To the right, a clear patch of sky holds the moon. The mushroom and the next socket are visible even on a narrow screen.

**Left** is the main branch after the obstacle update at `086b3a4`. **Right** is the revised forest from [#19](https://github.com/Arasherr1/Elowisp/pull/19) at `add7a16`. Both views follow the same input on a 390 × 705 touch viewport.

![Original dense canopy and revised moonlit clearing](moon.webp)

## Three more crossings

| Tree of Life | Still Marsh |
| --- | --- |
| [![First autumn socket](amber.webp)](amber.webp) | [![Companion waiting on the stump](cypress.webp)](cypress.webp) |
| Staggered maple limbs open the view to the old tree and stone span. A broken shelf runs below the playable lip. | A channel between the reeds leads the eye to the ruined columns. The companion sits above the waterline. |

**Wind Cliffs** has two scales of bridge. The distant span crosses a continuous wall of rock. The playable deck keeps the transverse boards, fitted supports, pegs and warning stripe from the [obstacle update](../art/README.md). The compact wind display leaves more sky above the clue.

![Playable deck during a gust](gust.webp)

## All eleven routes

Each sheet reads **top row before, bottom row after**. Read from left to right for the start, a middle checkpoint and the final checkpoint sampled. Some stages have several stones at the same world position. [Matched coordinates and counters](coverage.md) record the actual stops. The last column identifies the landmark to check while moving.

| Gate | Portrait | Landscape | Look for |
| --- | --- | --- | --- |
| 1 · River | [360 × 640](stage-1.webp) | [844 × 390](wide-1.webp) | Long willow sprays and the aqueduct through the gap |
| 2 · Wind | [Portrait](stage-2.webp) | [Landscape](wide-2.webp) | Bent tree crowns pointing past the windmills |
| 3 · Moth | [Portrait](stage-3.webp) | [Landscape](wide-3.webp) | Broken piers bedded in the sandstone |
| 4 · Glowing Forest | [Portrait](stage-4.webp) | [Landscape](wide-4.webp) | The lower spring, giant caps and recessed cascade |
| 5 · Crystal Cave | [Portrait](stage-5.webp) | [Landscape](wide-5.webp) | Separate seams of standing crystal |
| 6 · Frozen Forest | [Portrait](stage-6.webp) | [Landscape](wide-6.webp) | Snow-heavy firs framing an unbroken ice shelf |
| 7 · Tree of Life | [Portrait](stage-7.webp) | [Landscape](wide-7.webp) | Copper crowns opening out to the heart |
| 8 · Still Marsh | [Portrait](stage-8.webp) | [Landscape](wide-8.webp) | Cypress knees and pools beside the ferries |
| 9 · Wind Cliffs | [Portrait](stage-9.webp) | [Landscape](wide-9.webp) | The quiet hollow under the suspension bridge |
| 10 · Echo Cavern | [Portrait](stage-10.webp) | [Landscape](wide-10.webp) | Receding violet arches behind the mirrors |
| 11 · Dawn Summit | [Portrait](stage-11.webp) | [Landscape](wide-11.webp) | The summit divide above low drifting clouds |

## Return to the forest

[Three views of the gate wings](homes.webp) show how the branches frame the return paths. The far wing below leads to the restored garden. Its awakened sites use existing save records.

![Garden at the end of the eastern wing, before and after](garden.webp)

The [Dawn Summit ending and return, with spoilers](dawn.webp) from the first art pass follows the companion from the final pair of roots to the forest gates.

## Gameplay and art checks

The root wall in the third puzzle of Tree of Life already existed on the base branch. Here it is during the new art pass. Follow the two rows in order through rest, activation, parting, open path, warning and closure.

![Six states of the living root](roots.webp)

- [Tree silhouettes](silhouettes.webp) show the nine tree habits without texture or lighting.
- [Grayscale](values.webp) isolates value contrast at the four phone approaches.
- [Playwright WebKit on Linux](webkit.webp) shows the companion controls in portrait and landscape.
- [Graphics tiers](detail.webp) compare Low, Medium and High from top to bottom at the same middle checkpoints.
- [Integrated measurements](integrated.md) and the [buffer inventory](integrated-buffers.md) separate geometry cost from browser timing.

The paired frames, grayscale strip and six root states use the integrated builds. The separate ending, WebKit and tier studies document the first pass before the recent obstacle update. These earlier frames show different puzzle trim. All images are local gameplay captures or diagnostic renders of game geometry. The compressed copies in this directory stay outside the production assets.
