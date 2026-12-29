# Obstacle design catalog

Baseline 602f999. Numbers are stage ordinals, H is the playable home. Count one functional site once per role. A platform can also carry a socket or a checkpoint. Repeated visits, poses, particle slots, individual planks, individual ray segments and triangles are excluded. For a spawn, count each authored spawn slot. Instance keys are stage / row ID / zero-based declaration index. The source index and dimensions come from the corresponding meadow-N definition and the owner below, in world units. H uses the order of gates and spots. The following [verification ledger](verification.md) links the roles to their screen evidence. Counts are checked by [obstacle-coverage.test.ts](../../tests/obstacle-coverage.test.ts).

## Shared routes

| ID | Stages · sites | State owner → rendering source (relative to src) | Limits, state and art treatment |
| --- | --- | --- | --- |
| bank | 1–15 · 81 | game/run.floor → render/meadow.banks | Rectangles w×d at y, including four raised or hidden approaches. Keep grass inside the rim, layer wet rock on the actual edge. Ground beyond a ledge gives no support. |
| target | 1,2,8,11,14 · 14 | game/run.land, game/aim → render/meadow | Round stone w/2, throw snap w×.72. Flat diamond becomes a recessed compass, distinct perch socket where occupied. |
| hop | 2 · 2 | game/wind, game/aim → render/meadow | Ø1.48 and 1.6 short steps. Bare tread, weathered sides. Never advertise as assisted light targets. |
| safe | 1–15 · 73 | game/run.stone → render/models/stone | 75 save indices, last three Moth rounds share x=23. Original lane ±.65/±.95 or later x−.49 and elevation ±.25. Broken seal closes with two leaves. |
| arch | 1–15,H · 47 | game/gates, game/run, game/home → render/world, render/home, render/models/gate | 15 return gates r.8, 13 exit arches r.9 (Moth arrival scripted), 19 forest gates r.78. Re-arm on departure. Carved jambs, lit threshold, locked and completion marks. |
| bloom | 1–15 · 15 | game/run.revealed, flower → render/models/blossom | r.82, height tolerance .85. Secret, unfurl, collect, persist. Preserve curved petals. Ground the calyx and the two early concealment leaves. |
| light | 1–15 · 15 | game/light, game/aim → render/magic, render/traces | One light per run. Grab 1, held shield 2, placed radius 3, throw 2–7 before wind. Keep core, landing validity and trajectory above scenery. Flight, stolen, lost and recall use authoritative positions. |
| lily | 1,2,8 · 23 | game/light.Bud, game/marsh.rows → render/magic, render/marsh | 14 r.9 open .30 s, close after 1.5 s with .5 s warning. 9 r1.04 across 4 timed rows. Separate ribbed pad from folding petals. Keep marked return lily. |
| ferry | 1,8,11 · 3 | game/run, game/marsh, game/dawn → render/world, render/marsh, render/dawn | Support radii .78, 1.12, 1.11. Light carrier, two-leg boat, thawed skiff. Different leaf rims and trim. Follow actual pose, bend, docking and restart. |
| eclipse | 1,2 · 2 | game/enemies.Eclipse → render/world | x35/20, 2 s warning then 9/10 s. Incoming shadow, readable boundary, release. |
| crawler | 1,2 · 4 | game/enemies.Crawler → render/world | Encounter spawn pairs. Contact <.46 below .57, stun 3 s within .93. Tucked feet, protective quills, bright eyes and compressed stun. |
| gust | 2,9,11 · 3 | game/wind, cliffs, dawn → render/wind, cliffs, dawn | Drift up to 2, flags on 10 s cycle, dawn 4.5 s cycle. Keep direction at reduced motion. Sundial at x33 and 7 cliff flags are indicators. |
| thief | 2,9 · 2 | game/thief, game/cliffs → render/wind, cliffs | Patrol, steal within .3, recover within .75 after head start. Lure 4.1 s on cliffs, call beyond x18.42. Articulated tail, mask and woven scarf. |
| ram | 3,10 · 2 | game/ram → render/ram | Locked lane, 1 s windup, charge, return, contact r.54 below .62. Distinct horn bands and hooves. Preserve knockback and charge. |
| fracture | 3 · 2 | game/ram.block → render/ram | Main stop x7.08, side z−.77 at 4.8<x<6.55. Replace plain grey blocks with split sandstone and keyed seams. Break into low rubble. |
| balance | 3 · 1 | game/ram.Ramp → render/summit | 4.5×1.7, tip lift 1.8 in .65 s, hold 1 s. Ribbed leaf, anchor and tip with baby moth guide. |
| moth | 3 · 1 | game/boss → render/summit, models/moth | Warning 1.2/1/.8 s, dive .32 s, radius 1.1, 2 s recovery. Fixed danger footprint, inward teeth, landing chevron, peaceful ride. |

