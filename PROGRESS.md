# Elowisp

Read AGENTS.md and DESIGN.md before resuming. Each entry records the state at its commit. Every step runs npm run typecheck, npm test, npm run build and a mobile browser check. Use Node 22.12+ and npm ci. Run npm run dev, then npm run capture -- http://localhost:5173/ home.png (Chromium, default 360×640 at DPR 2).

## 0 · Scaffold
Vite, strict TypeScript, Three.js, Vitest, mobile shell, Playwright and Wrangler static deployment configured. All three checks passed, 1 test. Chromium portrait screenshot verified and deploy dry run passed. No earlier progress file. Working on a feature branch to keep main deployment under owner control. Next: home, then steps 2–9.

## 1 · Home
Built the procedural scene, integer pixel pipeline, fixed horizontal perspective, 12 s orbit, Bayer lighting, instanced grass, fireflies and shared brightness-driven models. All checks passed, 7 tests. Captured 360×640 at 2×, compared against both full frames and adjusted grass exposure, leaf tilt, silhouettes, framing and parallax in several iterations. [Home capture](docs/home.png) can be reproduced at /?frame=0. Similar, not a pixel copy: individual plants, shading and particles differ. Initial frame: 9 calls, 111,956 triangles on Chromium SwiftShader. Device FPS not measured. Next: movement through release checks.

## 2 · Movement
Player step, buffered jumps, coyote time, floating left joystick and multi-pointer jump/light controls, actor animation, occluder dithering and damped camera tracking. All checks passed, 10 tests. Playwright performed an actual drag then jump at 390×844; adjusted the neck during jumping and recaptured the controls. Keyboard alternative: WASD/arrows, Space, E. Walking uses the horizontal XZ plane with +Z toward the viewer. Next: light and the river.

## 3 · River
Light pickup, placement, shield, dotted throw, recall, animated lilies, ferry, cloud warning, crawler stun and hidden flower implemented. All checks passed, 17 tests including crossing the whole level with simulated controls; verified mobile captures at entrance and first checkpoint. Levels run left to right, with depth for aiming and secrets. Light snaps near stones. Hold E or the light button to charge along facing, drag on the button to aim, release to throw. A safe stone records progress while carrying light. Times are player-dependent, optimal river traversal is much faster than the 2–3 minute exploration target. Next: wind.

## 4 · Wind
Added four-second wind cycle, grass and pollen response, tailwind and calm-only throws, a cloud crossing, peak-wind secret, thief and chase. Verified portrait scene near thief. A failed landing regression test caught missing flight destination state, now fixed. All checks passed, 22 tests including full Wind route. Stepping stones span the distance beyond the radius of the light. The thief startles the player into dropping the light before grabbing it. Three's uncompressed chunk now just exceeds Vite's 500 kB advisory (128 kB gzip). Next: moth.

## 5 · Moth
Stone ram windup, main and optional cracked walls, leaf seesaw, small moth, three telegraphed dives and final ride. All checks passed, 27 tests. The integrated route test uses real movement/throw inputs through both walls, flower, ramp, boss and exit. Verified the moth warning and shadow in a phone viewport. Stones 3, 4 and 5 correspond to the three rounds at the same arena position. Next: persistent forest state and planting.

## 6 · Living forest
Three gates, cumulative forest lights, pollen, returning moth, and planting on two spring mushrooms and two leaf bridges are driven by one SaveData record. Moving a flower preserves both the unlocked forest and its previous awakened site. The light button plants the first available flower or removes the nearest planted one on the main bank. All checks passed, 33 tests including both bridges and ledges. Verified fully awake home at 360×640, 26 calls and 118,280 triangles. Captures freeze the page after two frames to avoid queuing software GPU work. Next: persist the in-memory record.

## 7 · Saves
With owner approval created Cloudflare D1 elowisp, bound DB in wrangler.jsonc and applied the non-destructive schema to the new database. Verified all four tables. Deploy applies idempotent migrations before Wrangler deployment. Strict Worker and browser type checks, 39 tests, build, dry run and 360×640 mobile check on local Worker passed. Ran npm run test:api on local D1 with actual simultaneous writes (200/409), auth, recovery, abuse limits and validation. Client caches tokens on this device, queues failed writes, retries with backoff and merges conflicts. For local development run npm run build and npm run worker:dev, then npm run dev in a second terminal. Next: menus/audio and production verification.

## 8 · Menu and polish
Added the [title](docs/title.png), pause, restart, recovery and audio controls, icon-only movement and aim hints, WebAudio environments and nine cues, installable manifest and icons. Raised the carried star for readability. Fixed replay overwriting later stones and queued saves preventing code recovery. Both TypeScript targets, 41 tests, build and dry run passed. Verified 360×640 and 390×844 title captures, mobile menu including mocked recovery, rotation, restart, and live local API plus touch movement. Restarted the old Vite process to pick up proxy settings after a local 404. Next: publish the approved release, verify and open a PR without merging.

