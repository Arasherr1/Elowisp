# Ember Depths

`depths.ember-depths` · Dev entry `?level=15&stone=2&depths`

The integrated Phoenix Rebirth and [Last Feather](../ember-phoenix-overhaul/last-feather/README.md) remain the reference for this stage. This pass gives Ember a distinct [forest entrance](../../src/render/models/gateCrowns.ts). Keep its ornament separate from the playable exit and the ceremonial sun arch.

[Depths dispatch](../../src/render/depths/index.ts) takes the Ember branch before planting the other caverns. Kingdom, magma, sanctuary, the firebird and the ritual share [EmberDirector](../../src/render/depths/ember/director.ts). Preserve this single source of light and timing. [Ending dispatch](../../src/render/ending.ts) hands the camera to Rebirth. The six acts span 34 seconds. The six-second calm version keeps the crossing and quill landing in a fixed view.

**Play check.** Follow the last Hearth through departure. Compare the quill, reflection and [audio cue](../../src/game/ember-score.ts) around contact. Use the [lifecycle script](../../scripts/ember-lifecycle.mjs) for replay checks. Verify Skip and both reduction preferences separately. No additional Ember branch or production migration is required for this integration.