## Light relays and companions

| ID | Stages · sites | State owner → rendering source | Limits, state and art treatment |
| --- | --- | --- | --- |
| socket | 4–7 · 17 | game/puzzle.Relay → render/puzzles | Ground light r.78, vertical .42. Includes falls. Recessed gold well, leaf-shaped seat and segmented charging rim. Heart counted separately. |
| cap | 4,6,7,9 · 7 | game/puzzle, cliffs → render/puzzles, cliffs | Six r.73 light springs, cliff jump r.97 with gust and friend. Fluted gills, crown and direction markings. |
| weave | 4,5,6,7 · 12 | game/puzzle.Relay.floor → render/puzzles | Six vine, five prism and one spirit deck. Exact span and slope, width 2.08. .58 s growth. Temporary 7.5/3.35 s or latched. Shrink warning markers only. |
| guide | 4 · 1 | game/puzzle.Relay.solved → render/puzzles | At x25.6, decorative butterfly leads over permanent spirit deck. Sleeping and unfolded wings. |
| mirror | 5,7,10,11 · 17 | game/puzzle, game/optics → render/puzzles, render/optics | 12 early and five companion quarter turns. Reach 1.26/1.78, tap 36/34 CSS px. Bezel, rotation axis, visible arrow. |
| receiver | 5,7,10,11 · 10 | game/puzzle, echo, dawn → render/puzzles, echo, dawn | Five early, four echo, one dawn. Trace endpoints, lotus aperture. Separate hit, latch and source power. |
| secret-ray | 5,10 · 2 | game/puzzle.trace, echo.rays → render/puzzles, echo | Vault x20 z−2.45 and submerged reflection x12 z4.25. Refracted star stays separate from the walkable land. |
| beam | 5,7,10,11 · 7 | game/puzzle.trace, game/optics → render/puzzles, optics | Five circuits and two chapter ray sets. Follow each real segment, including misses, cycles and split. Narrow cores and directional notches. |
| ice-wall | 6 · 6 | game/puzzle.Relay → render/puzzles | Five walls ±.45 and side waterfall width 3.8. Melt 1.12 s, held open, refreeze after 2.65 s clear. Opaque boundary until passable. |
| slip | 6 · 3 | game/puzzle.motion → render/puzzles | Strip dimensions from map.ice. Striated glaze and fractured rims only within the slippery rectangles. |
| root-wall | 7 · 1 | game/puzzle.Relay.phase → render/models/roots | x41.35 ±.45. Heat, part, warn, curl shut or latch. Branch seam follows warmth, clearance follows growth. |
| knots | 7 · 3 | game/puzzle.roots → render/puzzles | Three checkpoint knots, ordinal stars at y+.12, persist on restore. |
| heart | 7 · 1 | game/puzzle.heart → render/puzzles | x57. Three earned roots enable socket, 1.7 s dwell. Three-part crown and warm core. |
| perch | 8–15 · 29 | game/journey.Companion → render/journey | Four stump tops and a side perch, four posts each for 9–11, then 2, 1, 8 and 1 for 12–15. Range 7, tap 32 px, tether 10 or 13.6. Distinguish selected, occupied and powered with wings. |
| reeds | 8 · 1 | game/marsh → render/marsh | Rear row x11.55 opens for the secret. Fold fringe back, keep pads visible. |
| suspension | 9 · 1 | game/cliffs.bridge → render/cliffs | x3.95–10.3, ±.91. Lee or rim activates. Separate loose hanging ropes from continuous taut floor. |
| pursuit | 9 · 1 | game/cliffs → render/cliffs | x14.35–20.45, ±.88. Lure stop x16.56, recall stripe x18.42. Reinforced timber and safety posts. |
| shelter | 9,11 · 4 | game/cliffs, dawn → render/cliffs | Three cliff windbreaks and one dawn lee. Stone behind the safe posts. Exposed post has no shelter. |
| splitter | 10 · 1 | game/echo.split → render/echo | x12 z−1.58. Twin refracting faces on a fixed cradle, two real exits. |
| shutter | 10 · 3 | game/echo.open, passed → render/echo | x6.58,21.31,33.85. Stop −.49, latch +.29. Portcullis clears immediately when passable. Floor shoes remain in place. |
| echo-deck | 10 · 1 | game/echo.bridge → render/echo | x15–20.51 ±1.06. Keep retreat path separate from energized receiver. |
| carriage | 10 · 1 | game/echo.heavy → render/echo | Heavy mirror x28.5→30. Track x31.2 and hoof cue. Socket latches at alignment. No rotation arrow for player input. |
| thaw | 11 · 1 | game/dawn.heat, ride → render/dawn | 1.06 s thaw and 6.8 s crossing. Frost sheath and timed leaf rim. |
| ice-route | 11 · 1 | game/dawn.iceEdge → render/dawn | Barrier x17.58, ice x17.85 to advancing edge ±1.19. 1.25 s focus and 4.9 s crossing. Lock, melt, recall, freeze, cross. |
| twins | 11 · 1 | game/dawn.roots → render/dawn | Hold right root r.97 with powered left post 1.08 s. Path x35.1–37.57 ±1.79 rises 1.12. Separate paired sigils and branching stairs. |
| sapling | 11 · 1 | game/dawn, run.complete → render/dawn | Exit x40.65 at y1.12, sapling behind. Twin star and bloom follow completion. |
| beds | H · 7 | game/home, save → render/garden, woods | Two mushrooms, two leaf sites, three lanterns. Grab 1, spring r.57. Differentiate planting and lasting awakening after lift. |
| glade | H · 2 | game/homeSurface → render/garden, glades | Two optional routes, each with a spring ledge r1.12, leaf span ±.82 and end island r1.22. Curved permanent approaches remain independent. |

