# Rebirth timeline

The gate still requires all four Hearths, the returning companion, grounded player and star. In main, celebrate commits the existing milestone and requests the normal save before constructing the ending. The save follows the usual local queue and synchronization contract. There is no dependency on an online acknowledgement.

| Time in seconds | Act | Staging |
| --- | --- | --- |
| 0–4 | Awakening | The restored gate yields the view. A wave runs through copper paths and the stone sun. The camera leaves the play position. |
| 4–9 | Rebirth | Talons extend, the breast settles, wings close and the bird bows. Against a local solar disc the feathers char, rekindle and open. |
| 9–16 | Flight | A short crouch launches a bank towards the west fall, followed by a dive and a pass in front of the dais. |
| 16–22 | Dance | A climbing circuit lengthens the wake. A second pulse travels through the wall and the sun. |
| 22–28 | Gift | Approach, braking, landing and acknowledgement. A single eye-marked quill falls towards the two spirits. |
| 28–34 | Departure | The guardian clears the wheel, recedes through the high opening and leaves the chamber lit in gold. The final line appears near the end. |

[EmberDirector](../../src/render/depths/ember/director.ts) owns the shared uniforms and one mutable pose. The camera, pose, pulse and effects sample elapsed visible time. [Ritual](../../src/render/depths/ember/ritual.ts) stores the time of passage on each ribbon vertex at scene construction. Shaders reveal only the moving tail of the ribbon. Ember and feather bursts draw one bounded set of points. No frame history is needed.

Only the Ember ending consumes excess visible time beyond the simulation's six-tick catch-up limit. A hidden document and lifecycle events reset the frame origin. P and the touch control freeze the timeline and suspend audio. A resize can reframe a paused pose. Skip, Escape, Enter or Space retire the scene. Enter and Space on the focused pause button operate that control. A replay reconstructs the scene without a second entitlement.

Either accessibility preference selects a six-second settling shot. The bird adopts the gift pose by the shortest heading, bows and offers the feather. The ambient clock is frozen. No dive, spiral, moving wake, burst or eclipse runs. The camera remains still after 1.65 s.

The ceremonial flight and gift remain presentation only. No vibration, screen shake or full-screen flash was added.
