# Reproducing the review

Use the same working tree scripts for both revisions. The paired images use the obstacle merge at `086b3a4`. The earlier profiling run in this folder used `602f999` before the obstacle branch landed. Use the earlier base only to investigate those historical reports. Capture only local development builds and disposable saves. The fixtures intercept save traffic. Leave other browser jobs idle while measuring time.

## Set up

Use the repository's Node and npm requirements, Chromium and the locked dependencies. Supply `CHROMIUM_PATH` if the local executable is elsewhere. The comparison uses the game's own Three.js camera and quality settings. In separate shells from the updated repository root, start both development servers.

```sh
git worktree add --detach ../art-base 086b3a4
npm ci
(cd ../art-base && npm ci)
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
# In the other shell
cd ../art-base
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

## Matched images

```sh
set -e
mkdir -p ../art
old=http://127.0.0.1:5174/
new=http://127.0.0.1:5173/
node scripts/horizons.mjs "$old" ../art/before > ../art/base.log
node scripts/nature.mjs "$old" ../art/before moon amber cypress gust home > ../art/base-extra.log
node scripts/horizons.mjs "$new" ../art/after > ../art/after.log
node scripts/nature.mjs "$new" ../art/after moon amber cypress gust home > ../art/after-extra.log
node scripts/art-compare.mjs ../art > ../art/coverage.md
node scripts/silhouettes.mjs "$new" ../art/shapes.png
node scripts/living-forest.mjs ../art/roots
PORT=5174 BASELINE=1 node scripts/living-forest.mjs ../art/roots-before
for tier in low medium; do
  WIDTH=360 MID=1 DETAIL=$tier node scripts/horizons.mjs "$new" ../art/tiers
done
MATRIX=1 node scripts/horizons.mjs "$new" ../art/matrix
```

`horizons.mjs` selects three real stones per gate, uses a fixed 100 ms simulation clock and captures after three ticks. It checks stage, tier, render dimensions, WebGL errors and the draw and triangle ceilings. The two main viewports are 360 × 640 and 844 × 390 CSS pixels at DPR 2. Additional sizes cover three tall phones, a tablet and desktop. `nature.mjs` uses 390 × 705 at DPR 2. It drives keyboard and touch input after loading a starting stone. It asserts the flower height, first socket, light handoff and gust. These are reconstructions of the supplied phone views. The reference photographs themselves have different browser chrome and timing.

`art-compare.mjs` checks both full sets, parses their state and counters and reads the PNG dimensions. An image comparison still requires looking at the frames. Inspect the actual screenshot at 100%, then compare a phone-sized view and a grayscale sheet. On the left of the upper moonlit view check the elbow and the companion. On the right check the moon, rear bank, mushroom, jump control and lower socket. Look for floating joints, bright tangencies at the spawn, deceptive ledges and repeating crowns across neighboring views. Check the all-black trees for separate layers of branches. The silhouette script preserves material cutouts and removes lighting. WebP files here are compressed copies of the browser output for review. They are absent from the game bundle.

## Regression and performance

```sh
npm run typecheck
npm test
npm run build
node scripts/art-buffers.mjs ../art-base .
node scripts/horizon-build.mjs "$old" "$new"
node scripts/art-motion.mjs "$old" "$new"
node scripts/performance.mjs "$new" ../art/after.md
node scripts/performance.mjs "$old" ../art/paired-base.md
for suite in touch-test settings-test landscape-test play gates-test menu-test atlas-test; do
  node "scripts/$suite.mjs" "$new"
done
for gate in 8 9 10 11; do
  CAPTURES=../art/chapters node scripts/chapter-test.mjs "$gate" "$new"
done
node scripts/nature-layout.mjs "$new" ../art/layout
# With Playwright WebKit and its Linux runtime libraries installed
WEBKIT=1 node scripts/nature-layout.mjs "$new" ../art/webkit
```

For the production comparison, build the base too. Serve the two dist directories on loopback ports 5201 and 5202, with identical compression policy. Run `node scripts/nature-release.mjs http://127.0.0.1:5201/ http://127.0.0.1:5202/`. That script alternates six fresh contexts with an intercepted completed-game fixture. The API suite uses a separate disposable local Worker emulator. Never aim it at a real player's database.

### Local save and release checks

The review used a temporary loopback instance of the Miniflare version in the locked dependency tree. It served the local build with the Worker handling `/api/*`. A fresh, nonpersistent database contained the existing initial schema. Discard the instance after the API test as it consumes its own local recovery limit. Run the following only against that prepared local instance.

```sh
node scripts/verify-release.mjs http://127.0.0.1:8795/
ELOWISP_TEST_PORT=8795 npm run test:api
```

## Short manual pass

1. Load `/?level=4&stone=2`, move diagonally toward the spring, activate it and go up to the flower. Return and try the timed crossing. Watch the side markers drain.
2. Load `/?level=7&stone=2`, approach the socket, set down the light, then recall it. Test walking early, waiting for the deck, turning back and falling. Compare the floor with `/?level=6&stone=3`.
3. Try `/?level=8&stone=1`, station the companion and take back the star. In `/?level=9&stone=1` check the thief lane, wind cue and gold stripe in both orientations.
4. Open `/?forest&wing=11.26` for the restored garden. Visit a planted location, open the map and verify the two wings. Check Low and High, mirrored controls, audio, reduced motion, pause and tab recovery. Use a fresh browser profile for these local fixtures. No save reset is required.
