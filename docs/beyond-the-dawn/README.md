# Elowisp · Beyond the Dawn

Dawn Summit now opens a path to four more journeys. A save that completed the original eleven stages starts here with Rain Gardens available. Open the forest map or walk to the new doors in the outer glades. Finishing a journey leaves a keepsake at its door. Every flower is optional.

| Journey | Mission | Secret | Forest keepsake |
| --- | --- | --- | --- |
| [12 · Rain Gardens](rainflower.png) | Guide rain to three terraces and open the Rainflower. | Dewdrop Bloom behind the falls | Fountain |
| [13 · Amber Conservatory](seed-tree.png) | Reopen the greenhouse roof above the Seed Tree. | Amberheart Bloom on a raised balcony | Amber nursery |
| [14 · Moonshadow Observatory](moths.png) | Cast a path to the lost moths and align the lantern. | Crescent Bloom on the far projection | Moths at a lantern |
| [15 · Sea of Memories](first-dawn.png) | Reconstruct the first dawn with a companion and an echo. | Memory Bloom beyond the second shell | Memory Lantern |

| Rainflower | Open roof | Celestial lantern | First dawn |
| --- | --- | --- | --- |
| ![Water spills from the Rainflower](rainflower.png) | ![Awake Seed Tree](seed-tree.png) | ![Moths circling the lantern](moths.png) | ![The echo and the dawn](first-dawn.png) |

[Portrait play](play.jpg) · [Landscape play](landscape.jpg) · [Side routes](flowers.jpg) · [Restored forest](home.jpg) · [Completed map](completed.png)

The gallery uses local Chromium captures with isolated saves. The home sheet shows returns from each gate on a fully restored fixture. The individual mission frames come from a consecutive playthrough. Sheets group browser frames with small gutters.

## How to play and recover

Keep the star in hand for an interaction. Use the existing hand button or **E**. **Stay** or **C** sends the companion with the one transferable star. **Come** calls it back. Reach safe ground together to save a solved crossing. Use the near gate to return to the forest and access the map. A fall restores the last stone with the star in hand and companion following.

| Journey | Choice and response | Safe return |
| --- | --- | --- |
| Rain | Turn leaves to send the stream left or right. Plant markings and rising water follow connected channels. Fill both branches separately, then light the high source while crossing to its seal. Power the last perch and step on the root seal. | Water stays in filled basins during a visit. Stones 1–3 reconstruct the first bed, the divided beds and the joined high terrace. Reopen the side stream to reach the nursery. |
| Amber | Cycle a pot through sprout, vine and canopy. Use vines to gain height, canopies for distance and a short sprout to admit sunlight. Power the paired pots and arrange the final three plants. | Occupied surfaces reject unsafe changes. Recall preserves the forms during play. Stones 1–4 restore the first climb, staircase, shutter and gear. A second vine reaches the balcony. |
| Moon | Choose wing posts and turn dials to align the silver-edged paths. A second projection at the crescent leads to the secret. Reunite the rings at the lantern. | Shadows warn for 1.35 seconds and stay supportive underfoot while you reach a bank. Stones 1–5 reconstruct the solved crossings. Ordinary shadows never count as floors. |
| Memory | Use the hand at a shell, walk the outlined pearls and confirm at the last pearl to loop. Return to the shell to cancel or erase, then record again. The fork has two valid routes. Restore the rain, branch and moon fragments. Send the last echo, then use Stay at the wing. | Bridges already earned at the first two shells stay open. Stones 1–5 preserve the two crossings and three fragments. The final crossing protects a player beyond the near shore during recall. Tap or jump to skip the 5.6 second dawn. Stone 6 restores daylight and the path home. |

## Simulation, artwork and persistence

- The existing fixed-step Run and Journey classes own movement and companion commands. The four meadow files in [src/levels](../../src/levels) supply stable IDs, banks, receiver shapes, landmarks and secret positions. Checkpoint decisions depend on solved milestones, position and safe ground.
- [Rain](../../src/game/rain.ts) follows a graph of channel endpoints and basins. [Amber](../../src/game/amber.ts) exposes plant surfaces as they grow. [Moon](../../src/game/moon.ts) and the renderer use the same authored sections for curved projections. [Memory](../../src/game/memory.ts) accepts only authored sequences of node IDs. One active echo interpolates between those nodes. Its receiver fires once per recording. It has no player collider, inventory or access to other triggers.
- Matching [render modules](../../src/render) build terrace gardens, copper roof galleries, moonlit rings and mirrored islands. They reuse the pixel buffer, procedural geometry, scene disposal and quality settings. New visual effects include rain, opening petals, rising seeds, a moth constellation and the echo dissolving over luminous roots. Web Audio adds four ambience profiles, interaction cues and a shared resolution phrase. See the [asset and engine inventory](inventory.md).
- Save data remains version 1. Catalog version 7 now advertises 15 gates. Old identifiers, seven planting sites, credentials and recovery semantics stay valid. Completing the last gate reaches rank 16. The scene derives each souvenir from completion rank exactly once. Collected flowers are saved separately. Live basin levels, plant motion, fading shadows and ghost paths are local to the visit.
- The existing Worker reads the catalog. Older clients receive a compatible projection. On a conflicting queued garden edit, preserve server plantings whose flowers the older cache never knew. A deliberate lift of a known flower still works. No schema migration, new binding or production configuration change is required.

