# Ambient motion

[Live.dust](../../src/render/live.ts) builds a bounded seeded point cloud per emitter. The budget supplies the full count, the caller chooses a fraction and a box, and a shader computes phase, lifetime and displacement. Gust particles drift laterally, spray follows a parabola, snow falls, silk moves in waves and embers rise. Spores and drifting lights occupy the quieter background. Keep the point shape small. The full emitter count is separate from the scene's total number of points.

Rain uses 420, 1,040 or 1,700 narrow indexed ribbons in a single batch. Depth controls speed and width. Local sprays, current trails, the existing forest lights, creature schools and the volcanic ritual retain specialized renderers. [Shoals](../../src/render/depths/shoal.ts) share their geometry and vary their phases. They do not run a simulation per animal.

Use the game clock for motion, never elapsed wall time. On reductions quiet the decorative clock or suppress the relevant drawing layer. Preserve simulated state changes, the ride and unsafe-edge warnings. Keep the Ember feather tied to the director. Profile transparent area and the quiet state alongside particle counts.
