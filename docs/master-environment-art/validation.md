# Environment review and validation

[Matched images](README.md) · [Art direction](art-direction.md) · [Route review](routes.md) · [Reproduction](reproduction.md) · [Changes](changes.md)

## What changed

The strongest difference is visible from the upper flower in Glowing Forest. The original canopy filled the space from the spring to the moon. A single bent elder now leads into a clear view of the waterfall. The same approach gives the wetland a channel, the amber woods a view of the heart tree and the highlands room around their bridges. The level catalog, controller, physics, collision, camera, audio, progress and storage code are unchanged. The original eleven levels include four companion routes beyond the first ending.

## Review branch after the obstacle update

The project advanced from `602f999` to `086b3a4` while the environmental art was under review. Pull request [#18](https://github.com/Arasherr1/Elowisp/pull/18) added new puzzle models and 19 tests. The integrated code retains those models. [Current comparison](integrated.md) and [current camera records](coverage.md) cover the renderer merged in [#19](https://github.com/Arasherr1/Elowisp/pull/19).

The combined build passed **341 tests in 37 files**, both strict TypeScript checks, the production build, and local API and release checks. The served build matched all 873,360 bytes. The local base build measured 864,049 bytes. Three.js still produces a size advisory at 508.65 kB. The [combined buffer inventory](integrated-buffers.md) found smaller typed geometry buffers in all eleven stages. The median moved from 4,734,437 B to 3,443,081 B. The CPU texture bytes per stage stayed level.

## First pass before #18

The following timings and checks document the original environment work before integration. The initial build, active obstacle models and some screenshots differ from the review branch. Use the combined comparison above for current numbers.

The comparison starts at `602f999`. The cloud host restarted during the work. [Initial baseline](initial.md) is preserved for the audit. All first-pass paired timing below uses a re-run of the base on the same host as the final version. See [base](before.md), [revised](after.md), [paired timings](samples.md), [storage](buffers.md) and [first-pass camera records](initial-coverage.md). All numbers are local. No real account or public release was measured.

Debian 13, Node 24.22.3, npm 11.19.1, headless Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader. The browser exposed three logical cores. The container CPU quota was two. Unless indicated otherwise the viewport was 360 × 640 CSS pixels, DPR 2, with a 360 × 640 internal target and High detail. There is no hardware GPU timing here.

| Measure | Before | Revised | Sample |
| --- | ---: | ---: | --- |
| Calls per stage | 43 | 41 | Median of eleven views on the second tour |
| Triangles per stage | 49,343 | 39,424 | Same views |
| Geometry bytes | 4,681,635 | 3,377,825 | Median of eleven whole levels, including culled geometry |
| Texture bytes | 1,587,200–2,177,024 | 1,587,200–2,177,024 | CPU pixel data, unchanged per stage |
| JS heap in MiB after collection | 10.39 / 11.03 | 10.57 / 11.28 | End of first and second tours |
| Scene construction | 129.75 ms | 87.3 ms | Median of 44 warmed builds per revision without drawing |
| Motion, mean / median / p95 | 259.68 / 258.8 / 309.7 ms | 215.66 / 207.45 / 265 ms | 48 fixed steps per revision with synchronous readback |
| Idle stage interval | 313.1 ms | 296.8 ms | Median of eleven 13-interval means |
| Idle stage submission rate | 3.19 FPS | 3.37 FPS | Same short development samples |
| First pixel from local dist | 3,713 ms | 3,016 ms | Median of three fresh contexts per revision |
| Home frame interval from dist | 366.2 ms | 321.8 ms | Median of three 31-interval means per revision |
| Home rate from dist | 2.73 FPS | 3.11 FPS | Same local production builds |
| Uncompressed resources fetched | 828,527 B | 838,876 B | Same six visits, no compression on loopback |
| Entire dist folder | 841,298 B | 851,647 B | Includes assets absent from the startup request |

The two tours check for repeated allocations. Live Three.js geometry and texture counts matched when returning to each scene. JS heap rose slightly. Two samples cannot rule out slow retention. First-submit and replacement times appear in the raw tables. Three early base transitions overlapped a buffer inventory, so use the alternating construction runs to compare CPU cost. No exact VRAM, per-shader compile time, driver utilization, thermal or sustained device FPS data is available.

The 66 matched route images cover both orientations. Triangle counts fell at every stop. Calls fell in 36, stayed level in 29 and rose by one at the Frozen Forest entrance. Peak counts among these 66 images were 67 draws and 66,151 triangles. The separate home view at wing 1 rose from 54 draws and 98,226 triangles to 55 and 99,736. Other views vary with frustum coverage. The repository limits are 100 calls and 150,000 triangles per view.

### Interpreting the timings

Movement held D for twelve steps in each of four stages. Every position matched. The readback forces the browser to wait and is excluded from FPS figures. Native presentation can differ from the observed submission rate. Short Vite samples varied. River slowed from 257.6 to 284.2 ms, Tree of Life from 322.0 to 323.3 ms and Dawn Summit from 295.1 to 296.8 ms. In the development home sample on Auto, first pixel rose from 4,846.3 to 5,659.7 ms and mean / p95 from 324.4 / 692.1 to 332.8 / 720.0 ms. The local production runs above used a completed save and alternated build order. Neither set establishes speed on a phone.

## First-pass checks

- The base passed 287 unit tests. The first pass passed 322 tests in 35 files, strict client and Worker type checks, and the Vite build. Vite still reports the existing 509.29 kB Three.js chunk. There is no package lint script. The review also checks whitespace with `git diff --check`.
- The unit and simulation tests drive all eleven routes to completion, including the wind, ram, prism, ice, timed root and companion mechanics. The browser checks cover selected real inputs, navigation and endings. A person did not play every route from start to finish during this review.
- The new geometry checks exercise all nine tree habits, attachment to the parent path, taper, ground contact, deterministic placement, separation from clearings, monotone ridge positions, seam continuity, material attributes, reflection coverage and pickup radius.
- Chromium tested a fresh profile, the first gate, real joystick movement and jump, simultaneous touch, charge, cancel, stone taps on both halves, a held aim with thumb jitter, and keyboard navigation. Settings tests checked left-handed controls, persistence, audio lifecycle, mute and local root and bloom effects.
- Browser tests walked through gates, paused during a fade, collected and banked a flower on return, deliberately took a ram hit, crossed the broken wall, reached a natural exit, checked a single unlock and re-entered. The landscape test rotated the screen, froze and restored the tab, and checked all eleven stage cameras. The performance suite exercised repeated falls, optional help, disabling hints, scene restoration and Auto, Low, Medium and High.
- The local atlas test selected all seven original gates, loaded the final Tree of Life checkpoint, sent the last light, skipped after the save, unlocked Still Marsh and finished Dawn Summit from the last stone. The restored save reported eleven completed gates after reload.
- Tests in [living-save.test.ts](../../tests/living-save.test.ts) read a synthetic, completed seven-gate v1 payload from the v2 cache with the old IDs. They cover earlier caches, flowers, placements, permanent discoveries, checkpoints and preferences. The local production comparison loaded a separate completed eleven-gate fixture. No real player profile was accessed. There was no save migration.
- The local Worker test checked validation, authentication, concurrent revisions, recovery, mixed clients and rate limits. Initial emulator setup attempts failed before reaching the assertions. Using the installed Miniflare compatibility converter and a local ES module corrected startup. Both `npm run test:api` and the release check passed against a fresh loopback instance. The latter matched all 851,647 bytes and confirmed that an unauthenticated save request returns 401 with `no-store`. This was a local check only.
- Playwright WebKit 27.2 on Linux used the iPhone 13 descriptor at 390 × 844 and 844 × 390, DPR 3. After supplying missing runtime libraries locally, the layout suite passed both directions, including the gate map, entering Still Marsh, the companion, jumping, pause and resume. This does not establish Safari performance or iOS safe-area behavior on physical hardware.
- The six root states were captured through the normal input loop. After the wall closed the wisp stopped at its edge. On reopening, the player reached x = 44.75 on the bridge, recalled the light, held position for 40 ticks and reached x = 50 on the bank. The garden lantern responded twice. On Low the landing, character and wall survived with decorative motion and effects reduced. In the first run the return navigation exceeded 30 s. On the next attempt, a newly added screenshot of the far bank also took longer than 30 s. A 120 s allowance only for screen captures and the return navigation let the software renderer drain queued frames. All simulation steps and assertions were retained in the passing run.
- All four companion chapter scripts passed, including the split beam, waking the sapling, returning home and the compact gate map. Chromium's touch layout tour covered eight sizes from 320 × 480 to 1366 × 768. The orbit reached 73 calls and 128,328 triangles in its sampled sweep. Low and Medium were checked at eleven middle stops each. In the reference stage that view used 23,047, 32,035 and 42,405 triangles on Low, Medium and High respectively.

## Visual inspection

Both sets of four directed phone views replay a real jump to the flower, a tap on the first amber socket, a companion handoff and a gust over the occupied plank. They reproduce the situations from the supplied references. The same local scripts drive both commits, so timing and browser chrome can differ from the owner's screenshots. The comparison checks pixel dimensions, logged positions and applicable light and companion states for 77 pairs. It makes no pixel-equality assumption.

Reviewed the four phone approaches at capture size, the two elevations of Glowing Forest, the six states of the living barrier, the garden wings, monochrome geometry and all eleven middle views in grayscale. Contact sheets cover the portrait and wide stops. The first pass still put vines across the moon. Attaching them at the branch, opening up the far trunks and relocating the small mushrooms restored the space between the two banks. Later revisions fixed a suspended autumn arch, exposed the bases of the canyon piers and broke continuous bands under the playable shelf.

## Remaining limits and extension

- At 320 × 480, a mirrored 88 px control with a 32 px inset can cover part of the lower bank and the bottom of the light field. The wisp, stump and prompt are visible in the captured frame. Recheck that combination if the HUD grows. In short landscape windows the horizon crops the moon in favor of the landing.
- The water field approximates static silhouettes. It cannot reproduce every moving prop. The crowns use cutout sprays and the distant woods use thinner geometry. A new species needs a silhouette pass at both distances. Fine cutout edges, presentation jitter, monitor-specific contrast and the visibility of far ridges still deserve review in motion on-device.
- The short browser runs do not measure a phone's sustained frame rate, thermal throttling, a real notch or WebGL context recovery under OS memory pressure. Check a midrange Android device and a recent iPhone through a full level and a return to the garden before release. Pay particular attention to River, the restored garden and the tall dawn skyline. Measure on hardware before setting a new rendering budget or adding a tier.
- All measurements used local builds. Git confirms the environment merge at `add7a16`. Production delivery and player data were outside the review.
