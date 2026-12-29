# Water from bed to highlight

The [riverbed](../../src/render/biomes/water.ts) encodes bank distance, interrupted shade, submerged pebble value and edge contact. A shallow surface reads the bed, a repeating eddy field and moving wave fronts. Forest flow follows the route. The marsh slows, caves dampen, frozen surfaces stop and garden channels run across the main current. A second sample above Low breaks regular wave spacing. Irregular rings mark droplets in wet biomes. Ultra adds bright, narrow caustics.

The observatory's broken silver path follows the camera. The Sea damps its waves at dawn, with separate local bands rooted at lanterns. Reflected arches, glints and lamp colours are drawn analytically, so they cannot reproduce every passing object. The [grotto flows](../../src/render/depths/flows.ts) and [rain terraces](../../src/render/rain/terraces.ts) keep directional waterfalls and stateful garden motion separate from the surrounding water. Keep wet margins for the splash rhythm. No fluid timing is used to infer puzzle readiness.

Ember's moving lava, vents, contact heat and quill continue through [magma](../../src/render/depths/ember/magma.ts). Its edges and cooling countdown belong to the original crossing state.
