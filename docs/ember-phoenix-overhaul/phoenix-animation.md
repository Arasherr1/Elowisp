# The sentinel and the traveller

[Flight paths](../../src/render/depths/ember/flight.ts) use nonuniform cubic Hermite segments. Position and unwrapped attitude are interpolated separately. Repeated anchor values hold a perch exactly. Local wing motion is independent of path speed.

- The bird sleeps on the broken post, looks towards the star and lifts away as the player reaches the first wing.
- The middle crossings move through a glide, bank, sheltered side flight and a turn between the high columns. Local thermal phase, companion, pressure and ride modify the posture.
- The updraft carries the player on the original trajectory. The guardian climbs beside it. Completing the gate hands the last displayed pose to an absolute-time path.
- A single landing on the dais leads to rebirth. Eight separate impulses drive the wings. The guardian rides one high thermal in silence between strokes, stoops above the travellers and faces the dawn. The head enters first. The depth-writing aperture hides individual feathers as they cross. One quill detaches on the near side and drifts to the sea. The short track takes the shorter heading and holds the wings still.

The chest transform banks and pitches. A neck and head hierarchy follows the star, eyes blink, the legs tuck, and shader joints articulate shoulder, delayed wrist, flexible tips, crest and a travelling wave along the tail. Moving quill bounds are exempted from rigid bind-pose culling. There is only one guardian per scene.

The guardian is a visual actor. Its path through the level is authored against the player's position and puzzle signals. It does not steer the player, predict a solution or simulate autonomous obstacle avoidance.
