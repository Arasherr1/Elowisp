# Runtime architecture

## One clock and one star

`src/game/loop.ts` advances the existing 60 Hz accumulator. A visible frame contributes at most 100 ms. Lifecycle interruptions clear the accumulator. Pause and the atlas stop simulation. The regular input, player, light and companion controllers own movement, recovery and handoff. The string `depths` selects a Journey through the existing Run dispatch. The render tree never unlocks a gate.

`src/levels/depths.ts` holds the authored colour ramps, bank heights, bends, checkpoints, flower and exit coordinates. It aliases the shipped IDs for the four alternative routes. A selected route plus its ID identifies a scene. Only the original catalog determines network rank and the maximum unlock.

## Crossing contract

* Each span has 25 points. The path surface, launch, wing, ordered controls, charging phase and support bit belong to the simulation. A projected foot must lie within the ribbon and may step up at most 0.15 units. A separate table defines static dry banks. The silk sling uses the same phase and offset for drawing and collision.
* Each bank has one preferred wing. At the first checkpoint a rear wing opens the flower spur. It stays latched for a safe return. A two-stripe control cannot be used before its one-stripe partner. A late or wrong interaction never consumes an item. Relight the post to try again.
* A departure wing accepts a carried star. A recall drains a nonlatched span according to its material. The arrival bank secures a successful crossing. A committed astral or thermal flight finishes on its sampled trajectory even if the companion comes back during flight.
* The first three permanent stones are indexed 0, 1 and 2. A dry grounded arrival requires a recovered light before checkpoint confirmation. Final progress 3 records a seal and replays from 0. Restart reconstructs the last checkpoint, previous latched spans, light and companion. Timers, incomplete seals, projectiles and flight phases are transient. A collected bloom survives a fall.
* Final completion requires a grounded player, the star and the companion at the exit after all four crossings. The save is queued before camera movement or Skip. The guardian reveal lasts 4.8 seconds, or 2.6 seconds with a stationary camera under either reduced setting. The Tree of Life, Dawn Summit and Sea of Memories sequences retain their original triggers.

## Lifetimes

A scene owns its Live group, meshes, point buffers, instance matrices, shader uniforms, shared per-scene geometry and material textures. `dispose` traverses that scene and deduplicates resources. The renderer and audio mixer live for the page. A scene change updates the mixer palette. Event notes have finite envelopes and ambience reuses existing buses. Music, effects, mute and master levels use the existing device settings. No per-stage audio context, network loader or interval is created.

The scene may be rebuilt for a detail change. Run, its Journey, the star, input and save objects survive. A density change alone resizes the direct drawing buffer. No additional scene render target is held. A restored WebGL context resets sizing and requests a redraw.
