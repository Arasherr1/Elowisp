# Art direction and optional studio handoff

The game ships original, procedural TypeScript geometry, markings and GLSL. It contains no extracted pixels from the pack. All 70 entries in the owner's supplied SHA256SUMS passed locally. Boards indexed the review. We used the native frames and details for structure and the four ordered sequences for pose and visual rhythm. Camera motion in those sequences cannot specify collision or animation speed. B00 and B01 document the original Rain Gardens problem. Mountain ranges and greenhouse, lunar and coastal architecture are original extensions of the material language.

At normal framing, first read the player, the light and the rim of the next safe surface. Reserve a second pool of contrast above those cues for the landmark. Use broad shadows in the back, opposing faces at joints, then small accents where the planes turn. Keep distant architecture quieter than the route. No increase to global resolution, no bloom pass. High and Ultra share the top geometry tier.

## Tools and provenance

Pixel Engine exposed generation and a balance of 100 monthly credits, zero reserved. Generation actions consume credits, with listed costs from 6 to 36. No spending was authorized. PixelArt Studio exposed account and photo-processing actions with daily limits and hosted results. We did not upload private evidence or generate a flattened study. There were no generation jobs, external images, charges, new texture dependencies or outstanding missing game assets. The following are optional production briefs, separate from the shipped implementation. Recheck account limits, permitted inputs, dimensions and quotes before any future job.

## Optional study specifications

Author an original design for each entry. A01–04 are orthographic composition guides using the game's slightly elevated side view and a quiet strip at the lower third. All other studies use that view at one native pixel per study pixel. Use broad steps and hard group edges, a cool unlit face and a few accents on turns. Exclude text, interface, sprite borders, copied creatures and copied scenes. Keep silhouettes at least four pixels inside each cell except seamless tile A08. Pivots below are in native pixels from the upper left. Each entry names its related procedural builder under `src/render/` for comparison. The current builders never request these files.

|ID, stage and reference|Original study brief and light|Requested canvas, anchor and timing|Related builder|
|---|---|---|---|
|A01 Caverns · F01–04 D01–03 S01|Frame a crooked outlet with a wet undercut and a split cluster of purple caps. Cool right-hand backlight, narrow cyan core above a broken pool.|1280×720 RGB, center 640,360|depths/relief.ts, depths/flows.ts|
|A02 Silk · F06–07 D04–05 S02|Suspend a pierced, off-axis radial loom from four sides. Crimson fans on a descending branch. Rim from upper left, burgundy gaps.|1280×720 RGB, center 640,360|depths/silk.ts|
|A03 Ocean · F08–12 D06–07 D10 S03|A dark passage through receding kelp and sparse bells. Reserve space for one right-facing swimmer. Turquoise shaft from above left.|1280×720 RGB, center 640,360|depths/relief.ts, depths/ocean.ts|
|A04 Caldera · F05 F13–16 D08|Split basalt ribs under a molten shelf. Cut a dark crust through each runnel. Warm lateral light from the spill. Leave flight space empty.|1280×720 RGB, center 640,360|depths/flows.ts|
|A05 Rain · B01 F01 D01|Study a scalloped jade collector cupped around a stalk. Broad radial folds and one torn hanging lobe. Overcast upper left.|256×256 RGBA, petiole 128,198|rain/botany.ts|
|A06 Caverns · F01–03 D01|A bowed indigo fungus with offset cap and three broken arcs of gills. A cold upper right rim and weak light from below.|128×128 RGBA, foot 64,119|depths/growth.ts|
|A07 Caverns · F04 D03|Local impact crest only. Split a blue collar, lift three white flecks and leave an opening for the next impact. Light above center.|128×128 RGBA per frame, impact 64,86, 8 frames at 100 ms each looping|depths/flows.ts|
|A08 Caldera · F05 D08|One seamless cooled basalt patch, broad plum planes with broken amber seams, inner light from right. Test 3×3 tiling.|128×128 RGB, origin 0,0, repeat XY|depths/flows.ts|
|A09 Ocean · F08–09 D06|Profile a ribbed plum bell with dim underside, lifted pleats, asymmetric tendrils. Upper left key and cool edge.|256×256 RGBA, apex 128,22|depths/ocean.ts|
|A10 Ocean · F10–12 D07 S03|Right-facing pleated singer, luminous broken arcs along spine and swept fins. Upper left key. Three alternatives for rising and falling flukes.|512×256 RGBA per pose, shoulder 320,128, three stills|depths/ocean.ts|
|A11 Caldera · F13–16 D09 S04|Four poses around the breast. Shoulder fan, overlapping primaries, long separated tails. Amber light from below right.|384×384 RGBA per pose, sternum 192,152, four stills|depths/fire.ts|

Use lossless sRGB PNG. Specify straight alpha with clear empty pixels for RGBA, opaque RGB otherwise. Static, non-repeating unless indicated. Store each frame separately as Axx-nn.png. Use nearest sampling, clamp, no mipmaps and no automatic rescale for isolated pixel studies. Check returned dimensions, alpha fringes against light and dark, equal pose pivots, uncut extremities, first-to-last motion and seams before considering any import. A07 is the first bounded test if credits become available. For PixelArt Studio use one approved, independently authored gameplay capture, compare a single palette reduction to its untouched source and retain the settings and actual dimensions privately. No reprocessing of source video frames.

|Family|Shadow → plane → accent → light → peak|
|---|---|
|Caverns|080F22 · 222B65 · 536DD1 · 67DDEB · D6FFFF|
|Silk|180810 · 4C102A · A71D49 · FF4877 · FFD2DE|
|Ocean|04141D · 124B60 · 42C5CE · A653DA · E0FCFF|
|Caldera|180C13 · 592026 · C74825 · FF972F · FFE49B|
|Rain|123F41 · 1B564C · 408464 · 81B773 · B4D58A|

These ramps set the color relationships. Geometry blends biome shades, distant mist and accents according to orientation and depth. Gold command symbols, the white player and interactive light keep their existing reserved contrast.
