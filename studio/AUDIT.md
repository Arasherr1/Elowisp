# Elowisp repository audit

ELOWISP-STUDIO-INFRA-001 · 2026-12-28 · [approved main snapshot b06bda4](https://github.com/Arasherr1/Elowisp/commit/b06bda45057d432f1083c94684d9067e4ed19540)

This is a source inventory and a record of the integration decisions. The [studio verification run](https://github.com/Arasherr1/Elowisp/actions/runs/52332671884) is evidence for revision `627c2a14edd3096047b152e4f0bf349fef0422a5` only. Earlier numbers in the repository describe their own revisions. Check the latest job report and exact commit before drawing conclusions about a later revision.

The [combined grotto validation](https://github.com/Arasherr1/Elowisp/actions/runs/52388380765) exercised the later environment from PR #30 with the geodes from PR #31. The queue from PR #33 entered main at `aef7a82`. See [the operating guide](README.md) for reproduction and outstanding checks.

## Authority and release boundary

Read [AGENTS.md](../AGENTS.md) first. Its opening release rules supersede older migration and publication instructions later in that document. [DESIGN.md](../DESIGN.md) covers several generations of the game. The seven original gates remain playable. [README.md](../README.md), [PROGRESS.md](../PROGRESS.md) and the [HD expansion record](../docs/hd-world-expansion/README.md) document subsequent journeys and the existing owner-controlled release flow.

- Only the owner merges into main. A merge triggers the existing Cloudflare Git integration. There is no studio publishing step. The package's existing deploy script includes a remote database operation and must never be used by the studio.
- [wrangler.jsonc](../wrangler.jsonc) already routes `/api/*` to the Worker first. Matching normal requests for built HTML, JavaScript, CSS, icons and the manifest can use `dist` directly. There is no broad Worker-first wildcard to remove. A miss can still reach the Worker. Keep an allowance for misses and other non-game traffic. This is a configuration review without account access.
- [vite.config.ts](../vite.config.ts) separates the Three.js chunk and proxies API requests to loopback during development. The browser uses relative API paths. [public/](../public/) contains the web manifest and icon family. Artwork is built into the application source. No studio origin, secondary host or remote asset loader is needed. The generated TS asset is imported like any other local module. Neither a browser connection to the studio nor a generator at build time is part of the design.
- [Beyond the Dawn](../.github/workflows/beyond-the-dawn.yml) watches its named feature branch. [HD world](../.github/workflows/hd-world.yml) includes pull requests to main, the synthetic API and separate browser jobs. [Studio verification](../.github/workflows/studio.yml) adds independent hosted checks. Keep unreviewed pull requests off the CPU server. The studio consumes explicitly approved source revisions only.

## Game and renderer

| Area | Source and invariant |
| --- | --- |
| Simulation and input | [loop.ts](../src/game/loop.ts) advances a fixed 1/60 s step with a 100 ms elapsed-time cap and clears interrupted clocks. [main.ts](../src/main.ts) coordinates pause, map, lifecycle, audio unlock and scene changes. `input.ts`, `player.ts`, `aim.ts` and `light.ts` own keyboard, touch, jumps and targeting. |
| Puzzle authority | [Run](../src/game/run.ts) combines authored banks, floor checks, light, hazards and checkpoint recovery. `puzzle.ts` and individual Journey classes own temporary supports. [Depths](../src/game/depths.ts) controls wings, valves, span timers and guided travel. The renderer samples those conditions. A decorative mesh never grants support. |
| Catalog | [catalog.ts](../src/levels/catalog.ts) orders 15 durable identifiers. [depths.ts](../src/levels/depths.ts) reuses the last four for alternative journeys. Gate 12 can mean Rain Gardens or Luminous Caverns. A capture must identify the route as well as gate and stone. Map selection and graphics settings stay on the device. |
| Framing | [camera.ts](../src/game/camera.ts) preserves the 360-unit short-axis composition, a 30° design field of view, an opening orbit and damped tracking with movement lead. Both portrait and landscape are active. [HTML controls](../src/ui/) sit over a pixelated canvas. |
| Raster and quality | Antialiasing is off. [pixel.ts](../src/render/pixel.ts) applies DPR once, prefers integer replication and clamps against WebGL edges and memory-informed area limits. [quality.ts](../src/render/quality.ts) targets 360, 480, 720 and 1080 on Low through Ultra. Auto begins at High, reduces detail before resolution and never selects Ultra. A detail change can rebuild graphics while the existing Run continues. |
| Terrain and trees | [Background profiles](../src/render/biomes/background/profiles.ts) select relief, ridges and landmarks. Terrain tiles share topology, sample overlapping edges and vary density. Seeded boughs, roots and folded sprays use the biome palette, a nearest-filtered canopy sheet and wind. [Grove](../src/render/biomes/mesh.ts) groups indexed faces by section and depth with four pigment bytes per vertex. |
| Light and motion | [art.ts](../src/render/art.ts) supplies seeded randomness, batching, a 4 × 4 Bayer threshold and scene disposal. GLSL lives in the render modules. Hard value bands, surface grain, local highlights and dithered cutaways keep the spirits visible. [Live](../src/render/live.ts) shares clocks, wind, star location, restoration state and bounded point fields. Decorative motion responds to accessibility settings independently of puzzle timers. |
| Water and lava | [Riverbed](../src/render/biomes/water.ts) encodes shallows, obstruction and approximate reflections. The waterfall modules and Live ribbons handle chutes and spray. [Ember Depths](../src/render/depths/fire.ts) animates the crust and guardian. Physics remains with the authored banks and crossing samples. |
| Models | [models/](../src/render/models/) includes the wisp, moth, blossoms, leaves, stones, gate carving, seals and magic. [actor.ts](../src/render/actor.ts) drives reactions. The portal threshold and latch remain gameplay controls. Ocean and fire use separate body and appendage motion. Existing procedural builders and instanced effects already serve these roles. |

The five [reference images](../reference/) show the opening gate, layered fan leaves, mushrooms and the small bright spirits against dark foliage. They are composition references only. The [environment art guide](../docs/master-environment-art/art-direction.md) explains why openings between silhouettes matter more than filling every gap. The [HD palette and hierarchy](../docs/hd-world-expansion/art-direction.md) reserve the brightest gold and white signals for interactive objects. Preserve the existing [device profiles](../docs/hd-world-expansion/quality-presets.md), 100 calls and 150,000 triangles per view and the initial download below 5 MB. The 60 FPS target still requires phone measurements.

## Pilot decision

The [earlier environment review](../docs/master-environment-art/validation.md) already documents multiple rounds of Glowing Forest composition work. Astral Ocean and Ember Depths combine articulated guardians with moving surfaces and reveal cameras. A first change there would be harder to separate from motion and visibility differences. Luminous Caverns has a clear opening around the water ribbons and a useful boundary behind the hidden flower shelf. The [previous performance report](../docs/hd-world-expansion/performance.md) records 26 draws and 46,374 triangles at stone 2 under its own test conditions. That suggested room for a small pilot, subject to a fresh matched comparison.

[Fluted spring geodes](graphics/README.md) use the existing ridge batch, seven authored sites and offline palette and geometry processing. Only the Depths grotto reads the new data. The committed module is small, though it still contributes bytes to the shared client. The pilot leaves shader code, quality thresholds, navigation and save schema intact. The [QA guide](qa/README.md) separates asset previews, real browser views and stage planning diagrams.

## Save and request review

[Browser saves](../src/net/saves.ts) keep one in-flight synchronization promise. Starting play queues the initial synchronization. The browser creates a profile only when no token exists. A returning player typically reads once, and an existing queued PUT can avoid that initial read. Legacy imports first read the full layout. Recovery obtains a new token and then reads the save. There is no continuous status polling. Discrete checkpoints, completion, planting changes and banking a newly found flower trigger writes. Concurrent events preserve the latest snapshot. Device settings and transient motion stay out of the save.

The baseline retried every failure indefinitely at up to one retry a minute. That can consume requests during long outages. The change retains the local queue, eight-second request deadline, immediate local snapshot and serialized revision protocol. Transient errors receive at most five automatic retries per failure streak with exponential delay. A 429 waits at least a minute and numeric Retry-After guidance is capped at one day. An online event or later game event can resume after the delay. Reloading starts a fresh retry budget. The recovery-code panel distinguishes queued, delayed and storage-unavailable states. If browser storage is unavailable, progress held only in memory can be lost when the page closes. A lost response during initial account creation can leave an unused server profile.

[Save validation](../src/game/save.ts), legacy projections and the separate four-slot expedition track keep v1 identifiers, revision conflicts, flower and awakened unions, newer planting layouts and advanced checkpoints. The browser preserves the old local record during v2 import. An identical server snapshot after a lost PUT response acknowledges the pending change without writing a second revision. Synthetic tests exercise these cases independently of player accounts.

[Worker routes](../worker/index.ts) cap request bodies at 8,192 bytes and use parameterized SQL. The [schema file](../migrations/0001_initial.sql) is a local fixture for this analysis. No remote schema introspection was performed.

| Operation | Access pattern and quota implications |
| --- | --- |
| POST players | One transactional batch creates the player, token and one save row. Index maintenance also contributes writes. |
| POST recover | A hashed address key limits attempts before code lookup. Cleanup uses the expiry index and removes at most 16 expired entries per eligible request. The unique recovery hash selects the player. A successful recovery adds another token row. |
| GET save | A token hash primary-key lookup joins the save by player ID. The response is projected for the requesting catalog. |
| PUT save | The same read precedes validation and a conditional update by player ID and revision. A race can require another read and a 409. Updates replace one snapshot. They do not append every checkpoint as history. |

The existing indexes support these access paths. No new index or migration is proposed. Long-term storage grows with profiles, recovered tokens, save payloads and rate-limit rows. Local SQLite plans and synthetic CPU timings cannot give actual D1 billing counters. Use the [Free validator](compliance/README.md) and have the owner verify shared usage and plan status separately.

## Existing verification tools

The following scripts exist under [scripts/](../scripts/). This inventory describes behavior. Only an execution log establishes that a script passed. Keep outputs in private directories, use synthetic progress and run development fixtures on loopback. The [previous reproduction guide](../docs/hd-world-expansion/reproduction.md) lists the broader sequence.

| Tool | Purpose and use |
| --- | --- |
| `hd-matrix.mjs` | Development tour of home, 15 catalog routes and four Depths alternatives across two orientations and seven profile or reduction combinations. Checks counters and attempts context restoration where supported. |
| `hd-frames.mjs` | Fixed manual clock at High, local camera fixtures, memory and call counts. `--depths` selects the four alternatives. `--counts-only` skips the PNGs. |
| `performance.mjs` | Native submission intervals, repeated tours, layouts, hints, quality adaptation and resource counts. The `soak` job supplies an explicit private Markdown path to avoid replacing tracked history. |
| `art-compare.mjs` | Compares the older horizon and phone logs, poses and PNG sizes. Its predefined scene list does not include the new gate 12 alternative. The studio comparator covers that gap. |
| `art-buffers.mjs` | Vite SSR inventory of typed mesh, texture and point storage, including offscreen objects. The new scene check shares its byte counter and adds paired Depths measurements and disposal events. |
| `gallery.mjs` | Local gallery and interaction captures. Pass a private destination because the default is inside docs. |
| `depths-test.mjs`, `chapter-test.mjs` | Play all four second paths using intercepted saves and actual controls, or inspect a specific original chapter at gates 8–15. The `soak` job includes the Dawn Summit handoff. |
| `touch-test.mjs`, `landscape-test.mjs` | Exercise timed touch aiming, movement, cancellation, rotation and lifecycle. Keep the local origin fixed. The touch script accepts its origin argument directly. |
| `local-api.mjs` | Bundles the real Worker and runs `api-test.mjs` through a temporary loopback Miniflare database. Its compatibility date differs from the production configuration. The emulator cannot establish live behavior. |
| `hd-download.mjs` | Cold local Vite preview on port 4173 with API and external requests blocked. Checks resource timing and complete distribution size. |

## Dependency decisions

Versions and license identifiers below come from [package-lock.json](../package-lock.json). Use Node 24 for the full check suite. The locked Wrangler and Miniflare versions require at least Node 22.19, above the older README minimum. Preserve package integrity checks and review any planned lockfile change.

| Retained tool | Purpose, resources and boundary |
| --- | --- |
| Three.js 0.180.0, MIT | Sole declared production library. Reuses WebGL on player hardware. Offline scene diagnosis uses the same revision and checks both local module hashes. |
| Vite 7.3.8 and Vitest 4.1.12, MIT | Local application build, dev fixtures and unit tests. Run reviewed code only. Separate browser timing from CPU-heavy builds and tests. |
| TypeScript 5.9.3, Apache-2.0 and Three types 0.180.0, MIT | Strict application and Worker checks. These are development tools. |
| Wrangler 4.177.0, MIT or Apache-2.0, Miniflare 5.20261217.1 and esbuild 0.28.2, MIT | Existing type generation, local Worker emulation and bundling. Keep deployment credentials absent and avoid remote commands. |
| Playwright 1.66.1, Apache-2.0 | Pin the matching Chromium build and preserve browser notices. Software WebGL consumes significant CPU and memory. Isolate synthetic browser contexts and serialize heavy captures. |
| Node, Python and SQLite | Node standard modules handle procedural geometry, PNG compression and synthetic SQL. Python standard modules manage private jobs. SQLite provides local persistence. Keep interpreters patched, pin tool versions in job reports and restrict file access. No server queue library enters the app. |

Optional candidates remain outside the required install. License families are screening notes. Before adoption, record the exact artifact, license and bundled notices, digest, converter flags, resource ceiling and reproducibility test. Use isolated jobs without credentials to process any external files.

| Candidate | Evaluation |
| --- | --- |
| Blender headless and its Python API | Potential rigging, UV and bake workflow. GPL distribution and add-on terms require review. Large RAM and CPU cost. Disable auto-executed file scripts and pin Blender plus exporter versions. The current forms need no external rig. |
| NumPy, SciPy, Pillow, OpenCV, trimesh | Potential raster, numerical and topology checks. Review BSD, HPND-style, Apache and MIT terms respectively by package and binary. Native wheels, codecs and thread pools add risk and memory use. Pin hashes and thread counts. Current typed arrays suffice. |
| glTF Transform and meshoptimizer | Potential glTF or GLB processing, typically MIT components. Bound decode sizes, version codecs and preserve extension compatibility. No downloaded meshes or loader changes are needed for the pilot. |
| Basis Universal, KTX2, WebP and FFmpeg | Consider only when a measured texture or video workload justifies conversion. Review the encoder and decoder licenses separately from container formats, including any LGPL or GPL build options. Cap decoded pixels and subprocess time. No production decoder added. |
| Codex CLI, hosted APIs and CPU inference | Hosted access requires separate authorization, cost limits and a data-sharing review. The optional local adapter checks binary and model hashes and accepts a bounded advisory action. Review model weight rights separately from inference engine licensing. The deterministic jobs remain usable without a provider. |

The pilot demonstrates one reusable generation path. It does not certify every biome, creature, physical phone, GPU driver or future dependency. Keep the [existing limitations](../docs/hd-world-expansion/known-limitations.md) in the release review.
