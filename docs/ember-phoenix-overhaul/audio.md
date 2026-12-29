# Ember Depths audio

[EmberScore](../../src/game/ember-score.ts) is an original procedural score and set of effects for the Depths journey at gate 15. [Soundscape](../../src/game/audio.ts) uses mixer index 19 for that journey. Sea of Memories at the same gate keeps index 15. There are no recordings, remote requests, audio files, added libraries or extra audio contexts.

## Crossing the caldera

The existing field notes now have a soft, slightly detuned reflection. Two moving bands of the mixer's noise buffer carry the low volcanic roll and the higher sound of flowing lava. Short bursts break through on alternating beats. The vent interaction adds escaping steam. An activated hearth answers with a rising rush and two resonant bells. The updraft adds a wing stroke and the last crossing elicits a pitched call.

## Flight

| Director time | Sound |
| --- | --- |
| 0–4 s | A low open fifth, a bell answer and a first distant call. |
| 4–9 s | A soft impact at 5.65 s. The music falls back, air draws in and the rebirth at 7.6 s opens into F major. |
| 9–16 s | Layered wing strokes and a stereo pass across the dive at 14 s. |
| 16–22 s | Two climbing phrases circle above rising bass notes. The call reaches its highest register. |
| 22–28 s | A quieter landing at 24.48 s. A high chime sounds halfway through the falling feather's path at 26.7 s. |
| 28–34 s | The third rises from F to F sharp. Wings and the last call recede into the D major chord. |

Either visual reduction setting selects a six-second arrangement. A soft call leads into the gift at 3 s and a short resolution. There is no dive, impact or rebirth burst in this version.

## Playback and checks

The browser's first interaction unlocks the page mixer. Music controls the field notes, sustained harmonics and melodic bells. Effects controls the environment, the bird, hearth feedback and the gift. Both pass through Master. The game calls `audio.ember(seconds, calm)` on entry and at each fixed step. It triggers each crossed cue once, dropping anything more than 100 ms late. A late unlock therefore joins the scene in progress. Only short attack offsets and reflections are scheduled ahead. Pause and visibility changes suspend the mixer. Mute retires the active voices. Skip, completion and return to the forest call `audio.endEmber()`, fading the local channels and stopping every remaining source within 45 ms.

Run `npm test -- tests/ember-audio.test.ts` for gesture gating, cue timing in both arrangements, bus routing, pause, mute, skip and journey isolation. The tests use a recording stand-in for the browser graph.

A separate Chromium check rendered the isolated score in a stereo 48 kHz `OfflineAudioContext` with both gains at unity. The test used a three-second white-noise buffer, seed 285, advancing the score at 50 ms intervals. Peak absolute samples were 0.4574 in the full arrangement and 0.0880 in the short one. A repeat cut at 7.7 s produced zero signal from 8 through 10 s. These are measurements of the score alone. Listening on physical phone speakers and headphones remains open.
