# Luminous Caverns review

The CPU checks and the Playwright comparison use separate entry points. Run both from the repository root on trusted local revisions. Neither reads Cloudflare credentials or connects to an account.

## CPU checks

```sh
node --test studio/qa/*.spec-node.mjs
```

These use Node's built-in test runner. Node 22.24 or the repository's Node 24 line supports the module hooks, TypeScript transform and mock timers used here. Some versions emit experimental API warnings. No npm installation is required for these checks.

- `checks.spec-node.mjs` exercises the asset allowlist, isolated network fixture, frame statistics and HUD checks.
- `stones.spec-node.mjs` loads the shipped TypeScript modules directly from `src/game`, `src/levels` and `src/net`. It checks all twelve Depths spawns and their accessible switches, unpowered gaps, jump, companion and restart. It walks the last two Caverns crossings after letting a reservoir drain, then reaches the exit. A mock HTTP 429 exercises a local pending flower and checkpoint, followed by a reload and a 409 conflict preserving the classic route. There is no live account or external fetch.

Keep the full Vitest, typecheck, isolated API and browser suites as independent checks. The CPU tests do not compile shaders, run a browser or establish that a scene looks good.

## Compare two builds

Use separate checked out revisions with the same tool versions and the same host. Both checkouts need a completed `npm run build`. Install the lockfile's Playwright Chromium on the development host or provide `CHROMIUM_PATH`. The current checkout runs the comparison. For example, with the approved baseline built in a sibling directory named `Elowisp-before`, run the following.

```sh
export WRANGLER_SEND_METRICS=false
review="$(mktemp -d)"
baseline="$(cd ../Elowisp-before && pwd)"
node studio/qa/compare.mjs "$baseline/dist" "$PWD/dist" "$review/views"
node scripts/hd-download.mjs "$baseline" "$PWD"
node scripts/art-buffers.mjs "$baseline" "$PWD" > "$review/buffers.md"
```

Use a new private review directory outside either build. The last two commands reuse the existing transfer probe and scene storage audit. The storage script needs installed dependencies in both trees and reports Depths storage for the second tree only. To record the first tree's Depths storage separately, repeat the storage command with the checkout arguments exchanged. The download probe binds loopback port 4173 during its run.

The comparison itself takes three **absolute** directories. It serves an in-memory copy of each build with Playwright interception. No port opens. An allowlist accepts only the game's HTML, JavaScript, CSS, PNG, SVG and manifest file extensions. It rejects symlinks, unknown files, builds of 5 MB or more and unexpected requests. Service workers are blocked. Only a negotiated synthetic GET of the save is permitted. Browser isolation is a test control, so continue to use an isolated worker with no production credentials.

Each view starts with a fresh context and a synthetic rank-12 cache. The test enters via Start and the gate map using the saved Depths selection, then checks the live Spring indicator against the supplied stone. Both builds use the game's own follow camera, the same saved position, seed 120017, viewport, DPR and three 100 ms updates after gate selection. Settings stay local. The High portrait and landscape pair at stone 2 is the primary comparison. Additional captures cover the first two stones, Low, Medium, Ultra, Auto and reduced motion plus effects. Ultra uses DPR 3, other poses use DPR 2. Device caps can still reduce internal resolution.

## Read the evidence

- `report.json` includes the SHA-256 digest and byte size for each snapshot, exact pose definitions, actual WebGL renderer string, dimensions, controls, draw calls, triangle counts, brightness, pixel changes, clock samples and failure status. `report.md` is the summary. Missing browser dependencies or a failed assertion stop the command with a nonzero exit.
- `before/`, `after/` and `change/` hold full-resolution PNGs. The change map warms pixels where any RGB channel changed by at least 8 of 255. Mean absolute error covers all RGB channels. Bright pixels have approximate luma of at least 216. A large change or substantial loss of highlights calls for manual inspection. Equality can indicate a missing effect. Scores alone cannot decide artistic quality.
- `comparison.png` groups the two primary poses with change maps. `preview.jpg` is a compact side-by-side preview for review. Keep all outputs out of the game tree.
- The script fails for browser errors, WebGL faults, unreadable or overlapping controls, a mismatched scene, flat captures or more than 100 draws or 150,000 triangles. Compare the original PNGs at full size for floating or intersecting rocks, edge clipping, streaks, repeated silhouettes, sparkle noise and consistency of the palette. Check the two spirits, star, companion wing, path edges and ordered valve marks in both orientations.

