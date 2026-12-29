# Ember Depths lava

## From the summit to the sea

[Seven vents](../../src/render/depths/ember/cataracts.ts) feed sixteen channels. Two branches rejoin a larger flow above the waterline, leaving fourteen impacts. The narrow fall at x = 8 runs alone, the tall one near x = 36 forks around a wedge of basalt and the last one splits again below the join. These locations, source heights and impact positions are fixed at every quality.

Each vent has a tilted pool on a chipped crown. The front edge dips so the molten lip reads against the much darker column from below. An arc-length sample of each Catmull–Rom curve places the centre of a convex strip. Width changes from the lip through the constriction to a fan at the base. The downstream coordinate increases more slowly near the foot, so a feature scrolling at a fixed rate accelerates as it falls. The thinner branches use slower rates. A second layer of moving grain breaks up the dark margins and hot interior.

Impact bowls are in the same indexed draw as the falls. Their expanding rings break against a perturbed edge. Steam, splash arcs, drifting ash and short boils on exposed lava share one point draw. The dark centre and bright rim of a boil expand as droplets leave the surface. The near vapour passes behind the flower spur. These are bounded visual effects driven by the scene clock. Neither sparks nor lava create a hazard, a foothold or a new interaction.

## Reading the current

[The surface](../../src/render/depths/ember/magma.ts) uses two small data textures.

| Field | Stored values | Use |
| --- | --- | --- |
| Periodic relief, 128² on Low and 256² otherwise | Difference between two nearest cell distances, grain, age of each plate, pores | Distinguish clinker rafts from fissures, draw oxide streaks and fracture the exposed rock |
| Outlets, 320 × 160 | Heat, contact shadow, pressure, lateral flow | Carry each impact into the main current and darken the actual bank edges |

The relief bytes are generated once per size, up to 320 KiB of reusable CPU data. Each visit creates its own GPU textures. The outlet map is painted once per construction from the terminal points and the level's land rectangles. Sampling interpolates the fields before selecting the colour bands. The projected image keeps the game's nearest sampling. Small secondary cracks appear at Medium, fine filaments at High and another layer of fine pores at Ultra.

The bird and the carried star warm nearby plates. In the falls shader each vertex is projected onto the bird's view plane. A soft change in contrast behind the wing span keeps the silhouette legible during a bank. The effect fades at the sides and stops when a fall is in front. Reduced Motion or Reduced Effects holds the decorative clock at zero and suppresses spray. The story's change of light can still reach dawn.

## Limits and checks

This is a surface animation. There is no fluid simulation, dynamic reflection camera or screen distortion. Mist uses point sprites, whose maximum size depends on WebGL hardware. The [environment measurements](environment.md) include all four lava draws. The contact map and shared texture are released through scene traversal.

The former Ember branch was removed from [the Caverns springs](../../src/render/depths/flows.ts). In local Chromium with SwiftShader, the baseline and revised isolated spring renders produced identical PNG data in 15 comparisons. Each used a 720 × 360 buffer, time 3.14, and the same camera and Grove at x = 1, 13, 25.8, 41 and 50 for each of the three Caverns detail levels. This comparison covers the springs and their stone batch only.
