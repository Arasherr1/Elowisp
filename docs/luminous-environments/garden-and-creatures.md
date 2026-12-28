# Elowisp · Garden rendering and creature silhouettes

Follow-up to the [original inspection](README.md). Compare the merged `9c52a28` on the left with `5ce5871` on the right. The first row crops the portrait so the creature stays at its actual drawing-buffer resolution. The second shows the entire landscape frame at CSS size. The WebP plates are for review only.

[![Astral Ocean at Song 1](silhouettes-14.webp)](silhouettes-14.webp)

The large pink jellies now drift between the whale's resting positions. Their instanced shader shares the whale's aspect ramp. Its horizontal offset is limited to the larger decorative school. The small turquoise animals can still pass behind the whale. The separate ride, signal and landing remain fixed.

[![Ember Depths at Hearth 3](silhouettes-15.webp)](silhouettes-15.webp)

The phoenix turns out of the brightest lava at Hearth 3. Rotation, height and depth vary together over the approach and release. The near end of each tail feather stays fixed to the bird while an updraft moves the tips and embers. An initial version cleared the tail but left a wing merging with the fall on a short screen. A second pass changed the angle of the bank. The molten curtain and crossing coordinates never move.

## Drawing less of the gardens

Rain Gardens now groups the fixed fittings with the nearest terrace at construction. Three.js can drop whole banks from a view without moving the geometry. The six batches share a material. Each indexed rain ribbon uses four positions instead of six, with the same two triangles, bend and phase. At High, position and index storage for 1,700 drops goes from 122,400 to 102,000 bytes. There is still one rain mesh. Reduced motion hides it.

Rain and Amber sort the opaque background triangles by decreasing world Z within each existing spatial batch, once on load. Fixed-depth faces can then reject fragments behind them. The stable sort preserves the order of coplanar inlays. No other landscape adopts this ordering.

### High at checkpoint 1

Playwright Chromium 156.0.8078.79, SwiftShader, local Vite, portrait 360×800 at DPR 2. The write counts are a diagnostic pass with additive counters in place of ordinary output. These measure successful pixel writes, including repeated writes at the same point.

|Scene|Draws|Triangles|Writes per pixel|Blended per pixel|Peak stack|
|---|---:|---:|---:|---:|---:|
|Rain Gardens|35 → 37|61,420 → 51,714|1.9584 → 1.6497|0.1817 → 0.1817|13 → 12|
|Amber Conservatory|39 → 39|48,220 → 48,220|2.0210 → 1.7440|0.2468 → 0.2468|11 → 10|

### Rain timing

The uninstrumented game ran from two separate worktrees in baseline, candidate, candidate, baseline order. Each fresh page passed a one-pixel read, then six warm-up frames. Each mode collected 48 intervals per build. The second mode explicitly waits for a pixel read on each manually advanced frame. It measures submission plus readback overhead. It does not measure a phone GPU or a real-time frame rate.

|Mode|Baseline p50 / p95 ms|Candidate p50 / p95 ms|
|---|---:|---:|
|Native browser intervals|317.7 / 622.9|364.3 / 771.5|
|Per-frame readback|363.4 / 600.8|327.9 / 614.9|

The native sample was slower. The readback median improved while its p95 rose slightly. Live geometries at this camera increased from 35 to 37, textures stayed at five. The measurements support lower pixel writes and fewer submitted triangles. They do not establish a sustained speedup. Physical-device timing, power, dim-screen contrast and all continuously varying poses remain unverified.

## Reproduce

Use two loopback Vite instances on 5184 (baseline) and 5173 (candidate). From this branch, with Playwright Chromium installed or CHROMIUM_PATH pointing to the executable, run the following commands separately. The timing probe and capture script reject non-local origins. The ordinary capture still covers all eight scenes when SCENES is unset.

```sh
export SCENES=depths-14,depths-15,dawn-12
node scripts/luminous.mjs http://127.0.0.1:5184/ ../before 9c52a28
node scripts/luminous.mjs http://127.0.0.1:5173/ ../after 5ce5871
node scripts/luminous-compare.mjs ../before ../after
node scripts/luminous-fill.mjs http://127.0.0.1:5184/ ../fill-before.json
node scripts/luminous-fill.mjs http://127.0.0.1:5173/ ../fill-after.json
node scripts/rain-profile.mjs http://127.0.0.1:5184/ http://127.0.0.1:5173/
READBACK=1 node scripts/rain-profile.mjs http://127.0.0.1:5184/ http://127.0.0.1:5173/
```

## Verification

All 36 High pairs passed the state, camera, clock and drawing-buffer comparison. Each scene includes three stones, an input action, a step and a settled view in both orientations. For Rain, an RGB pixel comparison found 11 of 12 PNG pairs identical. In landscape at stone 1 two pixels differed by at most four channel levels out of 255. Maximum Rain frame counts across this sample went from 47 to 49 submissions and 72,201 to 64,008 triangles. The animal scene maxima were unchanged at 46 submissions and 36,596 triangles for Ocean, 44 and 29,986 for Ember.

WebKit 27.2 with software WebGL 2 rendered the same four affected scenes on Low at 390×844 and 844×390 with touch and DPR 2. Pause and resume worked by tap in each orientation. No page or console errors were reported. In the wide third-hearth view the existing Stay control covers part of the distant landing at the right edge. Its position and the camera remain unchanged.

A separate inspection of the merged version at the cavern entrance found the fluted geodes visible on the shelves around the spring, with the channel and light in front. No changes to cavern assets were needed.

Type checking, 514 tests, the production build and local in-memory Worker checks passed. The new tests cover camera culling, single disposal, coplanar order, density and reduced motion. The main app chunk grew from 516,372 to 517,356 bytes before transfer compression. The existing Vite 500 kB advisory remains. All rendering data is procedural. These measurements and plates are outside the deployed assets.
