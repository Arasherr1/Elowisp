# Where the light lands

The [ink shader](../../src/render/illumination.ts) derives the visible face from world derivatives. Sun projection below −0.15, up through 0.54 and above 0.54 gives three bands. Creases darken and facing varnish catches the light. The existing forest canopy shader applies its dithered shade after the ink. Snow uses lower ink contrast to hold the golden aiming line. The figure casts two compact levels of contact shade onto tagged receivers. Existing actor and prop shadows cover other surfaces.

Medium and above receive a six-step warm falloff around the simulated star. High and Ultra add a cooler, broader pool from one scene beacon (the whale in Ocean) and a thin view-dependent rim. These are distance tests without occlusion rays. A receiver on the far side of a thin wall can still get a little spill. Disable the source by hiding the beacon mesh. The portal and path glyphs retain their own emission.

Review two frames at the same camera with the star held and placed. Follow the silhouette into dappled light. The eyes, companion, white hazard teeth and amber marker must be legible without glow. For volcanic light use the [dedicated Ember rig](stage-ember-depths.md).
