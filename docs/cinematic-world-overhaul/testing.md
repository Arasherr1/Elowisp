# Local verification

Node 24.22.3, Chromium 156.0.8078.79, Linux x86-64, software WebGL. Vite listened on loopback. The browser fixtures intercept or block API traffic. The Worker tests create disposable Miniflare data. No production credentials, save requests, schema operations or deployments were used.

## Required and integration checks

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed both TypeScript projects |
| `npm test` | 572 tests in 58 files passed |
| `npm run build` | Passed with the existing Vite size advisory |
| `node scripts/local-api.mjs` | Passed authentication, validation, quota, mixed client, recovery and competing revisions |
| `node studio/compliance/benchmark.mjs` and `node studio/compliance/check.mjs` | Local checks passed, 9 static files and 35,243 Worker bytes. The checker takes a fresh absolute directory. |
| Node tests in studio/qa, studio/graphics and studio/compliance/tests.mjs | 25 passed |
| Python studio/tests and studio/service/test_preflight.py | 20 and 4 passed |
| Lint | No package lint script |

[Route fixtures](../../tests/destinations.test.ts) cover old IDs and checkpoints, independent completion, both pickup orders, replay and idempotency, projected classic flower inventories, offline queue and recovery. [Worker exercises](../../scripts/api-test.mjs) validate older catalog writes, concurrent 409s and preservation of hidden evidence when an old client switches checkpoints or collects a second variant. The existing simulation tests cover original and expansion routes, companion, light, fall, safe reset and secrets. The scripts below add actual browser input and WebGL.

## Browser passes

Each row passed locally. Run with `node scripts/NAME.mjs` against local Vite unless otherwise noted. Set CHROMIUM_PATH to a compatible Chromium. The test host used an EGL/llvmpipe launcher for the interaction suite and SwiftShader for matched captures.

| Script | What was exercised |
| --- | --- |
| play, menu-test, settings-test | Start, drag, jump, pause, restart, recovery, mirrored controls, persistence and offline audio |
| touch-test, landscape-test | Simultaneous actions, pointer cancellation, held aim through resize, narrow layouts, orientation and lifecycle |
| atlas-test, chapter-test 11 | Projected saves, locked routes, re-entry, Dawn Summit, all 19 focus targets, Home/End and compact scroll |
| gates-test | Walk through the arch, pause on fade, walk out with a flower once, ram knockback, replay |
| portal-smoke against local dist | All 19 map selections and touch returns, direct walking entries and unchanged simulated inventory |
| beyond-test, depths-test | All eight expansion routes, optional flowers, checkpoint and crossing checks, completion and reload |
| ember-lifecycle | Live quality changes on the same run, pause, rotate, natural 34-second ending, quiet six-second variants and Skip |
| ocean-lifecycle | Bell contact, gate fixture, 4.8-second departure, quiet 2.6-second return, Skip, rotation, input, paused replay, quality deferral and return resources |
| hd-matrix | [280 views](measurements/matrix.json) across seven presentations, two orientations and 20 scenes. WebGL context loss and restoration exercised |
| performance | [Input, recovery, nine layouts, repeated tours and native samples](measurements/browser.md) |
| cinematic-views, forest-views | [Paired scenes and eight physical entrances](gallery.md) |

## Findings during iteration

Initial checks caught a duplicate Sea shader variable, a packed stone/bark ID change, discovery inference outside an unlocked rank and a landscape assertion still expecting 15 map entries. The fixes restored the shader and the original byte encoding, restricted inference and checked all 19 targets. The portal test also caught inventory reordering while hydrating a classic projection. Same-revision hydration now respects server order. The final bundled rerun kept the exact array. Studio's disk-limit probe initially hit its three-second wall timeout under CPU contention. The unchanged full suite passed at normal scheduling priority.

## Acceptance boundary

Review the [remaining hardware checks](known-limitations.md). Program linkage, resource counters, local sound scheduling and deterministic poses cannot establish visual comfort or speaker balance. Directly staged captures supplement route tests. They do not establish that a player solved the photographed puzzle.
