# The caldera behind the Hearths

## Composition

[The rear wall](../../src/render/depths/ember/geology.ts) has three ridges at approximately z = −43, −36 and −28. Each follows a different slope and all three dip behind the sanctuary. The roof hangs over the outer slopes in stepped basalt teeth. Their lower edges catch red light along broken strata. The open middle gives the phoenix room to depart above the altar.

Terraces of keeps stand between the ridges. Six narrow suspension bridges cross the lower gaps. Each has a sagging cable, a heavier stone deck, short vertical stays and, at higher detail, small copper lights. The last span between the two inner keeps can be seen through the sanctuary wheel. The darker columns and [molten falls](lava-system.md) stand closer to the camera. The distant structures have no collision or puzzle role.

[The vault shader](../../src/render/depths/ember/kingdom.ts) intersects the camera ray with a smoke field behind the ridges. The vault is drawn at far depth after the opaque landscape. The same relief tile supplies broken stone, fine seams and smoke. Exposed surfaces are brighter near the sea. Distance reduces contrast across the successive ridges. Hearth progress lights the windows, the rebirth pulse crosses the masonry, and the last departure shifts the opening and haze from plum to gold. Mist and faults use the existing 4 × 4 threshold pattern.

Every sector spans 24 world units along the route and shares one material. The main ridge and column seeds are independent of the extra detail. Medium adds thinner pendants and a second smoke sample. High adds a nearer basalt bank and breaks of light in the smoke. Ultra adds loose rock at the foot of the wall and smaller mineral highlights. Both reduction settings retain the landmarks and stop decorative drift.

## Isolated rendering check

These figures cover the vault, eight wall sectors, the sea, the near spillway rocks, all the falls and their spray. They exclude the playable terraces, player, guardian, ritual, crossings and UI. A sector outside the frustum may never allocate a GPU buffer.

| Preset | Built triangles | Peak submitted triangles | Peak calls | Spray points |
| --- | ---: | ---: | ---: | ---: |
| Low | 19,952 | 18,700 | 11 | 206 |
| Medium | 24,223 | 22,946 | 11 | 386 |
| High | 29,647 | 28,304 | 11 | 600 |
| Ultra | 33,247 | 31,864 | 11 | 882 |

Local Chromium with SwiftShader rendered the two builders on a fresh scene for each preset. The camera tracked x = 0, 11, 24, 35 and 47 in 360 × 740 and 740 × 360 buffers. Additional wide views looked into the opening from above and below, including a dawn sample. The fixed buffers isolate geometry cost. They do not measure the native presets' pixel cost.

WebGL reported no errors. At each preset the renderer counted 11 uploaded geometries and three textures after the sweep. Both counts returned to zero after scene disposal. At an identical reduced-effects pose the PNG data matched at two and nine seconds. The full-scene [gallery script](../../scripts/ember-gallery.mjs) exercises the same environment with the live actors and ending camera. These checks do not establish device frame rates or thermal behaviour.
