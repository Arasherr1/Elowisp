# Local verification

The baseline was main at `0d4dd4a`. The local app used isolated browser profiles with fixture saves. The API harness used Miniflare and an in-memory database. No live session, deployment or database migration was needed.

| Check | Observed result |
| --- | --- |
| npm test | Passed. 514 tests in 51 files before, 533 in 54 files after. |
| npm run typecheck | Passed. Local Worker type generation, client and Worker TypeScript. |
| npm run build | Passed. The existing large chunk advisory remains. |
| node scripts/local-api.mjs | Passed. Includes validation, concurrent writes, mixed clients, recovery and rate limiting. |
| scripts/depths-test.mjs | Passed at Low with local saves during integration. Played the four Depths routes through their gates, including Cinder Lily, regulators, the last flight, Skip and return. |
| scripts/ember-lifecycle.mjs | Passed again on the final code. Touch and keyboard, visible time, suspended tab, rotation, pause, skip, completion and re-entry. |
| Gallery and film | 66 baseline frames and 124 revised frames with renderer counters. Inspected paired scenes, details, pose sheets and a decoded film sample. |

## Coverage and corrections

The new behaviour tests exercise all four crossings, pressure, cooling, reheating, both vent controls, falling, recall, restart during flight, flower persistence, the exit condition and replay. They check that the other journey at gate 15 keeps its own checkpoint. Audio tests check unlock, interruption, skip and mixer isolation.

The film tests compare direct seeks with 24 and 60 Hz sampling. The camera checks project the guardian at 320 × 720, 390 × 844, 1024 × 768, 844 × 390 and 1920 × 1080. Other assertions check the calm shot, scene disposal and detail across presets. The browser lifecycle run rotates between 320 × 540 and 540 × 320 at DPR 1, cycles Low through Ultra and back and checks local progress before presentation, uninterrupted playback, skip while paused and each accessibility option separately. See [re-entry counts](performance.md).

An early shader called a colour conversion function absent from the vertex stage. The integrated version converts the pigment locally. A pause assertion initially compared callback identities on Three objects and now checks their numeric components. The first close shot hid the gift behind the star. The revised shot sees the opposite side and gives the falling quill room. We widened the silhouette framing at rebirth, placed a gold disc behind the bird and removed residual full turns from the reduced motion pose. The gallery ran with browser error checks after these corrections.

## Reproduce

Use two local Vite servers. The examples use the feature checkout at 5173 and an isolated original checkout at 5184. Install the lockfile dependencies in each. Run the following from the feature checkout with Playwright Chromium installed or set CHROMIUM_PATH to a local Chromium executable. Use a stable checkout so hot reload cannot interrupt capture.

```sh
npm run dev -- --host 127.0.0.1 --port 5173
```

In a second terminal with both servers running, use a fresh output directory outside the game. The contact sheets require Python, Pillow and DejaVu Sans.

```sh
mkdir -p ../eqa
CAPTURES=../eqa/routes node scripts/depths-test.mjs http://127.0.0.1:5173/
node scripts/ember-lifecycle.mjs http://127.0.0.1:5173/
node scripts/ember-gallery.mjs http://127.0.0.1:5184/ ../eqa/before
TIERS=medium node scripts/ember-gallery.mjs http://127.0.0.1:5173/ ../eqa/enriched
TIMES=1.5,3.5,6.9,8.7,14,20,26.5,33 TIERS=high,ultra node scripts/ember-gallery.mjs http://127.0.0.1:5173/ ../eqa/hd
python3 scripts/ember-sheets.py ../eqa ../eqa/sheets
node scripts/ember-profile.mjs http://127.0.0.1:5184/ http://127.0.0.1:5173/ ../eqa/repeat.json
SAMPLES=8 ORIENT=landscape POSES=second TIERS=ultra TIMES=8.7,14,20,26.5,33 node scripts/ember-gallery.mjs http://127.0.0.1:5173/ ../eqa/worst
node scripts/ember-film.mjs http://127.0.0.1:5173/ ../eqa/film
ffmpeg -framerate 15 -i ../eqa/film/%04d.png -f s16le -ar 48000 -ac 2 -i ../eqa/film/score.pcm \
  -c:v libx264 -pix_fmt yuv420p -crf 25 -maxrate 1900k -bufsize 3600k -movflags +faststart \
  -c:a aac -b:a 128k -af 'afade=t=out:st=33.45:d=0.55' ../eqa/rebirth.mp4
```

The last command encodes presentation evidence only. The game renders and scores the sequence in real time. See [limitations](known-limitations.md) before interpreting the recording.
