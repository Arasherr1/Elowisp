# Owner release and rollback review

No schema migration, account rewrite, background backfill or network gate-count increase is needed. The optional `dawn` array resides inside the existing JSON document. A matching Worker reader and writer must be available to clients that send this field. Never send 19 in the gate-count header. The physical gate count has no role in catalog negotiation.

## Before release

1. Review the [compatibility table](save-compatibility.md), specifically the shared access rank, one inventory key per pair, unknown historical clears and the retained Depths seal behavior.
2. Check the [destination fixtures](../../tests/destinations.test.ts), [legacy projection tests](../../tests/legacy.test.ts), [offline queue](../../tests/sync.test.ts) and [expedition tests](../../tests/expedition-save.test.ts). Verify a Rain stone 3 coexists with a Caverns seal, an interrupted Dawn replay survives another route's checkpoint and a stale conflict cannot restore a cleared stone.
3. Run `node scripts/local-api.mjs` from the checkout. Its disposable in-memory database and [API assertions](../../scripts/api-test.mjs) cover old readers, hidden state on writes, malformed and regressing records, competing revisions, account recovery and rate limiting. Use synthetic accounts only.
4. On a private test build, restore an older save, lose connectivity, visit both wings, bank a discovery, reload, reconnect and compare it to a second device. Check the seven planting sites and previous keepsakes. Retain no tokens or recovery codes in evidence.
5. Have the owner review the results, physical-device checks and the Worker compatibility boundary before deciding on a merge. Main is linked to automatic publication.

The automated tests include two specific downgrade paths. In the browser fixture, a fifteen-gate projection goes offline, gains checkpoints and discoveries, reloads, reads its complete record and encounters a concurrent update. Verify one inventory item per pair and no false Dawn discovery. In the API fixture, an older client moves from Rain stone 3 to Amber stone 2. Verify both resume points, then clear the classic checkpoint and check that Rain still resumes without a new completion stamp.

## Rollback boundary

Keep the compatible Worker in service when reverting the frontend. The old frontend requests its previous projection. Its writes preserve hidden tracks. A prior Worker that rejects unknown keys can reject stored records containing `dawn` and queued writes from newer clients. A full rollback to such a validator is unsafe after the first new record. Prepare a compatible reader on any rollback branch and repeat the projection and recovery tests. Preserve unknown records for diagnosis and avoid clearing local storage or stripping keys from stored saves.

An old frontend cannot supply fresh route-specific completion evidence for Dawn. Keep prior seals and ranks. A player may need to replay an ambiguous stage in the newer client to establish its own check mark. No automatic historical clears or extra rewards are granted.
