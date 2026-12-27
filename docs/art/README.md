# Elowisp · Obstacle art

The light should read first. On a tiny screen the second question is usually where the player can stand. An unbroken upper surface now means usable ground, even when the support below is growing or a warning above is counting down. The silhouette carries the other essential information. Arrows turn, wings invite a companion and a hoof mark takes a charge.

[Five comparisons](highlights.webp) · [Design catalog](obstacle-design-catalog.md) · [Art direction and materials](art-direction.md) · [Verification and performance](verification.md) · [Touch capture](touch.webp) · [Landscape](wide.webp) · [Quality](quality.webp) · [Reduced effects and motion](reduced.webp)

![Normal player input, from the end of a throw through the charge and the broken wall](charge.webp)

This three-second sequence replays the lure in Moth with the regular input and simulation clock. It includes the warning, player knockback and the ram's uninterrupted charge. The filmstrip uses every sixth tick at 10 fps. Playback speed is independent of the browser benchmark.

## Comparison plates

Open a row for the full plate. Left is main at 602f999, centre is this version and right is a second render of the new model at 1.8× camera zoom. The outer environment and occasionally the companion can vary a little between samples. The first two columns use equal crops of the native 360 × 640 frame. The close view is for construction detail.

| Scene | Visual change and interaction to inspect |
| --- | --- |
| [Home](00.webp) | Gate joints, awakened lantern cages, bed markings and the underside of a leaf path |
| [River](01.webp) | Landing seals, closing lily petals, ribbed hull, flower emergence, cloud warning and stunned grubs |
| [Wind](02.webp) | Bare hopping stones, brass dial, scarf and tail of the thief, visible stolen star |
| [Moth](03.webp) | Both fault faces and aim marks, charge strip, rubble, a copper leaf lever and the dive window |
| [Glowing Forest](04.webp) | Gilled spring, bare supporting vines, solid weave, fading pairs and the unfolding guide |
| [Crystal Cave](05.webp) | Pointer, recess, lens, vault ray, receiver and load-bearing crystal facets |
| [Frozen Forest](06.webp) | Frost pockets, partial melt, open passage, returning rim, side falls and slick ground |
| [Tree of Life](07.webp) | Numbered root knots, branch seam, unravelled opening and the gold setting of the heart |
| [Still Marsh](08.webp) | Stump buttresses, feathered perches, reed gap, lily relay and tied leaf craft |
| [Wind Cliffs](09.webp) | Slack ropes, taut decking, striped recall threshold, sheltered rocks and the gust cap |
| [Echo Cavern](10.webp) | Closed and open shutters, split and reflected beams, safe return span and the ram-driven carriage |
| [Dawn Summit](11.webp) | Frozen skiff, focused beam, advancing ice, last ticks, twin posts, stairway and flowering tree |

## What the counts mean

[The catalog](obstacle-design-catalog.md) records **45 visual roles at 340 functional sites**. All roles have a render treatment or a coordinated state cue. A physical object can do more than one job. A single save position can have several checkpoint indices. The inventory test reconstructs the totals from levels, spawned objects and shared structures. The counts exclude repeated frames and individual pieces of a composite object.

* **17 procedural asset builders** live in [eight new model modules](../../src/render/obstacles). They generate a socket, turning or heavy mirror, receiver, spring, ice wall, ice sheet, crossing, vessel, crawler, eclipse shadow, fork, shutter, carriage, shelter, causeways, wind pennant and beam pool. The ninth module, `carving.ts`, supplies construction and shading primitives. No downloaded models or runtime image files were added.
* **20 existing rendering modules** were improved, including the character-facing cues, moth, gates, checkpoints, garden and light. Models with a strong silhouette, such as the rose and living root barrier, keep it. The rose gains a calyx and a folding cover. The barrier receives a light trail, occlusion handling and a matching bridge.
* The 11 stage treatments share geometry conventions. Counting explicit family and stage combinations gives **25 variations** across six families. These are four socket settings (4–7), four turning lenses and four receiver settings (5, 7, 10, 11), four caps (4, 6, 7, 9), four leaves (1, 3, 8, 11) and five stage applications of the crossing builder (4–7 and 10). Echo uses a separate cut-stone deck. Counts overlap with the builders and functional sites. They are not additive.

## Building and maintaining the art

The source assets are TypeScript. The entire pipeline is local. Keep mesh coordinates around the moving joint. For a solid path, derive both ends, slope and depth from the floor definition. For a prop, build one `Shape` per independently moving part. Bake orientation into the face colours, group fixed facets, and use one material brightness or draw range per pose. Seed surface accents separately from gameplay and the banks. Never seed a collision boundary with decorative variation.

* The geometry library sweeps tapered spars, creased leaves and asymmetric facets. Vertex colours are converted from sRGB. The material adds two sparse intensity steps in model space. Occlusion composes with these material hooks. The existing pixel target, camera and screen pattern are unchanged.
* The compound routes share one instanced ray draw per optical system. An instance spans a simulated pair of endpoints. The local positive Y axis points at the far endpoint. Below-water destinations use their own elevation. A moving light notch freezes with reduction enabled. Crystal splits come from the optical trace.
* The trace buffer holds 36, 64 or 96 motes by quality. Launch and contact events write into a ring. The GPU evaluates short arcs for 0.29–0.84 s. Three reusable ripples expire at 0.78 s. Relay placement, bridge completion, wall passage, optical solves, ram impacts and twin activation borrow this buffer. Reduced modes retain static landmarks and hazard boundaries. Reset and preference edges clear transient effects and refresh the observed states.
* No new physics, save fields, routes, audio tracks or UI. Existing gameplay emits the sounds. The render code reads the same authoritative transitions, including `open`, `close`, `melt`, `roots`, `hurt`, `crystal` and `gate`. A rebuilt scene samples current state without emitting a second successful activation.

## Reproduction

Use two local Vite servers with identical dependencies and the version of the scripts in this branch. The first URL should serve the unmodified base and the second this branch. Use a fresh directory for captures. Playwright and a working Chromium are required. The sheet assembler uses Python 3, Pillow with WebP support and DejaVu Sans. It has no role in the production build.

```sh
before=http://127.0.0.1:5486/
after=http://127.0.0.1:5173/
d=$(mktemp -d)
EXTRA=1 node scripts/obstacle-views.mjs "$before" "$d/before" > "$d/before.log"
EXTRA=1 node scripts/obstacle-views.mjs "$after" "$d/after" > "$d/after.log"
for q in low medium high
do
  WIDE=1 DETAIL=$q node scripts/obstacle-views.mjs "$before" "$d/base-$q" > "$d/base-$q.log"
  WIDE=1 DETAIL=$q node scripts/obstacle-views.mjs "$after" "$d/after-$q" > "$d/after-$q.log"
done
STILL=1 DETAIL=low node scripts/obstacle-views.mjs "$after" "$d/quiet" > "$d/quiet.log"
MOTION=1 node scripts/obstacle-views.mjs "$after" "$d/motion"
node scripts/gates-test.mjs "$after" "$d/gates"
python3 scripts/obstacle-sheets.py "$d" "$d/plates"
```

The script intercepts the local development module inside its own browser context. No production debug API is installed. It blocks save traffic, fixes the clock, places the player and sets representative states. Use `ONLY=split,reflection EXTRA=1` to capture a subset. Default captures cover 53 poses. The additional 12 cover transient states and rare routes. The ram input replay and the separate route tests exercise actual transitions. A staged pose alone does not demonstrate reachability.
