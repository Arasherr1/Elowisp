# The Living Forest

## Starting point and priorities

The two remote heads `main` and `feature/living-forest-update` matched at `e1b8d11`. The existing branch had no extra work to port. The initial checkout was clean. Reviewed the design, progress, development and release notes, reference frames, seven definitions and tests. [Original diagnostics](before.md) and the **Before** column below were taken from that revision.

| Area | Existing design and decisions |
| --- | --- |
| A • Face | A flat-colour Three.js batch renders each actor. The upper companion already had eyes, the lower player did not. Keep the cream mesh and eyelid motion in the body batch. Keep movement and collision independent. |
| A • Third root | Both Tree and Frozen used the same wall thaw and ice floor. Keep the relay, socket, warm-up and timed recall. Give Tree a split bark mesh, solid soil and a fully grown crossing before collision releases. Preserve Frozen friction and walls. |
| A • Persistence | Seven catalog IDs, ordinal unlocks through 8, v1 save payload, local queue and Cloudflare D1. Retain both prior cache import and current keys. No schema or binding changes. |
| B • Forest | Vite and strict TypeScript, procedural Three.js layers, stepped and dithered shading, integer pixel scaling and an HTML overlay. Use seeded geometry, pooled effects, and stronger differences in shape between active and idle puzzle markers. |
| C • Play | The main loop swaps the forest, runs and ending. The fixed 60 Hz controller already has 100 ms each of coyote time and jump buffering. Keep both. Address orientation, camera follow, held touch input and recovery in place. |
| D • Return | The current Web Audio synthesizer, planted flowers, seven awakened locations and ending already provide progression. Reward a return trip with transient reactions, with no extra collectibles, account data or gate. |

## Route review

Difficulty is a design assessment. Coordinates below are horizontal map units, not new save keys. The recorded checkpoint is an index. Carry the light to secure it.

| Route and purpose | Main mechanic and supporting beats | Reading the route on a phone and recovery |
| --- | --- | --- |
| River • trust, introductory | Light opens lilies, then a ferry moves, followed by the first shadow. The side stone hides a flower. | First gold stone can compete with the light. Keep a reachable ripple, use a folding-lily warning and give the first landing time to settle. Seven markers at 0, 4.65, 10.2, 17.2, 22, 33.7 and 44 include both ferry banks. |
| Wind • patience, moderate | Throw with a tailwind, wait out a headwind, then recover the light from the thief. | A close foothold can be mistaken for a socket. Show the distant stone in the throw view and the gust direction. Eight markers at 0, 5.6, 14, 21, 27.6, 33, 43 and 55 keep a missed window local. |
| Moth • courage turning to trust, demanding | Lure the ram to the seam, time a ramp jump, dodge and ride the moth. | A thumb can hide a warning ring. Retain arrows and short danger text, including with hints off. Six records at 0, 9.5, 19 and three at 23 preserve the arena phase without overlapping three markers. |
| Glowing Forest • wonder, moderate | Spring into a high canopy, learn temporary vines, then cross a sloped path and a diagonal one. | Jump peaks and the offset final landing are easy to lose on a short screen. Keep the cap and destination visible and distinguish growth from the countdown. Five markers at 0, 8.5, 19, 35.3 and 52.5 are on solid banks. |
| Crystal Cave • concentration, demanding | Turn one through four mirrors, route a beam, and find an optional vault. | Nearby facets can crowd a fingertip. A direct tap or the action button turns a reachable mirror. Beam direction and receiver feedback matter more than saturation. Five markers at 0, 15.2, 31.3, 51 and 67.1 isolate each circuit. |
| Frozen Forest • restraint, demanding | Thaw a first wall on foot, learn momentum on ice, then combine a spring, timed crossing and waterfall detour. | Stopping on the strip is deliberately harder. Preserve the distinctive blue surface, show when a crossing will fold and keep solid reset points. Six markers at 0, 9, 21.8, 31.5, 40.3 and 54.4. |
| Tree of Life • reunion, final combination | Rise on a cap, wake a vine, route a prism, part the third root and offer the light at the heart. | Ice made the third socket slippery and confused the autumn palette. The new root charges, parts and folds into both banks. Recall while crossing cannot remove the floor. Four markers at 0, 18.5, 35.4 and 49.3 record the three roots before the ending. |

## Phone captures

Each view is a CSS-pixel capture at 390 × 705, DPR 2. The sequence uses the same starting stones and inputs. Tree's old momentum changes the final stopping position. The names of the six states in **Before** refer to the equivalent point in the input sequence.

