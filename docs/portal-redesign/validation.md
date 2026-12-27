# Portal verification

Reference commit [90eb3ee](https://github.com/Arasherr1/Elowisp/tree/90eb3ee328d9713c725432f192fead6c3255c92c) and the [redesign](README.md) use the same camera, stage data, controls, world scale and pixel pipeline. The browser captures use isolated profiles. All save requests are intercepted. No cloud database is needed.

## Size and alignment

The original is a procedural Three.js mesh shaded in WebGL2. It has no native sprite rectangle. The ground draw and the forest status marks are separate. The mesh origin is the opening on the ground, with a 0.102 horizontal shear per unit of height and a +0.022 vertical offset. The three families preserve those transforms and the roof, foundation, back plane and outer moss extrema. Yaw is −0.48 radians except the side arches in the forest, which retain +0.27 or −0.33.

| Local measurement in game units | Before | After |
| --- | --- | --- |
| Width | 2.4969510 | 2.4969510 |
| Height | 3.4232863 | 3.4232863 |
| Depth | 0.7121216 | 0.7121216 |
| Minimum vertex | −1.0383493, −0.0945331, −0.3141216 | −1.0383493, −0.0945331, −0.3141216 |
| Maximum vertex | 1.4586017, 3.3287532, 0.3980000 | 1.4586017, 3.3287532, 0.3980000 |
| Spill plane | 2.48 × 1.85 at y=0.061 | 2.48 × 1.85 at y=0.061 |

At each pose the capture script renders the real scene, then renders just the selected arch and any status marks with that camera over black. It omits the illuminated ground from the mask. Inclusive pixel extremes, group position and yaw match across **104 pairs** in [comparisons.csv](comparisons.csv). The 41 principal views include all 31 structures, six orbit positions, the trio, a locked arch, an approach and the fresh game. The other seven sizes each repeat nine poses. The two additional nine-pose passes at Low and Medium also match the High reference.

The fresh gate at 4.2 seconds in a 360 × 640 viewport covers x = 200…291 and y = 290…418 in both renders. These values change with perspective. The table compares internal pixels. The existing renderer rounds the shorter device dimension divided by 360 to an integer scale of at least one. Antialiasing remains off.

| CSS viewport | DPR | Original | Redesigned |
| --- | --- | --- | --- |
| 320 × 480 | 2 | 82 × 114 | 82 × 114 |
| 360 × 640 | 2 | 92 × 129 | 92 × 129 |
| 390 × 844 | 3 | 100 × 141 | 100 × 141 |
| 412 × 915 | 3 | 105 × 147 | 105 × 147 |
| 430 × 932 | 3 | 82 × 117 | 82 × 117 |
| 768 × 1024 | 2 | 98 × 138 | 98 × 138 |
| 844 × 390 | 2 | 100 × 141 | 100 × 141 |
| 1920 × 1080 | 1 | 92 × 129 | 92 × 129 |

The home trigger still requires leaving the 0.78-unit zone before a grounded crossing. The return center is (−1, 0, −1) with radius 0.8. The arrival point remains 1.16 units in front of the destination. Ordinary exit models sit 0.28 units behind the run target on Z. Their existing completion conditions, including the 0.9-unit proximity check where applicable, still belong to the simulation. Moth, Tree of Life and Dawn Summit retain their scripted conclusions.

## Rendering cost

The high-detail frame fell from 2,291 triangles to 2,221 for Verdant, 2,253 for Solar and 2,261 for Bloom. Every matched pose had the same number of draws and fewer rendered triangles. A separate moving landscape run reached 73 draws and 129,733 triangles. Project limits are 100 and 150,000.

| Matched pose | Draws before / after | Triangles before / after |
| --- | --- | --- |
| Fresh game | 11 / 11 | 65,470 / 65,400 |
| Three central portals | 57 / 57 | 98,717 / 98,579 |
| Locked Moth | 36 / 36 | 87,866 / 87,658 |
| River return | 35 / 35 | 37,081 / 37,011 |
| River exit | 31 / 31 | 39,965 / 39,895 |
| Peak in 104 pairs, wide Moth view | 72 / 72 | 128,561 / 128,245 |

[Buffer accounting](buffers.md) measures unique CPU-side typed arrays. Packing surface identifiers in one byte saves 22,059–23,979 bytes per level. In the fully unlocked forest, keeping three family meshes raises total scene geometry by 192,693 bytes. The forest holds three frame buffers and one threshold pool regardless of gate count. A disposal test observes each freed exactly once. Texture bytes and point counts are unchanged throughout. The shader adds no particle emitter, texture sampler, render target or global pass.

The production directory grew from 873,360 to 886,914 bytes. The main JS chunk grew from 131.11 to 136.35 kB gzip as reported by Vite. The existing 508.65 kB Three.js chunk produces the same size advisory on both builds. Documentation is outside the production bundle.

## Browser timing

The comparison ran on the same cloud machine in Chromium 156 with ANGLE SwiftShader, a 360 × 640 touch viewport and DPR 2. These rates measure browser submissions on a software renderer. Physical phone GPU speed, sustained temperature and battery use remain unmeasured. Timing varies with host load and shader warm-up. Budgets for draw calls, triangles and payload were met. This does not establish 60 FPS on hardware.

### Production bundle

Three fresh browser contexts per build ran in alternating order. Each measured 31 intervals in the restored forest after warm-up. Both sides use High detail. The summary gives the median of the three per-context results. Browser resource bytes depend on local Vite preview transfer settings.

| Metric | Original | Redesigned |
| --- | ---: | ---: |
| First pixel readback | 2,396 ms | 3,265 ms |
| Mean interval | 321.5 ms | 299.9 ms |
| Observed submission rate | 3.11 FPS | 3.33 FPS |
| Initial transfer | 267,882 bytes | 273,119 bytes |

| Run | Build | First pixel ms | Mean ms | FPS | Bytes | Last sample |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 1 | before | 3982 | 321.5 | 3.11 | 267882 | 54 calls / 98408 triangles |
| 2 | after | 3265 | 299.9 | 3.33 | 273119 | 54 calls / 98270 triangles |
| 3 | after | 2565 | 289.4 | 3.46 | 273119 | 55 calls / 99566 triangles |
| 4 | before | 2396 | 239.4 | 4.18 | 267882 | 54 calls / 98408 triangles |
| 5 | before | 1976 | 437.6 | 2.29 | 267882 | 54 calls / 98408 triangles |
| 6 | after | 5657 | 400.3 | 2.5 | 273119 | 54 calls / 98270 triangles |

The median first pixel took 869 ms longer in the redesigned preview. First readback ranged from 1.98 to 3.98 seconds before and 2.57 to 5.66 seconds after. The observed median frame interval decreased by 21.6 ms, but the ranges overlap. Three runs per version cannot separate shader compilation from browser startup or host contention.

### Development server

[Original diagnostics](before.md) and [redesigned diagnostics](after.md) include per-stage results for all 11 levels and two complete scene tours. Live geometry and texture counts matched between passes at the same camera in both builds. Heap values are two snapshots after forced collection. Long-session memory stability and driver allocations cannot be inferred from them.

| Metric | Original | Redesigned |
| --- | ---: | ---: |
| First pixel | 3051.5 ms | 6811.5 ms |
| Mean interval | 294.4 ms | 298.1 ms |
| Median / p95 | 267.2 / 711.7 ms | 260.3 / 856.5 ms |
| Observed rate | 3.40 FPS | 3.36 FPS |
| Collected JS heap, first and second tour | 10.94 MiB and 11.57 MiB | 11.07 MiB and 11.74 MiB |
| Median world construction | 95.65 ms | 87.80 ms |

The separate construction benchmark alternated five tours per build, discarded the first tour on each side and timed just the synchronous world factory for 44 samples per version. It excluded run creation, scene disposal and the first render. [Raw construction times](construction.txt) list all eleven stages in catalog order on each line.

## Checks

| Scope | Evidence |
| --- | --- |
| Regression suite | Clean install, 341 baseline tests in 37 files, 358 final tests in 38 files, TypeScript and production build passed. There are no standalone format or lint tasks in package.json. |
| Portal invariants | [17 additional Vitest cases](../../tests/portals.test.ts) cover three quality levels, finite geometry, distinct seals, the opening plane, all route placements, the locked state, shared buffer disposal and transition uniforms. |
| Figure and motion | Paired browser captures passed. Both normal and reduced films checked 14 masks each. The isolated frame is byte-identical at zero and six seconds. At three seconds and during arrival, the normal gate changes while the reduced gate stays still. |
| Navigation | The [touch replay](../../scripts/portal-smoke.mjs) selects all 11 stages on the map, walks out, re-enters the matching gate on foot and walks out again. Dev mode checks the route ID on both entries. The compiled game omits that attribute and checks the accessible map label and actual HUD and fade changes. Local save data remained unchanged. |
| Original browser tests | `gates-test`, `atlas-test`, `settings-test`, `touch-test`, `menu-test`, `play`, `landscape-test`, `living-forest`, `gallery` and `chapter-test` for stages 8 through 11 passed against local Vite. The gate test covers a fresh crossing, pause during fade, banking a flower, completing River and deliberate replay. Atlas covers old progress, checkpoints and both endings. |
| Layout | `nature-layout` passed on Chromium 156 at 320×480, 360×640, 390×705, 390×844, 412×915, 430×932, 844×390 and 1366×768. Linux WebKit 27.2 with the iPhone 13 descriptor passed 390×844 and 844×390 at DPR 3. The separate paired captures include a tablet and 1920×1080 desktop. |
| Visual review | Inspected the before and after art, locks, active and completed portals, both orientations, the three crown studies, isolated frame details, still and moving states, chapter return and browser HUD at gameplay scale. The earlier power states and camera are retained. |

The programmable camera views use explicit scene poses to compare all 31 structures. They do not represent 11 complete human playthroughs. The touch runner sends browser input, with a controlled simulation clock, against a synthetic completed profile. Native interval tests instead use the browser clock.

## Reproduction

Run `npm ci` and start two local Vite servers, one at reference commit 90eb3ee and one at the redesign. Use the new scripts against both. The capture script exposes its camera controls inside a local Playwright context only. Example commands use bash, Chromium and your installed Playwright browsers. Set `CHROMIUM_PATH` for a custom executable.

```bash
set -eo pipefail
before=http://127.0.0.1:5487/
after=http://127.0.0.1:5173/
dir=$(mktemp -d)
views() {
  node scripts/portal-views.mjs "$1" "$dir/$2" "${3:-}" | tee "$dir/$2.log"
}
views "$before" original
views "$after" final "$dir/original"
for size in 320x480x2 390x844x3 412x915x3 430x932x3 768x1024x2 844x390x2 1920x1080x1
do
  QUICK=1 SIZE=$size views "$before" "base-$size"
  QUICK=1 SIZE=$size views "$after" "new-$size" "$dir/base-$size"
done
QUICK=1 DETAIL=low views "$after" low "$dir/original"
QUICK=1 DETAIL=medium views "$after" medium "$dir/original"
QUICK=1 STILL=1 views "$after" quiet
FILM=1 views "$after" reel
FILM=1 STILL=1 views "$after" stillreel
node scripts/portal-smoke.mjs "$after" "$dir/smoke"
python3 scripts/portal-sheets.py "$dir" "$dir/proofs"
```

Pillow with WebP support and DejaVu Sans are needed only for the review sheets. The historical studies are optional inputs. The published mobile sheet used the locally served production build at port 5632. The smoke runner also accepts the public game root and blocks non-GET traffic outside its simulated API. It uses a fixed synthetic profile in a disposable browser context.

For timing, run `scripts/performance.mjs` sequentially on each development server with a separate report path. Pass the two development URLs to `scripts/horizon-build.mjs`. Build both trees with `npm run build`, start separate Vite previews, then pass their URLs in the same order to `scripts/nature-release.mjs`. Use `scripts/art-buffers.mjs` with the two checkout paths for the eleven stage rows. To measure the extra forest row, apply the same byte counter to `home({...fresh(), unlockedLevel:12}, 2, true).scene` and dispose it after measurement.