## Beyond the Dawn

| ID | Stage · sites | Source | Reading and recovery |
| --- | --- | --- | --- |
| valve | 12 · 5 | game/rain → render/rain | Leaf orientation selects a marked channel. Only connected water moves. |
| basin | 12 · 5 | game/rain → render/rain | Rising water, unfurling plants and a level band. Includes the secret nursery. |
| seed | 13 · 9 | game/amber → render/amber | Cycle a pot between low sprout, stepped vine and canopy. Occupied steps cannot be withdrawn. |
| dial | 14 · 3 | game/moon → render/moon | Turn a celestial pointer before sending the companion. |
| projection | 14 · 7 | levels/meadow-14 → game/moon | Piecewise shadow ribbon. Solid edge when lit, warns on recall. Includes the balcony. |
| recorder | 15 · 3 | game/memory → render/memory | Shell and outlined pearls. Confirm at the final node, clear at the shell. |
| fragment | 15 · 3 | levels/meadow-15 → game/memory | Turn leaf, branch and moon to restore three islands. |
| remembrance | 15 · 8 | game/memory → render/memory | Seven inlaid spans and a side bridge. The last shadow also requires a wing. |

## The Depths

Four additional routes have independent forest frames in H and share the classic access ranks and garden flower IDs. Their in-stage portals are counted separately below. The 25 samples in a crossing never count as separate platforms.

| ID | Route · sites | State owner → renderer | Reading and recovery |
| --- | --- | --- | --- |
| depth-bank | 12–15 · 24 | levels/depths → render/depths/scenery | Five permanent terraces and a flower shelf per route. |
| depth-stone | 12–15 · 12 | game/run → render/world | Three checkpoints per route. Only dry arrivals with the light can persist. |
| depth-wing | 12–15 · 20 | game/journey → render/journey | Four main perches and a rear bloom spur. Gold wings identify the selected post. |
| depth-seal | 12–15 · 16 | game/depths → render/depths/crossings | One stripe before two. Use the hand or E while the companion powers the wing. |
| depth-flow | 12 · 4 | game/depths → render/depths/crossings | Stream steers, accelerates and drains. Read continuous edges and seconds. |
| depth-silk | 13 · 4 | game/depths → render/depths/crossings | Held tension supports the deck. Its hanging cross-member follows the sway. |
| depth-bell | 14 · 4 | game/depths → render/depths/ocean | First disc launches on approach. Jump on later caps. A committed ride reaches land. |
| depth-crust | 15 · 3 | game/depths → render/depths/crossings | Dark plates and white rails are safe. Heat returns as the segmented border drains. |
| depth-updraft | 15 · 1 | game/depths → render/depths/fire | The final thermal catches the walker and leads to the guardian. |
| depth-spur | 12–15 · 4 | game/depths → render/models/blossom | A latched side path gives the player a safe return. |
