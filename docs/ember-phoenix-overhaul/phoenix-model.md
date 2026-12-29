# Making the guardian

[fire.ts](../../src/render/depths/fire.ts) builds sections around a curved centreline. The chest, throat, brow, inset irises, eyelids, beak, claws and folded fan have different pivots. The pivot for the complete bird is the centre of the breast. At rest its talons are approximately 1.25 model units below that point. The entrance post and altar are built to that datum.

[plumage.ts](../../src/render/depths/ember/plumage.ts) samples a bent spine, draws the two halves of a cupped vane, offsets the ridge, splits selected barbs and closes the tip. A phase attached to the stroke controls small variations. The primary fan projects past the wrist, secondaries sweep back and overlapping coverts turn over the joint. The long centre plumes trail a row of shorter copper feathers. Their eye markings return on the gift.

| Feature | Low | Medium | High | Ultra |
| --- | ---: | ---: | ---: | ---: |
| Primary quills per wing | 9 | 10 | 12 | 13 |
| Spine segments on a primary | 5 | 6 | 8 | 10 |
| Covert rows per wing | 2 | 4 | 4 | 5 |
| Main tail feathers | 5 | 7 | 7 | 7 |
| Tail segments | 11 | 16 | 21 | 28 |
| Pixels per vane in the atlas | 32 × 64 | 48 × 96 | 64 × 128 | 96 × 192 |
| Pixels in the separate falling quill | 48 × 144 | 64 × 192 | 96 × 288 | 128 × 384 |

The body mesh and quills share a four-component brush attribute. Solid paint stores linear colour. A vane stores coordinates, phase and coat. The shader clamps the sample inside its strip at the selected mip level. Pigment, char and returning heat apply across the same body. No per-quill mesh or per-frame buffer rebuild is required.