## Verification

Run the following from the repository. Use a second shell for the browser checks while Vite runs. All walkthroughs use disposable credentials or a simulated profile.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run dev -- --host 127.0.0.1
```

```sh
CAPTURES=/tmp/elowisp-scenes node scripts/beyond-test.mjs
QUALITY=low node scripts/beyond-test.mjs
for n in 8 9 10 11 12 13 14 15; do node scripts/chapter-test.mjs "$n" || exit 1; done
for check in atlas-test gates-test touch-test settings-test landscape-test play menu-test portal-smoke; do
  node "scripts/$check.mjs" || exit 1
done
node scripts/performance.mjs http://127.0.0.1:5173/ /tmp/elowisp-performance.md
```

| Check | Evidence |
| --- | --- |
| Baseline | 366 Vitest cases in 39 files, typecheck, build and Dawn Summit browser smoke passed on 1f49a40. Main subsequently integrated the branch workflow in ee5a34f. |
| Final checks | All 477 Vitest tests in 46 files passed. TypeScript and Vite passed. The existing 508.65 kB Three.js chunk size advisory remains. The local release check matched 975,899 bytes, validated the manifest, checked index revalidation and verified an unauthenticated 401 with no-store. |
| Routes | High and Low Chromium runs completed all four from a returning rank-12 profile using keyboard movement and real touch button events. The script checks all 22 starting positions, writes every nonzero checkpoint, collects each flower, returns through all four exits and verifies the map and original planting after reload. Walkthroughs use controlled simulation time. |
| Recovery | Vitest covers both optional and direct solutions, invalid choices, lost support, falls, repeated inputs, checkpoint reconstruction and walking back from the last stone to each missed flower. Rendering tests check all detail tiers and disposal. |
| Manual checks | Inspected portrait and landscape frames. At 320×480 in Chromium, stepped through leaf and vine interactions, recalled the companion over a shadow and checked the warning. Cancelled and re-recorded the first echo, then crossed to the next stone. Full routes used automation. |
| Regression | All browser scripts listed above passed. The landscape test covers all 15 stages, rotation, charge cancellation, multi-touch and tab freeze. The chapter script ran for 8–15. Portal smoke checked selection and touch returns for all 15 using local built assets. |
| Persistence | Local disposable D1 API test passed, including recovery, stale writes, rank 16 and a restricted 11-gate view. No production services or player records used. |

The original landscape assertion expected eleven gates. The updated test checks fifteen and visits all of them. We also corrected an overly long movement in the test driver, replaced stale catalog expectations, fixed the outer pool ending in view of gates 14 and 15 and constrained narrow prompts. A failing regression test reproduced the premature recording prompt after an early Stay. The shell and the last pearl now ask for Come when the star is away. A local Worker retained stale asset paths across a rebuild and returned 404. Starting a fresh local instance against the new build resolved it.

## Browser measurements

[Original diagnostic](baseline.md) · [Expanded diagnostic](performance.md)

Chromium 156 with software SwiftShader, Vite development server, 360×640 touch at DPR 2. Stage rates use 13 native submission intervals per sample on High. These short samples vary with host load.

| Journey | Stone | Draws | Triangles | Scene build | Mean interval | Submissions/s |
| --- | --- | --- | --- | --- | --- | --- |
| Rain Gardens | 2 | 30 | 44,372 | 41.5 ms | 97.0 ms | 10.31 |
| Amber Conservatory | 3 | 41 | 40,820 | 53.8 ms | 77.7 ms | 12.86 |
| Moonshadow Observatory | 4 | 30 | 15,628 | 34.9 ms | 57.3 ms | 17.46 |
| Sea of Memories | 5 | 31 | 30,711 | 31.8 ms | 65.1 ms | 15.36 |

The home sample changed from 75.8 to 74.1 ms mean, 171.0 to 157.6 ms p95 and 13.20 to 13.50 submissions/s. First pixel readback went from 1,715 to 1,602 ms. At 844×390, the expansion entrances reached 60 draws and 61,835 triangles across the four samples. The restored forest used 67 draws and 123,579 triangles. These observations are within the 100-draw and 150,000-triangle budgets.

Two tours through all fifteen stages and home had matching live geometry and texture counts per scene. Collected JS heap ended at 12.44 and 13.19 MiB, compared with 11.18 and 11.87 MiB for two original eleven-stage tours. The sample cannot rule out slow growth. Physical iOS and Android GPU timing, audio balance on phone speakers, long sessions and first-time human completion times remain unmeasured. The software results fall below the mobile frame-rate targets.

Only the owner merges to main. The configured build connection publishes main automatically.
