# Validation record

The [reproduction page](reproduction.md) lists commands and isolation boundaries. The [gallery](gallery.md) identifies debug views separately from actual input runs.

| Area | Evidence |
| --- | --- |
| Build | Clean npm installation, both strict TypeScript projects, 499 tests across 49 suites and the production build passed with Node 24.24.0. A test-only export initially omitted the Markdown inventory. Adding the required fixture restored the full suite. |
| Worker | An isolated Miniflare instance passed authentication, request validation, racing updates, stale revisions, recovery, legacy projection and rate-limit assertions. The API request ceiling remains 8192 bytes. |
| Existing routes | The catalog, home walkability and gameplay suites ran. The browser chapter tests passed at gates 8 through 15. Menu, play, touch, settings, atlas, physical gates, landscape, living forest and gallery scripts passed during development. The full classic journey test passed in [PR 27 CI](https://github.com/Arasherr1/Elowisp/actions/runs/52205517889). |
| The Depths | All four paths were played in Chromium using a synthetic rank-12 save and a real classic checkpoint. The test selected the map path, walked and used the touch controls, exercised fall and restart, changed detail while tethered, collected four blooms, crossed all sixteen gaps, saved before Skip, walked through each home arch, returned to the forest and read the original checkpoint after reload. |
| Graphics | [280 scene/profile/orientation visits](matrix.md) passed and a WebGL interruption restored the same player, light and stone. The [native diagnostics](after.md) covered two complete scene tours. [Typed storage](buffers.md) also counts offscreen geometry. |
| Art | Reviewed 49 matched before/after poses and the four sets of realm views. Adjusted the whale's density and flukes, bank ornaments, portal crowns, lifting wings and landscape headroom after inspecting shots. |
| Distribution | The [download probe](../../scripts/hd-download.mjs) sampled both local production builds with a cold title. Documentation, the owner video and debug hooks are excluded from the player bundle. |

## Failures observed during development

A full local unit run timed out in the portal disposal test under concurrent software browsers. An unchanged rerun and a clean installation with all fixtures passed. No timeout or assertion was removed. The classic browser harness also observed a 409 while dispatching long manual-clock bursts under software rendering. The harness now yields on each queued write and checks the acknowledgement before continuing. The actual Worker revision logic, browser fetch timeout and error assertions stay in force. One concurrent rerun still hit a conflict after this wait was added. Another instrumented run recorded final PUT response times of 3775, 7808, 5622 and 3399 ms at gates 12–15 with a local fixture. These intervals include the frame submitting the first finale draw. The trace approached the 8000 ms deadline. It did not prove the cause of every earlier conflict.

The new client writes the local queue and serializes its payload in the same stack as the checkpoint. It starts the network deadline in the next microtask, after the render stack releases control. A new regression test exercises two same-stack updates, the exact revision order, immediate disk state and both 8000 ms deadlines. Lost replies and real 409 responses are still exercised independently.

A concurrent landscape run sampled a partially filled charge ring after sending touchCancel. The manual clock now waits for pointercancel delivery and the held state to clear before sampling. Movement, aim, ring, pause and rotation assertions remain intact. The landscape script now runs in CI too.

[PR 28 checks](https://github.com/Arasherr1/Elowisp/actions/runs/52261926889) passed all four jobs on 0d05077, including the classic and new playthroughs. These results predate the extra timing test and landscape CI step.

The separate browser and API fixtures exercise different boundaries. The former uses a fake revisioned HTTP endpoint with real input and the real cache. The latter tests actual Worker request handling against memory. Neither establishes a production deployment or physical-device performance. See [known limitations](known-limitations.md).
