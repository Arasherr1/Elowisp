# Elowisp release notes

[Gallery](gallery.md) · [Diagnostic results](performance.md) · [Build history](../PROGRESS.md)

## Cinematic world compatibility

The nineteen-destination client negotiates fifteen legacy ranks, the Depths extension and an optional Dawn history. Keep a Worker that can read and project both arrays during a browser rollback. Old readers can reject new documents. No D1 schema operation is needed. See the [release checklist](cinematic-world-overhaul/migration-plan.md), [client table](cinematic-world-overhaul/save-compatibility.md) and [local evidence](cinematic-world-overhaul/testing.md).

## Earlier HD world compatibility

The fifteen-gate Worker must also recognise the optional four-slot Depths extension. See [negotiation and rollback](hd-world-expansion/save-compatibility.md) and [the review checklist](hd-world-expansion/validation.md). Existing fifteen-gate clients see the classic response. No D1 schema, database binding, credential format or deployment action changes are required.

The older sections below record earlier releases. Keep a compatible Worker when rolling back browser assets. An old validator may reject valid Depths records even though the catalog length is unchanged. The local API harness uses only a disposable Miniflare database. Merging to main and publishing remain owner decisions.

## Portrait fixes

A lit entrance now returns the player to the matching gate, preserving the checkpoint and any flower. Completion and return take separate paths through the simulation. Re-entering a gate takes a fresh approach. The ram signals its charge with arrows, dust, a lowered head and a warning that stays visible with hints off. The first bump grants a second of protection and leaves the light and wall puzzle intact.

At 390 × 844, projecting the standing body from ground to 0.52 model units gives about 27.6 CSS pixels tall in the standard meadow view, up from 13.8. Framing widens during long throws and charge warnings. Both forest actors have depth-aware cutaways through the foreground. New near banks, ground cover, reflected light and a forest pool occupy the lower part of the frame. The title orbit stays unchanged.

## Changes

The original River, Wind and Moth routes now have separate landscapes, palettes, wildlife and weather. Four further journeys reuse the same fixed-step movement and light simulation. The Glowing Forest uses light-powered jumps and temporary paths, the Crystal Cave connects mirrors, the Frozen Forest combines thawing with momentum, and the Tree of Life binds these mechanics to three roots and a final awakening. The ending can be skipped after progress is recorded.

Two glades extend the central forest. The compass opens a keyboard-accessible map with a gate for each route and markers for completion and hidden flowers. Seven garden sites include all four original sites. Touch settings, graphics, motion, hint and volume preferences are local to the device. The action button supports quick placement, nearby mirror interaction, aimed release and a 0.7-second recall. The illuminated crossing prompt takes priority over recall instructions.

## Artwork and sound

The new assets are original code in this repository. No new runtime libraries, third-party art packs or external audio files are required. The references and gallery are documentation only. They are excluded from the production bundle.

- [Biome library](../src/render/biomes) constructs seeded triangle meshes for 12 tree forms, 28 plant forms and 12 stone profiles. It groups geometry by region for culling. Layered landscapes, wildlife, crystals, waterfalls, snow and the ancient tree use the same per-environment palette.
- [Foliage](../src/render/foliage.ts) instances clumps and bends tips with the gust used by the trajectory. [Sky and water](../src/render/biomes/air.ts) use quantized procedural shaders. Reflections are stylized approximations. Interactive objects and timed surfaces have separate meshes driven by the collision simulation.
- [Gate](../src/render/models/gate.ts) and plant brightness vary without swapping between lit and unlit geometry. The opening keeps the original camera orbit, central gate and two independent white figures.
- [Web Audio](../src/game/audio.ts) synthesizes sound and original ambient phrases. The audio context is initialized on interaction. Pause, visibility and orientation changes suspend playback.

## Original seven gates — validation and limitations

Node 24.22.3 ran clean installation, both strict TypeScript targets, 113 Vitest checks in 24 files, the Vite production build and a Wrangler deployment dry run. All seven routes have input-driven tests. Browser coverage includes pointer interruption, mirrored multi-touch, keyboard, the menu and recovery flow, settings, graphics changes, hints, orientation, map states, restart, return, the final throw, skip and persisted completion. The local D1 test covers authentication, validation, stale revisions, mixed catalogs, recovery and throttling. Production verification reads the built assets and checks anonymous API rejection. Browser tests use isolated save data.

The client output contains nine files totaling 733,615 bytes. The app and Three.js chunks gzip to 76.42 and 128.82 kB respectively. Vite flags the 508.48 kB uncompressed Three.js chunk. The Worker dry run reported 20.29 KiB, 6.63 KiB gzipped.

The [performance report](performance.md) records frame submission times on cloud Chromium using software WebGL. The measured intervals cover a short run in the restored forest. No mobile GPU, iOS Safari or physical Android result is implied. Neither 60 FPS nor five to eight minutes per first playthrough has been verified. The portrait-only layout asks landscape users to rotate. The procedural opening differs from the source in some leaf edges, particle positions and the distance between companions.

## Original seven gates — historical rollback notes

The D1 schema, database binding, credential formats and v1 save payload are unchanged. There is no SQL migration for this release. New clients identify the seven-level catalog on API requests. Old clients receive a projected three-level save and can still update that portion. Hidden placements are protected. Revision or placement conflicts return 409 for reconciliation. An unreadable local record is preserved. The former browser cache remains available while the new client uses a separate key.

Before any later-gate progress exists, the previous seven-route deployment `ad804955-4ce8-47c2-adeb-6cfd884aa7c0` can be restored as a unit. The compatible Worker with the three-route interface is `fb139838-bd48-41f2-b88d-e1788e24b3a6`. Keep the new validator on the server once a seven-level save exists. The three-level validator cannot read newer progress. Do not reverse D1 migrations or discard player rows.

## Incremental releases after Tree of Life

The v1 payload and database stay unchanged. The catalog length sets the maximum accepted unlock to one beyond the last gate. The existing catalog header identifies the seven-site garden. An additional `X-Elowisp-Gates` header reports the exact installed gate count. Missing counts on a garden client mean seven. Older clients see only known flowers, unlocks and stones. Their writes preserve hidden progress and reject planting collisions. A client without either header retains the three-meadow protocol.

Rolling back the entire Worker after a new gate has written progress is **unsafe**. The previous validator rejects newer records, including a new flower or checkpoint before completion. Keep a Worker that understands the largest released catalog and roll back only presentation or gameplay if needed. Do not edit or migrate player rows.

Dawn Summit is gate 11. The map clamps the post-completion unlock of 12 to its last entry. A synthetic full v1 save with all eleven flowers, seven occupied and awakened sites, the last checkpoint and the largest accepted planting timestamp serialized to 625 UTF-8 bytes. The D1 limit remains 8192 bytes. Each API run used the existing schema in an isolated local database.

[Marsh](chapter/8-stay.png) · [Mirrored controls](chapter/8-mirrored.png) · [Cliffs](chapter/9-lure.png) · [Splitter](chapter/10-split.png) · [Thaw](chapter/11-stay.png) · [Both roots](chapter/11-roots.png) · [Sunrise](chapter/11-sunrise.png) · [Bloom](chapter/11-bloom.png) · [Forest](chapter/11-arrival.png) · [Compact map](chapter/11-compact.png)
