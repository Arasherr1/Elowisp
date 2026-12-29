# Planting the banks

Three scales carry the planting. The canopy and larger rocks break the horizon in 3D. Bent leaves and pods change the shape of a ledge. Small cutouts provide a final layer of toothed edges, veins and flecks. The route remains open at player height.

The eleven original stages and home choose three habits each from the [bank sheet](../../src/render/biomes/bankSprays.ts). Select from the stage palette, animate the tip with the shared breeze and keep the foot fixed. Frost, vines, reeds, gilled caps, flowers and fern silhouettes share one instanced draw. Rolls for new clusters have their own seed so changing density leaves existing flowers and landing sites in place.

[Fronds](../../src/render/beyond/fronds.ts) instantiates subdivided leaves, with different species for broad rain leaves, golden sprays and the old sea walls. Growth and flutter are separate. The [nursery](../../src/render/depths/nursery.ts) packs its plants into a single indexed bed. The glowing tips react to the light and the slope of the current. Check that decorative violet and rose plants never impersonate the collectible bloom.
