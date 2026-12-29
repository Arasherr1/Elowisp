# The sentinel and the traveller

[Flight paths](../../src/render/depths/ember/flight.ts) use nonuniform cubic Hermite segments. Position and unwrapped attitude are interpolated separately. Repeated anchor values hold a perch exactly. Local wing motion is independent of path speed.

- The bird sleeps on the broken post, looks towards the star and lifts away as the player reaches the first wing.
- The middle crossings move through a glide, bank, sheltered side flight and a turn between the high columns. Local thermal phase, companion, pressure and ride modify the posture.
- The updraft carries the player on the original trajectory. The guardian climbs beside it. Completing the gate hands the last displayed pose to an absolute-time path.
- Two landings share the altar height. Crumpled silhouette, extension, banking dive, high circuit, bowed head and sunset departure use distinct curves. The short accessible track uses the equivalent local heading, removing the two accumulated turns from the long path.

The chest transform banks and pitches. A neck and head hierarchy follows the star, eyes blink, the legs tuck, and shader joints articulate shoulder, delayed wrist, flexible tips, crest and a travelling wave along the tail. Moving quill bounds are exempted from rigid bind-pose culling. There is only one guardian per scene.

The guardian is a visual actor. Its path through the level is authored against the player's position and puzzle signals. It does not steer the player, predict a solution or simulate autonomous obstacle avoidance.
