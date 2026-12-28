# Save and publication contract

## Rank is shared, story seals are independent

The audited repository already had fifteen gate IDs and a legal maximum unlock of 16. Both stories use the same forest approaches and seven garden sites. Completing either journey opens the next arch. A shared gate completion mark in the older map denotes that shared unlock. Each Depths row separately indicates whether this version of the journey has been finished and its own flower found.

| Prior state | Result with The Depths |
| --- | --- |
| Ranks 1–11 | Original campaign, IDs and checkpoints intact |
| Rank 12 from Dawn Summit | Open Luminous Caverns immediately. No expedition ending inferred. |
| Classic four-route progress | Keep the old checkpoint, including indices 3–6. Show every already earned arch. |
| Depths finishes | Advance to at least 13, 14, 15, then 16. Never lower a higher rank. |
| Existing rank 16 | All four paths available, each new seal initially unearned |
| Completed expedition | Replay from the first bank with any previously found bloom |

The v1 record retains unlockedLevel, checkpoint, flowers, planted, awakened and optional plantedAt. The additional optional `depths` array has exactly four ordered objects. Each has an integer stone 0–3 and a boolean flower. Only 0–2 are spawn positions. A finished seal requires the following gate to be unlocked. A true bloom requires its shared flower ID. One physical gate contributes at most one inventory flower, even when both variants are found. The garden still awakens at the original Tree of Life milestone.

## Negotiation and conflict rules

* Without the catalog header the Worker sends the three-route projection. The established extended client uses `X-Elowisp-Catalog: 7`. A missing gate count for that client defaults to 7. Counts 7–15 are supported. A larger count is rejected.
* Full exposure of the optional array requires the complete catalog plus `X-Elowisp-Depths: 1`. A pre-HD fifteen-gate browser gets the original v1 shape. A smaller projection also hides later IDs and checkpoints. When processing its valid write, restore hidden occupants, flowers, rank and route stamps. Reject collisions with protected plantings and return the caller's projection on a conflict.
* A negotiated save cannot lower a stamp or uncollect a bloom. Conflict recovery takes per-slot maxima and flower unions. The existing revision compare-and-set, timestamped planting reconciliation and offline queue still govern writes. Local `elowisp.v2` keeps the classic data object and stores the optional track in a sibling `expedition` field. Recovery clears the previous account's in-memory extra field before applying the recovered save. Device preferences stay outside the save.
* A synthetic max-rank save with all fifteen flowers, seven occupied and awakened sites, the final classic checkpoint, four alternative clears and a maximum-safe planting timestamp is **792 bytes**. Including a maximum-safe revision yields **833 bytes** in the PUT body. The 8192-byte limit, authentication, recovery protections and parameterized statements remain.

## Rollback

Keep the newest compatible Worker validator and negotiation in place whenever any Depths data could exist. A frontend rollback can offer the classic projection. A full Worker rollback to a build that does not recognise the optional array may reject valid stored records. Maintain the same Worker identity, D1 binding, schema and revision history. Never remove newer fields from stored records to satisfy an old reader. The test harness populates a separate in-memory instance from the initial schema fixture. No remote operation, SQL migration command or live verification is part of it.

The repository links main to automated publication. Only the owner can approve merges or releases. This implementation made no manual deployment, production configuration change or production player-data request. The publication outcome of the independent merges of PRs 27 and 28 was not queried.