Construction time includes synchronous map selection. First submission measures elapsed time from gate selection through one forced frame. Readback includes a synchronous one-pixel WebGL read. The separate native window records 31 idle submission intervals at High portrait stone 2 after discarding three warm-up submissions. After all poses, a second pair uses fresh contexts and reverses the order. The repeat checks renderer, buffer, controls and draw counts. Both samples are retained. A P95 increase over 10% in either sample prompts a warning. Median and P95 use nearest ranks. Heap is Chromium's JS heap after explicit collection. Static body counts come from the request fixture and omit transport compression. Use the existing download probe for transfer measurements.

These are local browser observations under requested SwiftShader. They do not predict phone GPU frame rate, battery use or thermal behavior. Repeat on physical flagship phones with a local synthetic profile. Exercise both orientations and rotate with Stay active, confirm the return path after expiry, test low and high detail, and check sustained frame pacing at 60 and high refresh rates. Follow the [existing reproduction guide](../../docs/hd-world-expansion/reproduction.md) for all 280 quality and orientation visits, repeated scene disposal, actual touch inputs and complete route tests.

## Stage authoring

```sh
drafts="$(mktemp -d)"
node studio/qa/route.mjs "$drafts/caverns"
cp "$drafts/caverns/route.json" "$drafts/study.json"
node studio/qa/route.mjs "$drafts/check" "$drafts/study.json"
```

The first command after directory creation samples the existing Luminous Caverns level, collision paths, wing positions, valves and floor elevations from the game modules. It adds the seed and conservative geode footprints from the graphics recipe. It writes an editable version 1 `route.json`. Edit the copy, then use a new empty directory for each validation. A valid run writes `plan.svg` and `validation.json`. The top-down SVG is an authoring diagram. Open it locally. An invalid draft returns a nonzero exit and a diagnostic in `validation.json`. Only regular JSON input files up to 512 KiB are accepted. Use non-sensitive, locally authored input.

The format is deliberately limited to flat rectangular banks, walks, ballistic jumps and spring-like powered crossings.

| Field | Editing rule |
| --- | --- |
| `name`, `seed` | English title using letters, numbers, spaces and hyphens. Seed records the source of the landmark arrangement. Change positions or regenerate the graphics recipe to alter the arrangement. |
| `banks` | Up to 16. Give each a unique lowercase `id`, center `x,y,z`, width `w` along X and depth `d` along Z. All positions use game units. Heights are Y. |
| `checkpoints` | Stable consecutive `stone` starting at 0, containing bank ID, position `at` and `restored` list of solved link IDs. Leave at least 0.25 units to every edge. Stone 0 starts with no solved links. |
| `links` | Up to 10 directed transitions, each with `id`, `from`, `to`, `requires`, `reversible`, `kind`, `launch`, a sampled `path`, horizontal half-width `width`, `valves` and `windowSeconds`. Require an earlier link by ID. Set `reversible` for a return following successful traversal. |
| `stream` | Supply the companion `wing` and ordered valve positions `{at,stand}`. Extend the path onto each bank. Set the power window in seconds or use null for continuous availability. |
| `walk`, `jump` | Omit the wing. Use an empty valve list and a null power window. A jump has exactly two path positions. The [small two-bank test](route.spec-node.mjs) provides a second example. |
| `finish`, `discoveries` | Specify `bank` and `at` for each, plus `requires` on the finish and `id` on each discovery. |
| `landmarks` | Each has an `id`, `x,z` center and positive horizontal `radius`. Keep footprints clear of all banks and traversal corridors. |

The checker tests continuous walk support at 0.05-unit intervals, jump range from player tuning, powered path sampling and slope, the reach of wings and ordered valves, and timer headroom at walking speed. Its state graph tracks bank and solved link mask. A reverse pass from completion states detects reachable dead ends, including irreversible secret paths. Every restored checkpoint must occur in that graph. A valid plan gives an author a starting point for a playable implementation. Exact controls, temporary interactions, collision with complex geometry, visual occlusion and real play timing require separate testing. The tool does not overwrite game levels, publish a draft or allocate new save IDs.