| Scene | Before | After |
| --- | --- | --- |
| Player and companion | [Before](before/friends.png) | [After](after/friends.png) |
| River • bright face | [Before](before/route-1.png) | [After](after/route-1.png) |
| Wind | [Before](before/route-2.png) | [After](after/route-2.png) |
| Moth | [Before](before/route-3.png) | [After](after/route-3.png) |
| Glowing Forest • dark face | [Before](before/route-4.png) | [After](after/route-4.png) |
| Crystal Cave | [Before](before/route-5.png) | [After](after/route-5.png) |
| Frozen Forest | [Before](before/route-6.png) | [After](after/route-6.png) |
| Tree of Life | [Before](before/route-7.png) | [After](after/route-7.png) |
| Third barrier | [Before](before/closed.png) | [After](after/closed.png) |
| Charging | [Before](before/activation.png) | [After](after/activation.png) |
| Parting | [Before](before/opening.png) | [After](after/opening.png) |
| Clear crossing | [Before](before/open.png) | [After](after/open.png) |
| After recall | [Before](before/warning.png) | [After](after/warning.png) |
| Closing | [Before](before/closing.png) | [After](after/closing.png) |

| Original obstacle | Living roots | Open path |
| --- | --- | --- |
| ![Ice across the sunlit bank](before/closed.png) | ![Amber seams during activation](after/activation.png) | ![The two banks connected](after/open.png) |

[Low detail in sunlight](after/low-roots.png) · [Low detail at night](after/low-dark.png) · [Garden visit](after/welcome.png) · [Return after lifting the flower](after/return.png)

![Two fingers steering and jumping on River in landscape](after/wide-touch.png)

[Map](after/wide-map.png) · [Short-screen controls](after/wide-controls.png) · [320 × 480](after/phone-320.png) · [Wide Tree of Life](after/wide-7.png)

## How to play through the changes

