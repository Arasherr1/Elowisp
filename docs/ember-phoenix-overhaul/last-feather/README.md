# Ember Depths • The last feather

[Watch the 34-second flight in 720p](flight.mp4) · [Portrait pairs](portrait.webp) · [Landscape pairs](landscape.webp) · [Detail studies](detail.webp) · [Renderer counters](samples.csv)

The Depths at gate 15 still ends when both spirits bring the star through the playable exit. The **sun gate** is a distant structure in the sanctuary. Its centre moved from (50.5, 6.72, −7.6) to (50.5, 8.75, −15.8). The final waterfalls have moved apart so the flight and aperture read against the darker wall. The playable gate, updraft, four Hearths, collision and saves are unchanged. Sea of Memories keeps its own ending.

## One departure

The guardian lands once for the rebirth. Eight authored wing strokes have different attack and recovery times. A single bank over the high thermal opens into a glide past both spirits. There is no return to the perch. Above the sanctuary, a carved double crest frames four seeded mountain profiles and a rising sun. The surface writes depth, so the head, wings and tail disappear in succession. A narrow highlight traces the vanes near the threshold.

| Seconds | Focus |
| --- | --- |
| 23.5–29 | The iris opens during the last low pass. The head inclines toward the spirits. |
| 30.25 | The breast crosses the portal centre with both wings extended. |
| 30.29 | A single quill separates from the trailing plumage on this side of the gate. |
| 31.28 | The camera cuts to the same quill. Its fluted shaft, split barbs and sun-eye fill the close shot. |
| 32.7 | The feather settles onto the lava at (50.1, −0.545, −11.4). A broken reflection, sparks and an expanding rim trace the contact. |
| 32.7–34 | A burn progresses from the shaft to the tip. The near surface cools to obsidian. |

Either reduction preference selects a quiet six-second version. A fixed elevated shot after the initial blend keeps the lava surface in view. The feather is enlarged for distance. No camera cut, wing strokes, sparks, shaking or expanding wave is used. The sequence remains pausable and skippable. Completion is recorded before it starts.

## Art and sound

The pixel renderer still honours the user's selected quality, DPR and hardware limits. The model has staggered shoulder feathers, relief around the crown and brow, a directional sheen and a separate fluted quill. The new detail is drawn on 3D geometry in the game.

| Authored detail | Low | Medium | High | Ultra |
| --- | ---: | ---: | ---: | ---: |
| Feather pigment per band | 32 × 64 | 48 × 96 | 64 × 128 | 96 × 192 |
| Loose quill pigment | 48 × 144 | 64 × 192 | 96 × 288 | 128 × 384 |
| Gate horizon samples per layer | 256 | 384 | 640 | 1,024 |
| Magma samples per world unit near contact | 52 | 76 | 120 | 176 |
| Contact particles, maximum | 20 | 32 | 50 | 68 |

The two original AudioGen effects use the existing effects bus. The rush of air was trimmed to 2.13 s with a fading tail. The cinder hiss lasts 1.3 s. The mono 32 kHz MP3s total 36,448 bytes. Vite embeds them in the game bundle. They need no extra requests. Only the Ember mixer decodes the clips, once per audio context. Losing a sample does not delay the film or affect progression. The music remains the project's own Web Audio performance. See [audio cues](../audio.md).

## Validation

The [104 samples](samples.csv) include 30 baseline frames and 74 revised frames across both orientations (12 Low, 14 reduced Medium, 34 High and 14 Ultra). The revised frames peaked at 34 draws and 64,015 triangles.

Thirty High pairs compare main at `bc9e41e` with the revised route at matching entry positions and elapsed times. Both orientations use a 360 × 720 CSS viewport or its rotated equivalent at DPR 3. The first frame uses the same gameplay camera. The direction after the gate intentionally changes. Both sheets read from the earlier version on the left to the new one on the right.

| High, maximum across paired shots | Earlier | Revised |
| --- | ---: | ---: |
| Draw calls | 33 | 34 |
| Submitted triangles | 53,532 | 56,566 |
| Submitted points | 1,268 | 1,268 |
| Uploaded textures | 8 | 9 |
| Geometry buffer bytes | 4,159,678 | 4,675,766 |
| Raw data texture bytes | 1,515,520 | 1,333,760 |

The two new camera angles change what the renderer can cull. In High landscape the crossing at 30.25 s takes 20 calls and 44,377 triangles. The impact at 32.7 s takes 14 calls and 39,669 triangles. The counts exclude driver overhead. The local browser used software WebGL. These are frame submissions and do not establish phone frame rates. The documentation film samples the live canvas offline at 24 fps with the local mixer rendered separately. The HTML overlay is visible in the comparison sheets. No video plays in the game.

The Low browser route completed Depths 12–15, recovered the secret flowers on replay and restored both journeys from the same mocked profile. Local Vitest passed 536 tests in 54 files. Type checks, Vite build and isolated in-memory API tests passed. The existing large JavaScript chunk advisory remains. After embedding the two effects, all 25 studio tests and the distribution checks passed without changing the network policy. The 9 production assets total 1,187,026 bytes. One synthetic local API CPU sample exceeded 10 ms under load. A quiet rerun cleared the warning. Chromium verified the 34 s ending, touch and keyboard pause, skip, visibility changes, live rotation, quality switches and both six-second modes. Three Low re-entries each reported 30 geometries, 7 textures and 20 programs. Four home returns each reported 29, 3 and 14 respectively. Hardware frame pacing and speaker balance remain to be checked on phones.

## Local reproduction

With the project Vite server running on loopback and Playwright Chromium installed, set CHROMIUM_PATH if using a system binary. Use a clean folder outside the source tree.

```sh
node scripts/ember-lifecycle.mjs http://127.0.0.1:5173/
POSES=gate TIERS=high TIMES=6.9,14,19,24,26.6,28,29.6,30.25,30.4,31,31.4,32,32.7,33.2,33.8 node scripts/ember-gallery.mjs http://127.0.0.1:5173/ ../frames
node scripts/ember-film.mjs http://127.0.0.1:5173/ ../film --hd
ffmpeg -framerate 24 -i ../film/%04d.png -f s16le -ar 48000 -ac 2 -i ../film/score.pcm \
  -c:v libx264 -pix_fmt yuv420p -crf 21 -maxrate 3200k -bufsize 4400k -movflags +faststart \
  -c:a aac -b:a 144k -af 'afade=t=out:st=33.66:d=0.34' ../flight.mp4
```

![The departure in landscape, earlier and revised](landscape.webp)
