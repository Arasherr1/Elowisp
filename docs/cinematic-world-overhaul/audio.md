# Event sounds

[Soundscape](../../src/game/audio.ts) still unlocks inside a gesture and keeps the existing scene beds, master, music and effects buses. New one-shot accents borrow the mixer's three-second mono noise buffer. Each has its own swept bandpass and exponential decay, scheduled stop and no per-frame work. Rising and falling creature calls use the same local oscillator helper. No extra soundtrack file, download or remote service is involved.

| Place | Action | Response |
| --- | --- | --- |
| Rain Gardens | Divert or fill | A rising water rush, then two separated drops |
| Amber | Grow, roots | A short or extended rustle opening into the treble |
| Observatory | Align | A narrow descending brass tick |
| Sea | Touch a recording point | Two increasingly distant filtered echoes |
| Caverns | Route or open | A broad downward wash under the existing cave drops |
| Silk | Align, release | A tightening slide or lower slackening rasp |
| Ocean | Progress, gate crossing | Low current with a lifting call or a longer departing call |
| Ember | Hearth and finale | Existing [dedicated score](../../src/game/ember-score.ts) and its director |

The [scheduling tests](../../tests/expansion-audio.test.ts) inspect effects routing, envelopes, mute and pause. Listen on phone speakers and headphones at low volume. Check Ocean's low register against the higher Song cue, and listen for any repeated attacks on quick alignments. A scheduled effect can decay briefly over a transition.
