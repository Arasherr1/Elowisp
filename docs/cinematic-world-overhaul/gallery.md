# Matched WebGL frames

Read each pair **before on the left, after on the right**. The portrait sheets show entry, early, middle and late in reading order. Landscape rows show the secret, landmark and ending. The detail links use unscaled 384 × 320 crops of the same 720 × 1280 source region. Open an image at its natural width to judge pixels. The sheets use the same reduction and encoding on both sides.

![Agaric cap and watercourse at the first checkpoint](gallery/luminous-caverns-detail.webp)

| Environment | High portrait | High landscape | Native crop |
| --- | --- | --- | --- |
| Luminous Caverns | [Route](gallery/luminous-caverns.webp) | [Spring](gallery/luminous-caverns-wide.webp) | [Gills](gallery/luminous-caverns-detail.webp) |
| Crimson Silk | [Route](gallery/crimson-silk.webp) | [Loom](gallery/crimson-silk-wide.webp) | [Fibres](gallery/crimson-silk-detail.webp) |
| Astral Ocean | [Route](gallery/astral-ocean.webp) | [Song](gallery/astral-ocean-wide.webp) | [Face](gallery/astral-ocean-detail.webp) |
| Ember Depths | [Route](gallery/ember-depths.webp) | [Ritual](gallery/ember-depths-wide.webp) | [Guardian](gallery/ember-depths-detail.webp) |
| Rain Gardens | [Route](gallery/rain-gardens.webp) | [Last bed](gallery/rain-gardens-wide.webp) | [Collector](gallery/rain-gardens-detail.webp) |
| Amber Conservatory | [Route](gallery/amber-conservatory.webp) | [Awakening](gallery/amber-conservatory-wide.webp) | [Crown](gallery/amber-conservatory-detail.webp) |
| Moonshadow Observatory | [Route](gallery/moonshadow-observatory.webp) | [Shadow](gallery/moonshadow-observatory-wide.webp) | [Metalwork](gallery/moonshadow-observatory-detail.webp) |
| Sea of Memories | [Route](gallery/sea-of-memories.webp) | [Dawn](gallery/sea-of-memories-wide.webp) | [Ruins](gallery/sea-of-memories-detail.webp) |

Ember is a continuity control. Its stage already contained the integrated guardian. Check the [Ultra Depths](gallery/ultra-0.webp) and [Ultra Dawn](gallery/ultra-4.webp) landmark pairs, in the same order as the table. Compare [Depths](gallery/presets-0.webp) and [Dawn](gallery/presets-4.webp) early views across Low, Medium, High and Ultra from left to right. The sheets show composition at a common size. Compare the [Ultra eye](gallery/ultra-eye.webp) at native scale for skin detail.

![The Seed Tree before and after at the same camera](gallery/amber-conservatory-detail.webp)

## Farewell

The following frames come from the lifecycle run. It enters the gate and advances the actual fixed step, pauses and rotates the device. The final pass returns to the forest. The poses are sampled at **[0.2 s](gallery/farewell-0.webp)**, **[1.2 s](gallery/farewell-1.webp)**, **[2.4 s](gallery/farewell-2.webp)**, **[3.3 s](gallery/farewell-3.webp)** and **[4.6 s](gallery/farewell-4.webp)**.

![Landscape farewell with the pause and skip controls](gallery/farewell-hud.webp)

## Home and the original world

[Home and stages 1–5](gallery/forest-0.webp) · [Stages 6–11](gallery/forest-6.webp) · [Restored home, baseline above revised](gallery/home.webp) · [320 px map](gallery/map-320.png) · [640 px map](gallery/map-640.png)

The west bank is on top in rank order. The east bank is below it. These 336 × 416 gate crops use the same camera offset at each location.

![Rain, Amber, Moon, Sea above Caverns, Silk, Ocean and Ember](gallery/portals.webp)

## Reproduce

Use Node 24, Playwright Chromium and Pillow. Serve two local Vite development trees. The original checkout must be at 1513051. Run the scripts from the revised tree. Use fresh directories because capture resumes by file name. Source frames are WebP canvas readbacks. The scripts intercept external and save traffic.

```sh
node scripts/cinematic-views.mjs http://localhost:5174 ../before 1513051
node scripts/cinematic-views.mjs http://127.0.0.1:5173 ../after feature/cinematic-world-overhaul
node scripts/forest-views.mjs http://127.0.0.1:5173 ../gates
node scripts/ocean-lifecycle.mjs http://127.0.0.1:5173 ../farewell
python3 scripts/cinematic-sheets.py ../before ../after ../gates ../farewell
python3 scripts/cinematic-archive.py ../before ../after ../Elowisp-matched-frames.zip
```

The [ledger](gallery/measurements.csv) records both renderers' counts for each file name. The optional archive keeps full-size pairs, camera metadata and an offline comparison page. Extract it before opening index.html. With native pixels enabled, scroll either side to inspect the same region. A local static server also works in browsers that restrict opening local files.

The runner fixes time, supplies checkpoint and special poses, and seeks endings at 1.6 seconds or 24 seconds for Ember. Some landmarks use solved state directly. These shots are staging references. They cannot demonstrate a completed playthrough. The contact sheet builder checks equal route, spawn, player, buffer, seek time and camera matrix within 1e-7. The actual animated animal and plant shapes can differ. See [browser playthroughs](testing.md) for gameplay evidence.
