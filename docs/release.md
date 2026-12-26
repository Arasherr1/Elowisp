# Elowisp release notes

[Gallery](gallery.md) · [Diagnostic results](performance.md) · [Build history](../PROGRESS.md)

## Changes

The original River, Wind and Moth routes now have separate landscapes, palettes, wildlife and weather. Four further journeys reuse the same fixed-step movement and light simulation. The Glowing Forest uses light-powered jumps and temporary paths, the Crystal Cave connects mirrors, the Frozen Forest combines thawing with momentum, and the Tree of Life binds these mechanics to three roots and a final awakening. The ending can be skipped after progress is recorded.

Two glades extend the central forest. The compass opens a keyboard-accessible map with a gate for each route and markers for completion and hidden flowers. Seven garden sites include all four original sites. Touch settings, graphics, motion, hint and volume preferences are local to the device. The action button supports quick placement, nearby mirror interaction, aimed release and a 0.7-second recall. The illuminated crossing prompt takes priority over recall instructions.

## Artwork and sound

The new assets are original code in this repository. No new runtime libraries, third-party art packs or external audio files are required. The references and gallery are documentation only. They are excluded from the production bundle.

- [Biome library](../src/render/biomes) constructs seeded triangle meshes for 12 tree forms, 28 plant forms and 12 stone profiles. It groups geometry by region for culling. Layered landscapes, wildlife, crystals, waterfalls, snow and the ancient tree use the same per-environment palette.
- [Foliage](../src/render/foliage.ts) instances clumps and bends tips with the gust used by the trajectory. [Sky and water](../src/render/biomes/air.ts) use quantized procedural shaders. Reflections are stylized approximations. Interactive objects and timed surfaces have separate meshes driven by the collision simulation.
- [Gate](../src/render/models/gate.ts) and plant brightness vary without swapping between lit and unlit geometry. The opening keeps the original camera orbit, central gate and two independent white figures.
- [Web Audio](../src/game/audio.ts) synthesizes sound and original ambient phrases. The audio context is initialized on interaction. Pause, visibility and orientation changes suspend playback.

## Validation and limitations

Node 24.22.3 ran clean installation, both strict TypeScript targets, 85 Vitest checks in 21 files, the Vite production build and a Wrangler deployment dry run. All seven routes have input-driven tests. Browser coverage includes pointer interruption, mirrored multi-touch, keyboard, the menu and recovery flow, settings, graphics changes, hints, orientation, map states, restart, return, the final throw, skip and persisted completion. The local D1 test covers authentication, validation, stale revisions, mixed catalogs, recovery and throttling. Production verification reads the built assets and checks anonymous API rejection. Browser tests use isolated save data.

The client output contains nine files totaling 721,950 bytes. The app and Three.js chunks gzip to 71.79 and 128.81 kB respectively. Vite flags the 508.46 kB uncompressed Three.js chunk. The Worker dry run reported 20.27 KiB, 6.62 KiB gzipped.

The [performance report](performance.md) records frame submission times on cloud Chromium using software WebGL. The 31 measured intervals cover a short run in the restored forest. No mobile GPU, iOS Safari or physical Android result is implied. Neither 60 FPS nor five to eight minutes per first playthrough has been verified. The portrait-only layout asks landscape users to rotate. The procedural opening differs from the source in some leaf edges, particle positions and the distance between companions.

## Save deployment and rollback

The D1 schema, database binding, credential formats and v1 save payload are unchanged. There is no SQL migration for this release. New clients identify the seven-level catalog on API requests. Old clients receive a projected three-level save and can still update that portion. Hidden placements are protected. Revision or placement conflicts return 409 for reconciliation. An unreadable local record is preserved. The former browser cache remains available while the new client uses a separate key.

Deploy the compatible Worker first with the previous static build, then publish the full client with the same Worker. To roll back the UI, restore that compatibility deployment or rebuild static files from a0a223a and pair them with the updated Worker. Keep the new validator on the server once a seven-level save exists. The three-level validator cannot read newer progress. Do not reverse D1 migrations or discard player rows.
