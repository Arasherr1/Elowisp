# Creatures and their gameplay anchors

## The singer and the carrier

[Astral Ocean](stage-astral-ocean.md) separates two jobs. The whale responds to the Song. A jelly carries the player. Preserve the following scene names when editing the models.

| Scene object | Animation authority | Invariant |
| --- | --- | --- |
| `tide-singer` | Thirteen route keys, crossing progress, pressure, ride and the ending's `farewell` | The whale can bank, dive and leave without moving the passenger. |
| `bell-ferry` | The active lift in [Depths](../../src/game/depths.ts) | Its centre follows player X and Z. Its crown meets the feet at `ferry.position.y + 0.73 * ferry.scale.y`. |
| `moon-jellies` and `rose-jellies` | Instanced ambient schools | Scenic offsets and size adjustments stay off the ferry. |

[The whale mesh](../../src/render/depths/whale.ts) interpolates fifteen body sections from tail wrist to jaw. The vertex shader carries a stroke down the spine, articulates the split flukes and lets the pectorals lag. Throat grooves, rostrum markings and luminous currents come from the [mirrored skin](../../src/render/depths/mantle.ts). Its alpha stores emission. The four nearest-sampled textures range from 144 × 72 to 512 × 256. CPU pattern bytes are cached by width. Scene disposal releases the GPU texture.

[The bells](../../src/render/depths/ocean.ts) suggest translucent tissue with coloured ribs and stepped highlights on opaque fragments. Inspect the scalloped edges, hanging arms and tentacles at maximum contraction. The ferry pulses horizontally and keeps its vertical scale fixed during a ride.

[Deep art tests](../../tests/deep-art.test.ts) sample the four lifts, seek the farewell in both presentations and check texture determinism and disposal. Check silhouettes and occlusion in the game as well. The pose tests cannot see shader deformation.

## Other encounters

The [phoenix](stage-ember-depths.md) keeps its dedicated director, wing poses, flight path and quill timing. [Lamp moths and lantern fish](../../src/render/depths/shoal.ts) share an instancing scheme. The [observatory moths](stage-moonshadow-observatory.md) follow the ascent separately. Keep decorative phase changes independent of puzzle timing and inspect reductions before adding new motion.