## 9 · Published release
Published [Elowisp](https://elowisp.arasher1200.workers.dev/) with the owner's approval using the Cloudflare connection and the Wrangler bundle built from 4890ed7, with the D1 binding and nine static assets. No main branch merge or automatic build trigger was performed. Cloudflare Workers Builds is optional for future changes, see README.md. The first request during routing propagation returned 404, subsequent requests passed.

Final checks: npm run typecheck, 41 Vitest tests, npm run build, read-only byte comparison of every published file (616,872 bytes total) and unauthenticated GET rejection passed. Public 360×640 frame 0 was byte-identical to [the local capture](docs/home.png). Verified Start, pause, retrieval of a private code, actual PUT, stale revision 409, fresh-token recovery after clearing browser storage and [restored river checkpoint](docs/river.png) on the public Worker. One anonymous QA player with one save remains on the new database. No original player data was deleted.

All steps completed. The artwork is procedural and differences in individual leaves and pixels remain. Physical phone frame rate and typical human puzzle completion times need real-device playtesting. The Vite advisory on the 508 kB Three.js chunk remains (129 kB gzip).

## Follow-up · Touch controls, companion and scenery

Reproduced the translucent green tint on a 195 × 705 movement zone in a 390 × 705 phone viewport. Scoped the pressed colour to the buttons. The [active joystick](docs/joystick.png) now leaves the whole scene visible. Tapping a reachable gold stone or the ferry throws the light directly. Holding the star for more than 250 ms [aims at the next reachable target](docs/aim.png), with a 16 CSS pixel dead zone before a deliberate drag changes direction. A short tap on the star still places or picks up the light. The wind windows, charged secret throw and boss rules remain in force. The plain stepping stones have no gold mark.

Interpreted the two white shapes as a lower walking spirit and an eyed floating companion. They have separate pivot points and a damped follow motion. The upper spirit crosses over the carried light when changing sides. Both brightness modes use the same geometry. The [opening](docs/opening.png) starts 4.2 seconds into the orbit to match the supplied phone image. A tap skips the 1.8 second view before the title. Reduced motion shows the menu immediately. Compared [frame zero](docs/home.png) with both repository references and adjusted foliage depth, moss, worn stone, mushroom caps and lighting. Added branches, shore plants, reflected light and more detailed water lilies in the meadows. The artwork remains procedural, with some differences in leaf edges, individual pixels and particle positions.

Both TypeScript targets, all 52 tests, the Vite build and Wrangler dry run passed. Ran the mobile menu, movement and new touch scripts. Verified direct taps on each half, dragging away and back, thumb jitter, overcharging, flight and landing. Checked 360 × 640 views of the opening, title, awakened home and all three meadows. The opening used 10 draws and 121,867 triangles. The awakened forest used 27 draws and 134,595 triangles.

Published the update to the existing [Worker](https://elowisp.arasher1200.workers.dev/) with its original D1 binding and no database migrations. All nine assets matched the build (628,235 bytes). Unauthenticated save access returned 401. Public captures at 0 and 4.2 seconds matched local captures byte for byte. Verified skipping the opening, moving through the gate, the transparent joystick, tapping the stone, flight, landing and opening lilies on the published client with an isolated mock save. Physical phone performance remains unmeasured. Vite still reports its advisory for the Three.js chunk.

## Seven levels · A · Baseline

Started from a0a223a after PR #4 merged, including the separate companion and tap controls. Read the design and repository guidelines, inspected all references and the running scenes at 360 × 640. Archived the [pre-upgrade captures](docs/baseline). River, Wind and Moth share the same sky, tree shapes and river. The forest has little geometry headroom. Level arrays, four flower sites, numeric lane checkpoints, a shared outdoor renderer and three sound modes constrain expansion.

Clean npm ci, typecheck, 52 tests, build, touch, menu, dry run and release verification passed. Rechecked frame 0 byte for byte against the baseline. All 9 public files matched (628,235 bytes). On Chromium SwiftShader the opening measured 10 draws / 121,867 triangles, complete home 27 / 134,595, River 20 / 84,529, Wind 19 / 91,857, Moth 17 / 89,614. A 20 interval River sample gave a median 133.3 ms between browser callbacks on the software renderer. No physical phone was measured. Next, recover geometry headroom and build the biome library.

## B · Rendering foundations

Frame-zero comparison against the reference and baseline preserved the opening composition. Replaced distant cylindrical bark strokes with tapered strips, simplified fronds and introduced a cheaper distant leaf and grass detail tiers. The opening now costs 76,027 triangles at 10 draws. Added time-windowed automatic detail selection and proper shared resource and instance disposal. Typecheck, 54 tests, build and portrait check passed. Next, biome artwork and interaction feedback.

## C · Original worlds

Integrated the shared deterministic biome renderer. Compared the same River bank, Wind stones and Moth encounter side by side against the earlier release. Willow boughs, shoreline reflections, windmills and ochre flowers, fluted rock and evening light now differentiate the routes. Added light and landing trails, clearer invalid throws, contact and warning cues, broken stone seams and character follow-through. The existing routes and hidden flowers remain intact. Typecheck, 54 tests and build passed. River used 29 calls and 42,947 triangles and Wind used 33 calls and 51,263 triangles at the baseline checkpoints on Chromium. Next, adapt the controls, hints, soundscape and camera.

## D · Touch, guidance and audio

Added persistent control size, opacity, joystick sensitivity and mirroring, audio buses, mute, graphics and motion options. Added pressure smoothing, look-back framing, a charge ring, recall, wind strength, landing and checkpoint sounds, optional progressive hints and shared support for positioned interactions. Only the active scene is held. Typecheck, 58 tests, production build, phone captures, touch and settings scripts passed. Inspected Audio, Controls, Display and River at phone size. Next, instantiate four routes and their interactive artwork, and extend completion.

## E · Seven routes

Added a shared, ordered catalog and elevated checkpoints. Glowing Forest uses spring caps and light-grown walkways, Crystal Cave uses turning mirrors and a side vault, Frozen Forest thaws barriers and times crossings, and Tree of Life binds three roots to a heart and a skippable awakening. Progress is recorded before the ending plays. Reviewed seven playable checkpoints and the Tree sequence from the new capture script. Each of the four new routes has input-driven completion, secret and recovery coverage. Typecheck, 73 tests and build passed. A menu script run during a Vite reload was interrupted and is due a clean repeat during integration. Next, extend the home forest and compatibility layer.

## F · Home forest

Added two curved side paths leading to separate mushroom, quartz, winter and amber glades. Seven distinct lintels share one brightness-controlled gate mesh. A compact compass opens a seven-gate atlas with locks, completion and secret markers. The earlier ledges and optional leaf bridges still work. Three lantern plantings join the original four sites. Plant changes now rebuild the flower patch and recolor living mushrooms in place. Typecheck, 74 tests and build passed. Checked both wings, the full forest (38 draws / 103,306 triangles), and the original reference angle (10 / 76,027). Leaf edges and actor spacing differ slightly from the reference. Next, test mixed-version saves.

## G · Save compatibility

The Worker and game validate the same catalog. Old requests see only the original gates, stones and sites. The new client sends X-Elowisp-Catalog 7, imports queued v1 progress into a separate local cache, validates it before use and leaves the old cache intact. The D1 payload stays v1 and requires no DDL or backfill. Tests exercise races during hydration, hidden planting collisions, token recovery, migration and completion before skipping the ending. Local Wrangler API test passed with isolated players. Typecheck, 84 tests, build and Crystal Cave mobile check passed. The browser gate tour with mocked accounts also passed. Next, measure GPU submissions, heap and layout behaviour on the integrated build.

## H · Profiling and resource use

Measured the fully planted forest in Chromium SwiftShader. At the initial 13,500 grass instances the observed median was 880.5 ms over seven intervals under variable cloud load. Batched 36 blades per forest clump and eight on level banks. Removed duplicate scene construction in debug startup. The repeat sample had a median 81.7 ms and p95 343.2 ms over 31 intervals. These brief software runs are sensitive to machine load. They do not establish a mobile frame rate or isolate the effect of any single change. Low and high restored forest modes used 63,503 and 103,306 triangles in the tier test. Two complete tours showed stable live geometry and texture counts and 8.35 / 8.62 MiB of JS heap after collection. See [browser diagnostics](docs/performance.md). Typecheck, 84 tests, production build, responsive checks and phone comparisons passed. Next, review the gallery and verify the release.

## I · Release verification

Reviewed the [32 image gallery](docs/gallery.md) and the original checkpoints side by side. Corrected a paused compass overlap, moved entry arches away from the companion, aligned recall progress to its hold time, fixed the hint that suggested removing power mid-crossing and moved the player toward the heart in the closing shot. Repeated the gallery, verified the transparent joystick, throw and activated lilies on the built Worker, and checked the English interface in portrait. The highest gallery count was 38 calls / 103,306 triangles.

Both TypeScript targets, 85 tests in 21 files, Vite build, Wrangler dry run, D1 API, movement, menu, touch, settings, atlas, profile and asset verification passed locally. The interrupted menu check passed on a fixed Vite snapshot. All nine assets totaled 721,950 bytes. No D1 changes. See [release notes](docs/release.md) for performance, artwork, compatibility and rollback limits. Phone hardware performance, Safari and human completion times still need field measurements.

## Published verification

Published the compatible Worker with the previous UI as version `fb139838-bd48-41f2-b88d-e1788e24b3a6`. Rechecked all nine original files and the D1 binding before deploying the seven-gate build from 9c1eadd. The [live Worker](https://elowisp.arasher1200.workers.dev/) reports version `ad804955-4ce8-47c2-adeb-6cfd884aa7c0` at 100% with the same DB binding. All nine files matched the rebuilt bundle. The index revalidates and an anonymous save request returns 401 with no-store. The published frame-zero capture matched the local capture byte for byte.

On public assets with intercepted save traffic, tested old progress opening stage 4, fresh locks, map selection of all seven stages, return from pause, real controller inputs at the last stone, saving before the skip, reload with seven completed and legacy cache retention. Verified the joystick stayed transparent and a direct tap produced flight, landing and open lilies. No live player data was used. Repeated typecheck, 85 tests, build and opening capture after publication.

## Android portrait corrections

- Bound the fully lit entry arch and collision to the same point on all seven routes. The grounded crossing requires an earlier frame outside 0.8 units. A return fades through the matching forest gate, saves a new flower once and preserves the checkpoint and unlocks. Only completion records a clear. The forest checks gates after movement and arms them outside the trigger.
- Replaced the ram's reset with a short bank-safe push and one second of protection. Its charge finishes even through a recall. Arrows, a lowered head, a priority warning, dust and a local shake preview the path. Reduced effects keep the static warning.
- Moved the play camera closer and widened framing for the wind stones, long throws and ram warnings. Projected standing height at 390 × 844 rose from 13.8 to 27.6 CSS pixels. Layered banks, leaves and dappled shadows fill the near water. The playable home now has mossy banks and a pool. A depth test fades foreground pixels separately for each actor. Verified the opening and frame-zero captures are byte-identical to the prior release.
- Both TypeScript targets, 113 tests in 24 files, production build, Wrangler dry run and local D1 checks passed. Playwright covered the touch controls, settings, menus, gate map, movement, recovery, new flower, knockback, a real end and deliberate replay. Reviewed [phone captures](docs/gallery.md) at 360 × 640 and 390 × 844. The widest restored forest sample used 45 calls and 118,566 triangles. [Software WebGL measurements](docs/performance.md) cannot establish a phone frame rate. No device hardware or Safari was available.
- The local Worker served all nine matching files. One extra production-bundle smoke test hit a retry on its mocked save under concurrent software rendering. Repeated it with time for the response between simulation steps and verified one acknowledged flower write. No schema or credential changes. Production verification follows publication.

## Published portrait fixes

Version `cf537b1a-7f4c-4960-92a9-106b8bf3db7d` from 300a1c1 serves 100% of [production traffic](https://elowisp.arasher1200.workers.dev/) with the existing D1 binding. Immediately after the switch one JS request returned 404. Two full rechecks passed, including byte comparisons of all nine assets (733,615 bytes), the manifest, revalidating index and anonymous save rejection. Repeated typecheck, 113 tests and build passed. The Three.js chunk still produces the Vite size advisory.

On the live files at 390 × 844 with simulated accounts, collected the side flower, walked home, paused by touch during the fade, confirmed one flower write with the original checkpoint and unlocks, re-entered and crossed the wall after a ram hit. Walked into River at the last checkpoint, completed the level, waited in the forest and deliberately re-entered. The second profile registered one clear. At 390 × 705, the joystick stayed transparent and a direct stone tap opened the lilies. Reviewed the resulting screen captures. Live player data was untouched.

## Living Forest A · face, third root and legacy saves

Started from e1b8d11 on the existing feature/living-forest-update branch, identical to main. Recorded the original seven scenes and phone measurements under docs/living-forest. Priorities are face and roots with save safety, art and feedback, controls and framing, then ambience and optional garden responses. The original timed crossing stays. A charging root and its collision now part together. Recalling light gives a warning, with safe passage while occupied. The checkpoint latches the far bank. Only Frozen Forest keeps the icy footing.

Typecheck, Vitest, Vite build and local API checks passed. Inspected 390 × 705 captures from the real renderer. Confirmed two distinct eyes, a charged seam and clear open bank. Playwright crossed the barrier and exercised all seven gates, an old three-level finish, the ending and seven-level reload. Used synthetic saves and local D1 only. No schema changes or deployment. Next are scene variation, reactions and puzzle cues.

## Living Forest B · readable crossings and expressive movement

After PR #8 and #9 landed, continued from 16a7bec on feature/living-forest-polish. Kept the route data and jump timing. The pair now react to the launch tick, landing, return, solves and restoration, with reduced motion support. Broken arcs close at saved stones. Route foliage and ridgelines vary without covering the walking lane. Simplified distant geometry and wrote batches directly to final buffers.

Typecheck, 181 tests and build passed. Inspected seven route captures at 390 × 705 and exercised the root sequence with keyboard input in Chromium. The selected high-detail east glade fell from 101,890 triangles in A to 79,259. Next is portrait and landscape play per owner request. Plan to retain portrait horizontal framing and use the shorter axis for landscape pixel scaling, with no new engine or save format. The repo's current no-deploy, no-migrations and owner-only merge rules apply.

## Living Forest C · two orientations and input recovery

Both orientations now use the short screen dimension for the pixel scale and camera angle. Tall springs lift the view. Ordinary jumps retain the grounded reference. Adjust button inset in Settings alongside size, opacity and handedness. A short screen gets a compact map, menus and controls. Hold feedback follows the actual charge or recall. Paused resizes redraw once. Height-only browser chrome changes preserve a drag.

Typecheck, 186 tests and Vite build passed. Menu, settings, touch, play with local Worker, return gates and atlas scripts passed. Reviewed all seven landscape captures, map, pause, controls and rotation to 320 × 480. At 844 × 390 high detail, observed 29–40 route draws and at most 65,684 triangles. The first CDP freeze check left a key down because no visibility event was dispatched. The regression script now drives lifecycle events explicitly. In a separate isolated Chromium session, opening a second tab in the same window and returning emitted hidden/visible and stopped movement even with no key-up. No change to movement speed, jump forgiveness, route order, IDs or saves. Next are sound layers and completed-garden responses.

## Living Forest D · garden visits and atmosphere

PR #10 merged the visual and controls work during testing. Continued from ac9edb3 on feature/living-forest-garden, with the same game tree. After completing all seven routes, approaching any previously awakened site opens a small crescent of wildflowers. The companion responds and nine lights rise. Leaving and returning works even after moving a planted flower. No new writes, permanent rewards, gates or site IDs. Motion reduction keeps a still bloom. The existing noise source feeds stream and rustle filters. Tree pollen now includes a few drifting leaves within its original count.

The first D typecheck caught a duplicate import, now removed. The client and Worker checks, 193 unit and simulation tests, Vite build, local API and nine-file local asset checks passed. Chromium exercised the approach, flower lift, exit and repeat visit, plus bright and dark views on Low with motion and effects reduced. The Web Audio test rendered nonzero root and bloom effects and silence with SFX off. See docs/living-forest for the audit, manual test path, captures and measurements. Remaining work is device testing on Android and iOS with physical GPU and speakers. No remote D1, migration, Worker configuration, merge or deployment actions.

### Gate 8 — Still Marsh

- Added the active spirit, handoff, marked posts, three marsh crossings, reed flower, companion glow, western glade and scrollable map.
- Preserved the seven-gate garden milestone. The client and Worker share the v1 bounds and handle older projections. No schema change. See docs/release.md for rollback constraints.
- The first route test caught a stump outside the command range and a landing gap. Both were corrected. Ran typecheck, Vitest, build and test:api with disposable local D1. Inspected the three stones, Stay and map in mobile Chromium at 390 × 844. First-play duration on hardware remains unmeasured.

### Gate 9 — Wind Cliffs

- Added the eastern arch, orange cliffs, rope span, three shelters, leaf wind cues, thief timing and a reversible spring launch. The high flower shelf leads back to the cap. The exit flags light toward the cave.
- Extended the shared v1 bounds and the cross-version API scenarios. Route tests cover the exposed perch, safe retries, both gust directions, the secret and completion.
- Local checks passed with 205 tests, TypeScript, production build and isolated API. Portrait review caught a missing diagonal glyph and a thief just outside the initial view. Switched those cues to words and framed the branch from the middle stone.

### Gate 10 — Echo Cavern

- Added the second western arch, three mirror rooms, branching beams, water reflection and a charged mirror slide. The ram shares its warning, impact and return logic with Moth. Its original home and crack targets are unchanged.
- The route test exposed an automatic recall before the far door. The split chamber now keeps the companion in range across the crossing. Added coverage for choosing the wrong post, one receiver alone, a grazing charge, a hit, restart, the optional flower and the full exit.
- Corrected an overly narrow mesh array type and spaced the two receivers apart after phone review. Verified both mirror taps by sight in the 390 × 844 capture. All 210 tests, typecheck, build and local test:api passed. No D1 schema change.

### Gate 11 — Dawn Summit

- Added the last eastern arch, a timed thaw and leaf crossing, a wind shelter and a reflected ice path, two roots, a gradual sunrise and a twin-light walk to a flowering sapling. The dawn flower is revealed only when the sky clears. The normal v1 unlock advances to 12.
- The initial final-root capture cropped the companion. Reframed the camera to include both roots. Verified three stone links, touch and keyboard commands, the two stars, bloom and return to the eastern gate in local Chromium at 390 × 844. All eleven rows fit a 360 × 640 map. Captures are under docs/chapter.
- Extended route, save, recovery, conflict, restart and API tests. The local 844 × 390 landscape run checked all eleven levels, cancellation, multi-touch, visibility and rotation. Its eleven route samples ranged from 29 to 47 draw calls and 37,628 to 65,684 triangles. The forest used 54 calls and 124,703 triangles. These are desktop browser measurements. Device frame rate and natural first-play times remain unmeasured.
- Measured the mirrored Stay and Come button at 84 CSS pixels and 55% opacity and used the hand twice to take and return the star. The extended normal-profile browser test exposed a duplicate write on retry after a committed response timed out. An identical 409 snapshot now acknowledges the pending change. Divergent snapshots still follow the regular merge path. Added regression coverage for this case, an offline chapter conflict and recovery of all eleven flowers.
- The full atlas retest confirmed the transition from the three-gate cache through seven cleared gates, entry into Still Marsh, recovery of the last summit stone and eleven completed map entries after saving, skipping and reloading. It retained the old cache. Worker validation advances with the catalog. A full rollback is unsafe after saving new progress. No schema or binding changes.
- Final local checks passed with 230 Vitest tests across 31 files, both TypeScript targets, production build and test:api on disposable Miniflare. Vite warned about the 509.13 kB Three.js chunk (129.03 kB gzip). The application chunk was 93.92 kB gzip.

### Enchanted Nature · 1 · Botanical models

Started from 86c1a6d. Captured the original scenes locally at 390 × 705, including the back perch in Still Marsh, and profiled the eleven-gate tour. The new collectible uses 8 outer and 5 inner folded petals, a curled stem, a gold disk, stamens and a short release of petals. Its only inputs are existing route state and time. New and restored flowers, lots of small wildflowers and decorative lotus cups share folded shapes. Tree branches carry curved clusters with a seeded relief texture, drooping moss and stepped leaf colours. The opening keeps the reference framing and broad pleated leaves.

Reviewed reveal, collection, River, both forest wings and the eleven route samples. Changed the petal gaps, reduced the amber canopy width, curved the main boughs and seated far trees in low vegetation. Typecheck, 233 tests and build passed. Next are the water and bank passes. The current reference capture script and comparison set will be included with the final QA notes.

### Enchanted Nature · 2 · Living water

The water plane samples a route-local depth, shelter and reflection field, plus a reusable ripple tile. Shore contacts, reeds and rocks contribute to the field as their geometry is built. No extra camera or render target. Added instanced lily ripples, a moving bow wave, leaf veins and a warmer cut surface on the marsh stumps. The home pool and restored stream share the wave function. Frost stays still. Decreased the length of highlights after the first River capture showed long continuous bands.

Reviewed the riverbank, successful first crossing, ferry, marsh and night pools at 390 × 705. Typecheck, 235 tests and build passed. Added field and warning-state regressions. Next are sky, ambient lighting and the biome-specific atmosphere pass.

### Enchanted Nature · 3 · Atmosphere

A shallow band of light and layered mist sits between the trees and the path. Falling leaves, floating leaf silhouettes and luminous motes share the decor clock. Reduced motion or effects stops it and omits the extra light layer and motes. Adjusted the balance of Bayer shading, rock strata, crystal faces and ice. The last flowering sapling uses tapered forks, the new canopy atlas and small faceted buds. Reviewed all eleven stage views, the opening and the green and amber forest at 390 × 705. Typecheck, 235 tests and build passed. Next are character, gate and interface details.

### Enchanted Nature · 4 · Character, gate and controls

Shared the portal stone and spill buffers per scene. Added jamb highlights, climbing vines and a restrained approach light for open thresholds. The two faces now blink separately. A short secondary lift follows landing and the scout reacts to discovery. Reused the map flower for the live counter and aligned the controls, guide and HUD. At 320 × 480 with mirrored 88 px buttons, the first review showed little room beneath the character. Lowered the upper row there and compacted the map label.

Typecheck, 237 tests and production build passed. New tests cover the locked threshold and the companion blink. A preliminary 844 × 390 tour with the golden tree in view reached 143,578 triangles. Next are reducing the cost of the forest edges and repeating browser checks.

### Enchanted Nature · 5 · Browser testing and optimisation

Reduced the number of folds in distant leaf clusters, grass and forest edges. With the elder in view at 844 × 390 the sample dropped from 143,578 to 127,091 triangles. The walk across the grove reached 73 calls and 127,398 triangles. In River the trailing scout now makes room for the opening flower. The interaction coordinates and all companion perches stay fixed.

Typecheck, 238 tests in 33 files and build passed. Local Playwright checks passed for the menu, movement, touch, settings, gates, atlas, rotation, living forest, chapters 8–11, the matched gallery, mobile layouts and performance. Chromium covered six portrait sizes, landscape, tablet and desktop. WebKit covered both iPhone orientations on Linux. The profiler initially compared different orbit phases and the release probe expected the new flower counter on both builds. Matched the orbit and accepted the old icon alongside the unchanged count. Both comparisons passed on rerun.

The eleven-stage tours retained matching geometry and texture counts between visits. The three-run median submission rate in local production builds decreased from 6.26 to 5.06 per second on SwiftShader. No physical GPU measurements. Next is publishing the evidence alongside the design notes in the branch.

### Enchanted Nature · 6 · Documentation and delivery

Added [31 matched pairs and nine layout and chapter captures](docs/enchanted-nature/README.md), the two full profiles, reproduction commands, scope and measurement limitations. Updated the design notes, route links and development instructions. Final npm test passed 238 tests in 33 files. Typecheck and build passed. The Three.js chunk still triggers the 500 kB Vite advisory. The measured initial encoded resource bodies totalled 240,483 bytes. The images are documentation only.

Delivery is on feature/enchanted-nature-update. Merging is reserved for the owner. No gameplay, save, Worker or database change is required. No deployment was performed.

### Living Horizons · A · Baseline

Started from 2aa25ae. Captured all 11 entrances, middle stones and late checkpoints in portrait and landscape with the same controlled clock (66 local images). The old air shader drew a ridge behind four repeating strips. The later routes inherited their silhouettes from earlier ones. Trees hide much of the middle distance in landscape. Place details at several elevations and keep the original short-axis camera. Added a per-route native timing window to the existing two-tour diagnostic. The initial full profile passed. Baseline typecheck, 238 tests and build passed with the existing Three.js size advisory. Next is a single distant landscape system.

### Living Horizons · B · Terrain and air

Added typed profiles for all eleven routes, a shared nearest-filtered relief tile and three distance bands divided into cullable sections. The sky, terrain and shore use separate data. Shore seeds match the random state following the previous ridge pass so the existing vegetation keeps its positions. Dawn Summit uses its sunrise uniform. The new native diagnostic completed all eleven stages. Typecheck, 238 tests and build passed. The phone captures showed overly vertical rock shading and an open ceiling in the cave. Next are sculpted silhouettes, landmark placement and lighting in the four representative environments.

### Living Horizons · C · Representative environments

Added cullable strips of architecture and vegetation in perspective behind the original shore. Reviewed the river, giant trees, cave ceiling and layered cloud deck at three checkpoints in portrait. Replaced a suspended ice strip with anchored ridges, opened a clearing for moonlight, gave the aqueduct abutments, increased snow separation and broke up the vertical rock shading. A live reload interrupted one development capture. Repeated it after the edits. Typecheck, 261 tests in 34 files and build passed. New tests check independent styles, matching LOD samples, deterministic terrain, valid geometry and disposal. Next are the seven other environments.

### Living Horizons · D · Remaining routes

Completed the other seven sets of formations. The millet slopes retain the original animated mill sites. Separated the layered mesas from the narrow stacks, the drowned causeway from the flowing valley, and Echo’s stepped arches from the turquoise geodes. The high root system sits behind the playable tree. Checked the three portrait stops on every new route. Typecheck, 261 tests and build passed. Next are the shared clock, reactions, mist and wildlife. The art pass will address overlapping crown planes in the marsh and amber grove, cliff colour separation and the cloud edges.

### Living Horizons · E · Motion and narrative cues

Linked one uniform set per route to run time, checkpoint progress, gust, quality and motion preferences. Falling water, wetland ripples, drifting fog, snow and pollen use the shared clock. The mantle of light spreads across roots, wakes dim fungal shelves and warms the glacier. Dawn continues to read the original sunrise value. Reviewed seven middle checkpoints. Typecheck, 263 tests and build passed. Next is a full composition pass, including the silhouettes of marsh roots and the distant golden crown.

### Living Horizons · F · Composition

Inspected all eleven stages and iterated on the distant amber crown, submerged roots, backlit pillars, highland field boundaries and snow. Reduced competing light sources inside the second cavern. The first panorama sweep caught a fragment shader declaration out of order in the new cloud layer. Corrected it and repeated all eleven middle stones in Chromium with no shader errors. Typecheck, 263 tests and build passed. Next are profiling, quality and camera coverage checks.

### Living Horizons · G · Profiling and quality

The first two-tour profile of the new scenery measured 229.4 ms median scene replacement. The revised grid shares indices, reuses crest samples and draws opaque relief from front to back. Median replacement measured 180.4 ms (original 151.5 ms). Separate alternating CPU-only trials of 44 warm constructions per version measured 107.40 ms before and 103.75 ms after. The eleven-stage software-rendered submission rate decreased from 6.44 to 4.71 per second. Geometry and texture counts matched on repeated visits. These timings are sensitive to machine load.

All eleven sites retain their structural points through quality changes. Camera tests cover all requested sizes and the final lift. Typecheck, 281 tests in 34 files and build passed. Reviewed the new entrance in portrait. Next is the complete Playwright matrix, final captures and documentation.

### Living Horizons · H · Stable shore landmarks

The quality contact sheet exposed a change in waterfall height and crystal placement when the near bank added plants. Preserved each affected stage's original High stream at the start of its landmark pass. Added six tests for identical landmark positions across quality settings. Recaptured all eleven middle stops in Low, Medium and High. Compared the High meadow vertex, index and instance buffers against 436471b across all stages. All matched, so the original High comparison captures still represent the final layout. The separate middle-only sweep uses a shorter global animation sequence than the three-stop sweep.

All 287 tests in 34 files, typecheck and build passed. The existing Three.js chunk advisory remains. The 143 stage views stayed below the draw and triangle limits. Next is the completed browser report and comparison gallery.

### Living Horizons · H · Final QA

[Gallery, reproduction and test evidence](docs/living-horizons/README.md) include all 66 matched pairs, a detail comparison, per-stage metrics and Dawn Summit. Reviewed three checkpoints per stage in portrait and landscape plus five additional sizes. The additional landscape test covered movement, charge, cancellation, rotation and freeze. The menu, play, touch, settings, gates, atlas, gallery, living forest, performance and chapter 8–11 browser runs passed with local data. The final build contains 841,298 bytes across all assets. Peak counts in 143 stage samples were 68 draws and 75,569 triangles. The separate wide home view had 67 draws and 120,813 triangles.

The repeat on the final code measured 8.36 submissions/s and 116.3 ms median scene replacement. The earlier comparison was 6.44/s before and 4.71/s after. Even the unchanged home varied significantly, so neither a fixed speedup nor 60 FPS on mobile is established. Counts matched across both tours. Long-term hardware behaviour remains untested. Gameplay, UI, progression, saves and deployment configuration are unchanged. Integration is reserved for the owner.

### Obstacle art · docs(art): trace gameplay sites and capture reproducible obstacle fixtures

Baseline 602f999. Audited the stage catalog, Run, all four journey controllers and home. The inventory counts authored roles, including dynamic encounters. Captured 53 fixed views and 53 closer frames with save traffic blocked. Reviewed existing gameplay shots and the original opening references. npm ci, 287 tests, typecheck and production build passed. Three.js emits its existing chunk-size advisory. Next, replace generic forms and keep the reference camera and all simulation contracts.

### Obstacle art · feat(art): carve relay mechanisms and align growing decks and optical paths

Extracted a shared facet builder. Added inset sockets, turning lenses, receivers, gilled springs, three types of bridge, frosted barriers, slippery surfaces and the tree heart. Both ray systems now share one instanced renderer per scene. Reviewed close and normal frames, then added paired strands, glints and model-space wear. Fixed the local fixture intercept for hot module URLs. All 287 tests, typecheck and build passed. Next, tie shared marks, transport and hazards into the different routes.

### Obstacle art · feat(art): fit carved seals, garden lanterns and ribbed vessels to their landings

Added tiered gate fittings, planted cages, raised checkpoint joints, shoreline blocks, leaf blades and ribbed pads. Kept stalks with the hidden flower and the full radius under folding lilies. Compared River, Marsh and three forest views at actual scale. Verified 287 tests, typecheck and production build. Next, improve encounter silhouettes, anticipation and feedback.

### Obstacle art · feat(animation): stage the ram, moth, shadow and thief encounters

The ram leaves its lane on the ground through the charge. Added warm fracture walls, a fixed dive radius, a low plated crawler, thief face and scarf, and feedback from state edges in the bounded trace pool. Reviewed 17 frames across the first three stages. Typecheck, 287 tests and build passed. Companion mechanisms and final verification remain.

### Obstacle art · feat(art): build the companion crossings, shutter, carriage and summit ice

Reworked the four companion routes. Winged perches, lockwork and structural details follow their actual states, including independently latched return paths. The summit ice clips to iceEdge. Inspected matched portraits for the chapter, including the split light, lifted shutter and twin pads. Typecheck, 287 tests and build passed.

### Obstacle art · perf(rendering): trim hidden scenery and bound obstacle effects across resets

Skip unused walls, leaves, arches and shadow passes. Fit the eclipse warning to one scalloped plane. Drive the reflected receiver from the traced ray and ease back the secret leaf with the opening flower. Added 15 model, footprint, shader, lifecycle and state tests. Fixed two typing errors in the new tests. Typecheck, 302 tests and build passed. A paired construction run measured 105.15 → 98.85 ms median after warm-up on this host.

### Obstacle art · fix(art): keep the stolen star visible and refine leaf ribs and spring caps

A matched close-up showed the star buried in the thief. Lifted only its render position above the ears and tested return to the normal carry. Curved lateral veins replace the regular visual stripes and the cap freckles follow its shoulder. Inventory counts now check against level data and runtime journeys. Replaced a sampling-count assumption in the new soak test with an exact transition check over 36,000 ticks and 100 openings and closures. Typecheck, 306 tests and production build passed.

### Obstacle art · test(art): add paired state captures and an input-driven charge replay

The harness covers 53 normal poses plus 12 optional transitions and secret paths. It fixes the debug forest inventory for the unclaimed flower. A 31-frame real-input replay checks both player contact and wall break. Added a local sheet builder for paired views, lens detail, quality tiers and the reduced presentation. Typecheck, 306 tests, build, script parsing and whitespace checks passed.

### Obstacle art · docs(qa): publish obstacle plates, browser evidence and release measurements

[Catalog, capture instructions, before and after plates, input replay and browser results](docs/art/README.md) cover the 11 routes and home. Passed 306 tests, typecheck, production build, local Chromium regressions and WebKit layouts. After a navigation timeout the forest test now also samples the occupied crossing, recall and far bank. Paired High landscape peaks were 72 draws and 129,829 triangles. Tours matched live geometry and texture counts. Median construction changed from 96.75 to 99.65 ms. SwiftShader results varied by sample and do not establish mobile speed. No changes to simulation, persistence or deployment. Merge remains with the owner.

### Environment art · 1 · Reference and diagnosis

Base 602f999 passed both TypeScript checks, 287 tests and the production build. The existing Three.js size advisory remains. Separate near and distant placements close the sightline below the moon. The marsh has paired fans of stilt roots, autumn arches repeat in front of the older tree, and the horizontal cliff bands stop at the bridge. Added four controlled phone routes to the gallery. Reference view is the high flower ledge, with a bent elder on the left and an open moon to the right. The next steps address tree construction and composition there first, then geology, materials, other routes, gameplay integration and performance.

### Environment art · 2 · Moonlit reference

The high flower ledge and jump now look past a crooked elder to the moon. Nine habits share continuous branch paths and short-range root flares. The first pass exposed disconnected vines and an occluded moon. Anchoring the fronds to sprays, moving the distant trunks and grouping caps by tree corrected these. Reviewed the monochrome sheet, upper and lower ledges and wide views. 297 tests, typecheck and build passed. Next are landforms and the far bank.

### Environment art · 3 · Landforms

Split the skyline into authored divides, saddles and relief families. Anchor beds, ledges and shadow cuts to the same canyon walls. Inspected portrait and wide stops across 3, 4, 6, 9 and 11. Type check, 308 tests and production build passed. Next refine material scale and the waterline.

### Environment art · 4 · Wood, stone and moving water

Indexed faces carry a material tag. Directional grain and shelf bands soften with depth. Lean and taper project onto the existing water field, with specular streaks clustered between sheltered banks. Inspected both elevations on 4 and the autumn and marsh banks. Type check, 309 tests and build passed. Next replace the other near woods and connect them to their landmarks.

### Environment art · 5 · Route composition

Placed banks around the eleven sets of clearings and integrated the restored garden. Updated the cypress knees, alpine shelves, vaults, two crystal seams and heartwood. Reviewed the eleven portrait midpoints, home, silhouettes and four phone approaches. A second pass resolved partially buried canyon ruins and a disconnected autumn arc. Type check, 320 tests and build passed. Next integrate the playable banks, decks and range markers.

### Environment art · 6 · Gameplay surfaces and phone framing

Replaced the basalt fence with linked shelf sections and local talus under the original lip. Both plank runs use the existing floor intervals. Growing crossings retain their warning markers. The light field reads pickup state without changing shield or world radius. Moved gusts into the top gap, refined touch trim and shifted the portrait jump control clear of the low socket. Reviewed 18 views across stages 4, 7 and 9 and repeated the three midpoints after breaking up overly continuous strata. Type check, 321 tests and build passed. Remaining work covers profiling, broad regression checks and the gallery.

### Environment art · 7 · Performance and motion

Indexed shoreline buffers and grouped placement bring the median stage geometry allocation from 4,681,635 to 3,377,825 bytes. The two 11-stage tours retained stable renderer counts. On the same SwiftShader host the movement replay matched all 48 positions and reduced median time with readback from 258.8 to 207.45 ms. Performance on a physical phone remains unknown. Added reproducible storage, movement and state comparisons and a face-index test. Type check, 322 tests, build and the isolated API suite passed. Next complete the visual comparisons and regression report.

### Environment art · 8 · Matched crossings

Captured all eleven routes at their first, middle and final stones on both builds at 360 × 640 and 844 × 390. Inspected the full route contact sheets for landmark clearance and exits. Added paired WebP sheets outside the shipped build. The performance and correctness checks for this renderer passed in phase 7. Next check the directed phone views, contrast, touch controls and save fixtures.

### Environment art · 8 · Phone views and values

Verified 77 matched states and image dimensions. All 66 route stops submit fewer triangles. One extra draw occurs at the Frozen Forest start. The opening keeps its original draw and triangle counts. Reviewed the full-size phone views, silhouettes, garden, grayscale and six root states. Portrait touch, settings, mirrored input and landscape rotation passed. The first root run completed the crossing but timed out on the following navigation. Record the crossing separately on the repeat.

### Environment art · 8 · Crossing and device checks

Recorded the wisp on the live leaf deck and on the bank beyond the checkpoint. A repeat on SwiftShader exhausted the 30 s screenshot timeout with queued frames. Allow 120 s for a readback or garden navigation while retaining every simulation step and assertion. The full replay then passed, including the lantern visit and reduced effects checks. Low and Medium passed at eleven stops. All four companion chapters, fresh and restored games, both endings, Chromium layout, Linux WebKit layout and the local production asset check passed. No device timings were inferred.

### Environment art · Original comparison

All 55 additional viewports and the matched baseline root sequence passed. Documented the original review against 602f999. During review, main integrated obstacle art in #18. Keep the new obstacle models and interaction timings, reconcile the light and bank changes, then check the combined world against 086b3a4.

### Environment art · Integrated gallery

Captured and inspected 77 matched pairs against 086b3a4 after incorporating the obstacle models. All 66 route views submitted fewer triangles. The root, occupied deck, recall, arrival, lantern and reduced effects replay passed in 21 views. The combined branch passed 341 tests, strict type checking, the production build, the local API suite and the asset inventory. Main received the renderer via #19 during capture. The merged tree at add7a16 matches the measured code at 5fe9ab2 exactly. Continue the report and capture timeout on a separate branch. Movement, rotated touch layout and production timing are the last integration checks.

### Environment art · Integrated validation

The 48 movement samples followed identical paths. The median SwiftShader step with readback changed from 292.3 to 252.9 ms. The separate restored-home production test measured 2.51 to 2.80 submissions per second on this software renderer. The rotated touch tour and atlas replay passed, including the final checkpoint, old cache, both endings and eleven cleared gates on reload. Repeated typecheck, 341 tests and build passed. See docs/master-environment-art/integrated.md for the camera counts, limitations and raw timings. A physical phone pass for sustained performance, safe areas and fine foliage in motion remains open. No live saves or deployment were used for verification.

### Portal art · record isolated extents alongside matched camera views

Started at 086b3a4 and fast-forwarded to 90eb3ee after the environmental update. The portal model and triggers match both trees. Local captures on 90eb3ee cover 41 poses, including 11 forest destinations, 11 entries, nine exits and the six orbit samples. The mask excludes only the ground spill. Fixed the initial Playwright URL argument. Clean install, typecheck, all 341 tests and the production build passed. Next compare three artistic treatments before integration.

### Portal art · carve sun, crystal and flower gates and recess their living vistas

Compared three in-game studies at the same camera. The hybrid kept legible channels and a climbing side vine with 57 calls and 98,491 triangles in the central view. Chose this over the bare relief and the overgrown treatment. Reused the outer coordinates and the spring seed for the moss. The first nine paired masks match exactly. Typecheck, 341 tests and production build passed. Next add transition cues and refine each destination.

### Portal art · give each destination a seal and time the crossing light to real visits

Added eleven 15-pixel glyphs packed into row uniforms, three interior landscapes and contact lighting. An actual visit or completion drives the arrival light. The existing return fade drives the inward sweep while the clock is frozen. The geometry and game rules are unchanged by animation. Measured 2,221 / 2,253 / 2,261 triangles for tide / solar / bloom, down from 2,291. Verified the first and last idle mask at six seconds. Typecheck, 358 tests including 17 new portal checks and the production build passed.

### Portal art · compare matched views and exercise touch returns for every destination

Recorded 104 paired camera poses with identical inclusive bounds, origins, yaw and draw counts. The eleven route selections, twenty-two walk-outs and eleven direct re-entries passed in local Chromium with a simulated completed profile. The live-capable runner intercepts all API requests, disallows other origins and uses no development overrides. Chromium and WebKit layout checks, the idle loop and reduced-effects comparison passed. Typecheck, all 358 tests and build passed.

### Portal art · publish portal studies, matching bounds and browser measurements

[Portal art and motion](docs/portal-redesign/README.md) includes all 31 structures, the 104 paired camera measurements, the six-second animation, the final color ramps and [test results](docs/portal-redesign/validation.md). All local browser checks passed, including two scene tours and simulated touch and WebKit. The three-pair SwiftShader preview median changed from 321.5 to 299.9 ms per frame. First readback increased from 2,396 to 3,265 ms with high variance. No physical hardware claim. Final npm test (358), typecheck, build and diff checks passed. The existing Vite size advisory remains. No changes to gameplay or data.

### Cave art · Refine waterfall artistry

The four Crystal Cave falls and two Echo Cavern falls now share a curved curtain, split flows, a broken rock basin, spillways and a bounded spray batch. Original mouth heights and the next shore samples come from 6bccd48. The new geometry uses independent seeds, the existing reflection field, the shared accessibility clock and scene disposal. The distant cascades, frozen puzzle, portals, game rules and save path are unchanged.

[Matched frames, motion and diagnostics](docs/waterfall/README.md) cover all six sites, six viewport sizes and five display modes. The 66 pairs include identical Frozen Forest and River controls. In the standard High tour Crystal Cave used 42 calls / 34,969 triangles and Echo Cavern 46 / 32,094. The new spray costs one extra call. Three paired fixed-camera SwiftShader runs had median render times of 99.0 → 117.8 and 112.3 → 124.7 ms respectively, with a wide spread. Physical mobile frame rate remains unmeasured.

All 366 tests including eight new waterfall cases, typecheck, production build and the local atlas, landscape, settings, gallery, performance and nature browser scripts passed. The existing Three.js size advisory remains. The full dist directory weighs 896,987 bytes. Owner review only.

## Beyond the Dawn · foundation and routes
- Verified main 1f49a40, the eleven-stage catalog and the current save projection. See docs/beyond-the-dawn/inventory.md.
- Base checks passed including 366 Vitest cases, typecheck, build and Chromium chapter 11. One usable star. Rebuild solved milestones from the existing numeric stone on a safe bank.
- Add four playable journeys, gate seals, map, chapter audio, profiles and controlled exits. Test a real-input route and optional solutions for each.

## Beyond the Dawn · integrated journeys and release checks

Dawn Summit opens Rain Gardens, Amber Conservatory, Moonshadow Observatory and Sea of Memories in order. The existing journey loop now handles non-draining irrigation, safe reversible plant forms, marked shadow surfaces and recorded pearl paths. The last scene is skippable. Each route has one optional flower and a permanent forest keepsake. The map, walking paths, bank cover and water reach all fifteen gates.

Save version 1 and all shipped identifiers remain stable. Stones rebuild solved banks with the light and companion. Temporary recordings stay out of saves. Conflict reconciliation preserves plantings with flowers an earlier client never saw. The local D1 API suite covers restricted clients, recovery and the new final rank. No database change is needed.

477 Vitest tests passed in 46 files, along with typecheck and build. The local Worker served 975,899 bytes matching the build. The existing Three chunk advisory remains. Chromium completed all four routes with optional blooms at High and Low, verified all 18 new nonzero checkpoints and revisited the map after reload. Gates, landscape and repeated scene diagnostics cover all 15 routes. The new mid-route samples took 30–41 draws and 15,628–44,372 triangles. SwiftShader measured 10.31–17.46 submissions/s for those samples. Real phone frame rates and unaided first-time pacing remain unverified.

See [chapter notes, screenshots and browser diagnostics](docs/beyond-the-dawn/README.md). Owner merge only.

## HD world expansion · audit
Verified ae7bddde, the existing fifteen gates and the separate #26 follow-up. Preserve both routes per outer gate. See docs/hd-world-expansion/baseline.md. Clean install, typecheck, 475 tests and production build passed. Captured reference views locally with a detached baseline checkout. No live requests.

### HD pixel pipeline
Added 360/480/720/1080 targets with viewport, memory and hardware caps. Auto first removes decorations. Geometry stays resident across density-only changes. The opening veil now scales with the buffer. Extended the browser matrix and preserved the original Low pixel tests. Typecheck, 478 tests, build and Chromium settings, keyboard, audio and mirrored touch passed.

### Shared living environment
Introduced scene-owned arc-length ribbons, deterministic bounded spray and airborne fields, folded foliage, canopy caps and a single set of render uniforms. Typecheck, 479 tests and production build passed. The disposal test covers all three new GPU buffer owners. Integrate and inspect the fields in the remaster pass.

### Home and gates 1–11
Added moon vines and responsive garden cover, changes to porcelain shading and gaze, strata, contact shading, broken water highlights and authored shoreline accents by biome. The fixed orbit and original gameplay data are unchanged. Typecheck, 479 tests and build passed. Reviewed the matched opening at 360 and 720 internal pixels. The full comparison sweep is in progress.

### Four journey specifications and fixed-step traversal
Wrote the four puzzle specifications before implementing shared crossings, wing commands, valves, the side spur, cooling, sling and guided motion. All ten new simulation tests pass, including all four input-only solutions with their flowers, both handoffs on the final island, restarts and falls. The map and renderer are not wired in this commit.

### Luminous Caverns
Wired the second-path fixture and the shared banks, switch inlays, HUD and sampled decks. Reviewed three cave compositions in Chromium at 720 × 1280. Added broken cap lights and pendant gills after review. The initial cavern frames cost 25–28 calls. All 489 tests, typecheck and build passed before the gill adjustment. Next are the silk garden and the two guardians.

### Crimson Silk
Added multi-ring catenaries, lit coral fans, pendants, loose filaments and energy travelling across the web. TypeScript passed. The sling uses the same time and displacement function for carried motion and drawn geometry.

### Astral Ocean and upstream integration
Rebased the local feature series onto 268acce136c1d3d99cbc79c7b3a5d5329e77211c after the owner integrated #26. Retained the initial comparison run. Built the tide-singer from body, fluke, fin, eye and wake samples in one draw. Instanced bells share a pulsing dome and trailing filament shader. TypeScript passed. No input video pixels or sound were used.

### Ember Depths
Introduced the moving lava field, volcanic chimneys, articulated feather fans, separate tail deformation and caldera sparks. Reviewed portrait captures from all four realms. Node 24 typecheck, 491 tests and Vite passed. Additional foreground separation, guardian movement and gallery review remain.

### Mixed save support
Negotiated an optional four-slot progress track inside v1. The old projection keeps every garden ID, checkpoint and flower. Legacy clients cannot clear hidden seals. Added a disposable in-memory Miniflare harness. API checks passed for old and new clients, projection, recovery, concurrent writes, stale revisions and 8192-byte validation. A full synthetic save uses 792 bytes and its PUT envelope 833 bytes. Corrected a projected no-op that reordered occupied sites. Typecheck and 495 tests passed.

### ELOWISP-HD-WORLD-EXPANSION-001 · Integration and review

The [initiative record](docs/hd-world-expansion/README.md) starts at ae7bddd and includes the forest and recording improvements through 268acce. The original feature branch reached e36e23b. PR 27 was independently merged into main at 8f1f79f while verification was underway. The review branch was based on that integration. Never roll the Worker back past support for the optional Depths stamps.

The follow-up adjusts the guardian camera, portal crowns, riding bell, final reservoirs, sustained-load response and browser verification. The [gallery](docs/hd-world-expansion/gallery.md) includes real play, matched poses and motion sequences. Clean build, strict checks, 498 unit tests, isolated API checks, four full new routes and 280 profile/orientation visits passed. See [validation](docs/hd-world-expansion/validation.md) and [measurements](docs/hd-world-expansion/performance.md) for scope and limitations. Physical-device timing and listening remain open. Release decisions stay with the owner.

### ELOWISP-HD-WORLD-EXPANSION-001 · Frame and input timing

PR 28 was independently merged at 1830aaa. Its [four jobs](https://github.com/Arasherr1/Elowisp/actions/runs/52261926889) subsequently passed. Follow-up work on feature/hd-frame-safety starts from that merge. Under concurrent software rendering a local PUT approached the 8 s deadline during a first ending draw, and the landscape test sometimes ticked before delivery of pointer cancellation. Keep the synchronous disk snapshot, start the unchanged PUT deadline after the frame and wait for the browser cancellation event before driving the next manual tick.

Clean install, both strict checks, 499 tests, build, isolated API and the cold download test passed. Run the two browser regressions with the local [reproduction guide](docs/hd-world-expansion/reproduction.md) and inspect the PR checks. There was no manual release or production data operation. Hardware timing and audio review remain outstanding.

### ELOWISP-STUDIO-INFRA-001 · Baseline and synchronization

Started at b06bda45057d432f1083c94684d9067e4ed19540. Keep the four shared gates and existing production configuration. The client now limits automatic retries per outage, observes a quota cooldown across further checkpoints in the session and leaves the latest queued save on the device. Added synthetic outage coverage and a local Worker/SQLite probe. The host cannot fetch uncached npm dependencies in its isolated network namespace. The three required npm checks were attempted locally and could not start. Keep hosted verification independent. No live operation.

### ELOWISP-STUDIO-INFRA-001 · Spring pilot

The [initial verification](https://github.com/Arasherr1/Elowisp/actions/runs/52332292966) passed type checking, Vitest, production build and in-memory API tests. Added a precomputed fan of fluted crystals behind the spring in Luminous Caverns. The generator and material sheet are offline. The regular build reads a packed TypeScript constant. The same renderer, ridge batch and game clock remain in use. The puzzle, camera, stage IDs and Worker are unchanged. Compare the candidate and approved baseline under identical display settings before accepting the art.

## Paired journeys · luminous environments

Started on clean origin/main b06bda4. Integrated world-space geology, folded rain leaves, outlet and pool geometry, a woven loom, sculpted ocean life, a feathered guardian and architectural variants across both sets of gates 12–15. Independent inspection led to changes in decorative whale framing, pool registration, stair braces and Low thread stability. The gameplay and save layers are unchanged.

The build, type check, 508 tests and local isolated API passed. A Group fixture corrected an initial test compilation error. The 96 matched High gameplay pairs cover camera movement and interaction in both orientations. Peak calls in those frames stayed at 64 and peak triangles changed from 64,077 to 72,201. Repeated visits matched geometry and texture counts. Software frame intervals varied widely. In particular, Rain needs hardware profiling. See [the measurements and commands](docs/luminous-environments/performance.md) and [per-stage evidence](docs/luminous-environments/README.md). Keep large raw captures and the reference pack outside the bundle. Owner review and physical-device timing remain open.

Merged origin/main 6bdf642 into this branch. The cavern keeps the new grotto and springs together with the fluted geodes from the spring pilot, whose data import is now named `geodes`. The measurements above predate the merge. npm dependencies were unavailable during the merge, so the three npm checks did not run locally. The geodes and the new grotto still need a visual comparison.

### ELOWISP-STUDIO-INFRA-001 · Dedicated CPU queue and integration

PR #31 was merged separately at 6bdf642 and PR #30 brought the new grotto into main at 9c52a28. Continued from this combined, approved tree on a fresh branch. Use fd21668, the pre-integration parent of the new grotto, to isolate the geode addition in the new scene. Local generation, synthetic Worker checks, route validation and Three scene construction use the CPU host. Staging caches are separate from builds. A branch-only hosted verification exercises the CLI without any persistent runner or production connection. The production build command and runtime code are unchanged by this follow-up.

## Garden and silhouette follow-up on 9c52a28

Reviewed the integrated cavern entrance after the merge. The geodes flank the waterfall and leave the crossing clear. Moved the decorative rose school out of the whale's path and adjusted the phoenix's turn, altitude and trailing feathers at Hearth 3. Separated fixed Rain Gardens banks for camera culling, indexed the rain ribbons and ordered the two garden backdrops front to back. No game, camera, save, Worker or control changes.

Local type checking, 514 tests in 51 files, Vite build and the in-memory Worker test passed. A new test initially needed an array guard for the shared material. The chunk size advisory remains. Pixel writes fell in both garden samples. Rain timing on SwiftShader was mixed. See the [comparison and measurement notes](docs/luminous-environments/garden-and-creatures.md). Actual phone timing, dim-panel contrast and owner review remain open.

### ELOWISP-STUDIO-INFRA-001 · Queue hardening and paired timing

Continued from the integrated queue at aef7a82 and refreshed against 1e6a0f3 with PR #32. For this later tree the difference against fd21668 also includes garden and silhouette edits. Use the ab78f80 comparison below for the isolated asset delta. The [combined pilot](https://github.com/Arasherr1/Elowisp/actions/runs/52388380765) completed all 21 steps at ab78f80. GitHub ran 510 game tests, type checking, the production build and isolated API checks. At High portrait stone 2, the new grotto with geodes took 26 draws and 44,941 visible triangles. Its preceding version at fd21668 used 26 and 41,791. The single software timing sample worsened from 132.8 to 192.1 ms P95. The harness now retains a second sample with the order reversed. Check physical phones before drawing frame-rate conclusions. Added controlled plan delegation, process-tree sampling, queue tests and the [operating guide](studio/README.md). Local CPU studies use the staged Three build. The restricted host lacks npm and Chromium caches, so the full comparison runs independently on a disposable hosted runner.

### ELOWISP-EMBER-PHOENIX-OVERHAUL-001 · The Ancient Caldera

Built from main at 0d4dd4a. The Depths route at gate 15 now has four carved Hearth sites, a layered basalt chamber, branching molten falls and an articulated guardian. Its 34-second real-time ending follows six acts with a shared camera, animation and audio clock. Either reduction preference selects a six-second gift. Completion still precedes the skippable sequence. The other journey at gate 15, puzzle simulation, saves, Worker and D1 remain unchanged.

Local verification passed 533 tests in 54 files, type checking, the production build, isolated API checks, the Depths browser route and the Ember lifecycle script. The existing Vite chunk warning remains. Samples peaked at 43 calls and 61,829 triangles. SwiftShader frame intervals regressed and real phone testing is still required. See the [field guide and film](docs/ember-phoenix-overhaul/gallery.md), [measurements](docs/ember-phoenix-overhaul/performance.md) and [release checks](docs/ember-phoenix-overhaul/known-limitations.md).

### Ember Depths · The last feather

Starting at bc9e41e, the guardian now lands once, banks over the caldera and leaves through a distant sun gate. A single feather drifts back onto the lava. Its reflection, cooling rim and contact sound follow the same clock. The six-second accessible version holds the gate and lava in one shot. The ceremonial arch is separate from the playable exit. Neither journey's progression changed.

Local checks passed 536 tests in 54 files, type checking, build, isolated API tests, the Low Depths route and the browser lifecycle script. The existing Vite chunk advisory remains. Revised frames peaked at 34 draws and 64,015 triangles in software WebGL. Phone frame pacing and speaker balance still need hardware verification. See the [film, matched views and measurements](docs/ember-phoenix-overhaul/last-feather/README.md).

### ELOWISP-CINEMATIC-WORLD-OVERHAUL-002 · independent forest wings

The starting revision was 1513051, including both Phoenix Rebirth and Last Feather. The [survey](docs/cinematic-world-overhaul/baseline.md) led to a nearest-sampled engraving sheet, local receiving light, layered currents, indexed herb beds and distinct High and Ultra art. The cage of roots and luminous caps, Crimson loom, new articulated singer, rideable bells, terraces, Seed Tree, instruments and drowned arches are runtime parts of the playable levels. Ember keeps its dedicated director, lava, quill and score. Original shores and home use the same surface system. See [paired frames](docs/cinematic-world-overhaul/gallery.md).

There are now 19 physical destinations across three regions. Rank, inventory, durable ID and view order have distinct roles. Dawn has a negotiated optional history inside the original save contract. The Depths keeps its prior stamps. Preserve older access, single rewards, unknown historical clears and hidden fields on rollback. Review the [data rules](docs/cinematic-world-overhaul/save-compatibility.md) before release. No changes to D1 schema or production.

Local checks passed 572 tests in 58 files, both type targets, build and disposable API. Both four-route playthroughs passed. The bundled touch test walked all 19 destinations and preserved the simulated profile. The matrix exercised 280 views and WebGL restoration. See [verification](docs/cinematic-world-overhaul/testing.md) and [measurements](docs/cinematic-world-overhaul/performance.md). Vite still reports two large chunks. Check the physical device list before an owner-controlled release.
