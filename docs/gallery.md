# Elowisp

[Play](https://elowisp.arasher1200.workers.dev/) · [Performance](performance.md) · [Release notes](release.md)

These are 360 × 640 portrait views from Chromium. The earlier release uses device-scale captures. The new gallery uses CSS pixels at the same viewport size. The actor, companion, terrain, creatures, water and camera are rendered in the running game.

## Home

| Opening | Title | Restored forest | Gate selection |
| --- | --- | --- | --- |
| ![Opening](screens/opening.png) | ![Title](screens/title.png) | ![Forest](screens/restored.png) | ![Map](screens/map.png) |

| Reference | Earlier build | Current build |
| --- | --- | --- |
| ![Reference](../reference/frame-00s.png) | ![Old frame](baseline/home.png) | ![New frame](screens/home.png) |

## Gate and ram checks

These 390 × 844 frames use the [walkthrough test](../scripts/gates-test.mjs) with touch and keyboard input. The two returns show a newly collected flower and a completed level. Only the completion unlocks the next gate.

| Forest | Entry arch | Secret collected | Flower brought home |
| --- | --- | --- | --- |
| ![Forest path](android/forest.png) | ![Arch](android/entrance.png) | ![Collected](android/flower.png) | ![Return](android/flower-return.png) |

| Charge warning | Bump | Wall broken | Level cleared | Back in the forest |
| --- | --- | --- | --- | --- |
| ![Arrows](android/warning.png) | ![Knockback](android/bump.png) | ![Rubble](android/wall-open.png) | ![Clear](android/complete.png) | ![Next gate](android/after-completion.png) |

## Before and after

| Gate | Earlier checkpoint | Updated checkpoint | Updated entrance |
| --- | --- | --- | --- |
| River | ![Old river](baseline/river.png) | ![River](screens/route-1.png) | ![First bank](screens/gate-1.png) |
| Wind | ![Old wind](baseline/wind.png) | ![Wind](screens/route-2.png) | ![Windmill](screens/gate-2.png) |
| Moth | ![Old moth](baseline/moth.png) | ![Encounter](screens/route-3.png) | ![Ram](screens/gate-3.png) |

## New journeys

| Gate | Entrance | Puzzle | Interaction |
| --- | --- | --- | --- |
| Glowing Forest | ![Entry](screens/gate-4.png) | ![Crown](screens/route-4.png) | ![Cap](screens/spring.png) |
| Crystal Cave | ![Entry](screens/gate-5.png) | ![Crystals](screens/route-5.png) | ![Reflection](screens/reflection.png) |
| Frozen Forest | ![Entry](screens/gate-6.png) | ![Lake](screens/route-6.png) | ![Melt](screens/thaw.png) |
| Tree of Life | ![Entry](screens/gate-7.png) | ![Heart](screens/route-7.png) | ![Awakening](screens/awakening.png) |

## Light, encounters and restoration

| Assisted aim | Activated lilies | Thief | Gate ending |
| --- | --- | --- | --- |
| ![Aim](screens/aim.png) | ![Lilies](screens/lilies.png) | ![Chase](screens/thief.png) | ![River clear](screens/finish.png) |

| Western glade | Eastern glade |
| --- | --- |
| ![Mushrooms and quartz](screens/west.png) | ![Winter and amber](screens/east.png) |

## Preferences

| Touch | Audio | Display |
| --- | --- | --- |
| ![Controls](screens/controls.png) | ![Volume](screens/audio.png) | ![Display](screens/display.png) |

The two ending frames use the development preview clock. Reproduce this gallery with `node scripts/gallery.mjs`. See the input-driven completion checks in [atlas-test](../scripts/atlas-test.mjs).
