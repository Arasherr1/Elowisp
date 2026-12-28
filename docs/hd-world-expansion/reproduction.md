# Reproduce the checks

Use the pinned lockfile with Node 24. A clean checkout must include docs/art because the obstacle coverage test imports the authored inventory. Choose Playwright's Chromium or set CHROMIUM_PATH to a compatible executable. These instructions have no production step. Do not point the tests at a deployed game.

## Build and isolated API

```sh
export WRANGLER_SEND_METRICS=false
npm ci
npm run typecheck
npm test
npm run build
node scripts/local-api.mjs
node scripts/hd-download.mjs
```

The API harness bundles the Worker with esbuild, starts the lockfile's Miniflare on loopback with an ephemeral D1 fixture, applies the schema text to that fixture, passes its port to the API test and tears it down. It does not use a remote binding or migration command. The build probe starts a local preview on port 4173. Supply two checkout directories with existing dist folders to compare their cold responses.

## Browser

Run `npm run dev -- --host 127.0.0.1 --strictPort` in one terminal. In another, from the same repository, run the following in order. Keep the native timing run separate from parallel builds and captures. The browser scripts use local development fixtures or intercept the API with synthetic accounts.

```sh
export OUT="$(mktemp -d)"
node scripts/performance.mjs http://127.0.0.1:5173/ "$OUT/after.md"
CAPTURES="$OUT/played" QUALITY=low node scripts/depths-test.mjs
CAPTURES="$OUT/classic" QUALITY=low node scripts/beyond-test.mjs
for n in 8 9 10 11 12 13 14 15; do node scripts/chapter-test.mjs "$n" || exit 1; done
for t in menu-test play touch-test settings-test atlas-test gates-test landscape-test; do node "scripts/$t.mjs" || exit 1; done
node scripts/living-forest.mjs "$OUT/forest"
node scripts/gallery.mjs "$OUT/gallery"
node scripts/hd-matrix.mjs "$OUT/matrix.json"
node scripts/hd-frames.mjs "$OUT/current"
node scripts/hd-frames.mjs "$OUT/intro" --intro
node scripts/hd-frames.mjs "$OUT/realms" --depths
```

The core gallery contains five opening, home and ending poses, eleven triplets at matching stones and eleven landscape views. The intro option also takes each outer arch in the second path. The realms option includes entry, dry stones, two later motion frames, wide views and skippable endings. The input test contributes the actual switches, side chambers, return and replay. Inspect the original PNGs at native size before making review sheets.

## Baseline

Use a separate worktree at `ae7bdddef31e55e26753ae023b9a570c75acc93a` with its own dependencies. Run the same local Vite address from that checkout after stopping the current server. Point the current hd-frames script at a different output directory without any flags. Use the original performance script inside the older worktree. With both checkouts installed run `node scripts/art-buffers.mjs ../baseline .` from the current tree. Do not overwrite either set of captures while comparing.

For manual review, local Vite accepts `?level=12&depths&stone=0` through `?level=15&depths&stone=2`. The normal path uses the map at rank 12. Complete it with Stay, hand, directional walking, jump and Come. The browser play test does not use debug entrances, teleporting or completion writes.

## Device review

Use the built browser client on representative phones with synthetic test progress in an isolated environment. Verify the same four plays in portrait and landscape, at 60 and high refresh rates. Change orientation while the companion is away. Try large mirrored controls, a cancelled pointer and a reduced-effects completion. Record sustained GPU timing, memory pressure and thermal behaviour separately from software results.