Start Vite with `npm ci` and `npm run dev -- --host 127.0.0.1`. The following development URLs use isolated fixture data without server writes. For normal account testing use a local Worker as described in [Development](../../README.md#development).

1. Open `/?forest&wing=12`. The lower spirit has two eyes. Wait through a few blinks, move both ways and jump. Check again at `/?level=1&stone=1` and `/?level=4&stone=2`. Turn on Reduced motion to hold the face still.
2. Open `/?level=7&stone=2`. Walk right to the last socket. Leave the light there with E or the star. Watch the seam light for 1.12 seconds and the bridge form over 0.58 seconds. Walking into a closed barrier should stop the player. The leaves part when the path can carry the player.
3. Pick the light up while still on the near bank and wait. The markers disappear along the path before it folds away. Reactivate, walk halfway across and recall with a held E. Wait four seconds, turn around or cross. The path stays up while occupied. Reach the safe stone carrying the light to lock the crossing. Verify ice momentum separately in `/?level=6&stone=1`.
4. Rotate at the river, keep moving and jump with a second finger. Try Pause, Settings, Controls, then change the inset or handedness. Resume, aim and cancel. Return from another tab and check that movement has stopped.
5. In `/?forest&wing=11.26` walk forward briefly to the east lantern. Lift its flower, step back past the ring and return. The site still opens wildflowers. This uses the existing awakened flag. The reaction alone writes nothing and grants no required progress.

The portrait script drives the real controller after selecting starting stones. Run `node scripts/living-forest.mjs /tmp/elowisp-portraits` for a new set. Run `node scripts/landscape-test.mjs http://127.0.0.1:5173/ /tmp/elowisp-wide` for wide views. Captures use controlled simulation ticks. Frame samples below use the browser clock.

## Validation and limits

- Client and Worker type checks, 193 Vitest cases across 27 files and the production build passed. The existing Three.js chunk triggers Vite's advisory at 508.49 kB. No lint command is defined.
- Input-driven simulation tests complete all seven routes. The 41 checkpoint fixtures verify respawns. The route suites also exercise failed jumps, stalled beams, interrupted root activation, timed recall, wrong-way traversal and death recovery.
- Playwright checked a fresh start, three-gate legacy import, seven selections, ending and skip, subsequent reload, local save conflict handling, flower banking, deliberate replay and repeat scene disposal. Full end-to-end human runs on a phone remain unverified. The dedicated saves tests and disposable local Worker used synthetic player data. The owner's own save was never accessed.
- The first lifecycle test showed that the headless CDP freeze command alone need not dispatch DOM events. The regression harness now sends them explicitly. A separate Chromium check opened a second tab in the same window while D was down. The first tab reported hidden then visible and its x position stayed at 5.0 without a key release.
- The browser rendered the root and bloom effects through Web Audio offline with nonzero peaks below 1. SFX at zero produced silence. Autoplay, mute, settings reload and pause/resume were tested. Check perceived balance on phone speakers.
- The local Worker matched all nine built files, 744,177 bytes, and rejected unauthenticated access. The local API suite passed authentication, validation, concurrency, recovery, mixed-client and rate-limit cases. There were no remote database, configuration or deployment operations.

## Performance

[First baseline](before.md) · [Baseline repeated on the current host](before-repeat.md) · [Updated diagnostics](after.md)

The original and updated revisions ran separately on Chromium 156 with **SwiftShader software rendering**, 360 × 640 CSS pixels at DPR 2. The table compares the repeat and updated samples on the same host. The earlier baseline had a 128.5 ms median and 226.2 ms p95. Timing varies enough to make a phone performance claim unwarranted.

| Measurement | Repeated baseline | Update |
| --- | ---: | ---: |
| Native intervals sampled | 25 | 24 |
| Median interval | 165.6 ms | 159.8 ms |
| p95 interval | 326.2 ms | 340.9 ms |
| Mean submission rate | 5.86 FPS | 5.95 FPS |
| First pixel readback | 2,665 ms | 2,251 ms |
| High-detail awakened home | 44 calls, 118,162 triangles | 45 calls, 102,156 triangles |
| Tree, third checkpoint view | 25 calls, 49,847 triangles | 25 calls, 42,800 triangles |
| JS heap after two tours | 8.55 → 8.80 MiB | 8.93 → 9.22 MiB |

The update reduces visible triangles across all seven sampled views. The slowest frame intervals and the second heap sample increased. Some transitions also took longer, notably the first submission in Crystal Cave and Frozen Forest. Live geometry and texture counts were stable between tours. The blink adds one Three.js morph texture per displayed actor. It adds no draw call. There are no new downloaded art or audio assets. Flat batches now write directly into final arrays. The noise buffer is shared, the 96-slot trace pool and three ripple meshes remain bounded, and autumn leaves replace one in five existing pollen points. Only one nine-light greeting can be active.

Next checks should measure sustained Android and iOS GPU frame time, thermal throttling, WebGL memory, and transition stalls on real hardware. Verify safe areas and browser chrome on notched phones, then tune automatic detail using those results. The software runs do not establish the 30/60 FPS targets.

## Review history

The starting branch was reused for [the eyes, roots and save checks](https://github.com/Arasherr1/Elowisp/pull/8). After it was merged, [the environment, reactions and landscape changes](https://github.com/Arasherr1/Elowisp/pull/10) followed on the next main revision. The final garden and sound changes are based on the merge at `ac9edb3`. The separate repository policy update in PR #9 is outside this game's change set.

| Area | Commits |
| --- | --- |
| Baseline and save fixtures, eyes, living roots | `6f9c265`, `d7904e9`, `ebc9a4f` |
| Environment, puzzle feedback, acting | `6f88df1`, `822a5a2`, `61f3d21` |
| Mobile input, framing and tests | `339b761`, `6ebda50` |
| Sound layers, returning garden, measurements | `23e0da8`, `ab20fe0`, `6cb1fc4` |

<details>
<summary>Modified files across the update, grouped by directory</summary>

- `.` · `DESIGN.md`, `PROGRESS.md`, `README.md`, `index.html`
- `docs/living-forest` · `README.md`, `after.md`, `before-repeat.md`, `before.md`
- `docs/living-forest/after` · `activation.png`, `closed.png`, `closing.png`, `friends.png`, `low-dark.png`, `low-roots.png`, `open.png`, `opening.png`, `phone-320.png`, `return.png`, `route-1.png`, `route-2.png`, `route-3.png`, `route-4.png`, `route-5.png`, `route-6.png`, `route-7.png`, `warning.png`, `welcome.png`, `wide-7.png`, `wide-controls.png`, `wide-map.png`, `wide-touch.png`
- `docs/living-forest/before` · `activation.png`, `closed.png`, `closing.png`, `friends.png`, `open.png`, `opening.png`, `route-1.png`, `route-2.png`, `route-3.png`, `route-4.png`, `route-5.png`, `route-6.png`, `route-7.png`, `warning.png`
- `public` · `manifest.webmanifest`
- `scripts` · `gates-test.mjs`, `landscape-test.mjs`, `living-forest.mjs`, `menu-test.mjs`, `performance.mjs`, `settings-test.mjs`, `verify-release.mjs`
- `src` · `main.ts`
- `src/game` · `audio.ts`, `camera.ts`, `guide.ts`, `home.ts`, `input.ts`, `loop.ts`, `puzzle.ts`, `run.ts`, `settings.ts`
- `src/levels` · `meadow-7.ts`, `types.ts`
- `src/render` · `actor.ts`, `art.ts`, `garden.ts`, `home.ts`, `magic.ts`, `meadow.ts`, `pixel.ts`, `puzzles.ts`, `sight.ts`, `understory.ts`, `woods.ts`, `world.ts`
- `src/render/biomes` · `landscape.ts`, `mesh.ts`, `motion.ts`, `shore.ts`, `trees.ts`
- `src/render/models` · `roots.ts`, `stone.ts`, `wisp.ts`
- `src/ui` · `base.css`, `controls.css`, `guide.css`, `guide.ts`, `map.css`, `menu.css`, `menu.ts`, `settings.css`
- `tests` · `companion.test.ts`, `expressions.test.ts`, `framing.test.ts`, `hints.test.ts`, `home.test.ts`, `living-save.test.ts`, `models.test.ts`, `pixel.test.ts`, `puzzle-visuals.test.ts`, `roots-route.test.ts`, `settings.test.ts`

</details>
