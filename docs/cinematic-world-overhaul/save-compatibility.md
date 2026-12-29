# Progress and compatibility

The canonical document remains `v: 1`. The D1 row, player ID, recovery method, token, revision comparison, 8 KiB request limit and planted-at timestamp retain their existing roles. The [validator](../../src/game/save.ts) accepts the original fields and two optional tracks. Presentation IDs never appear in the flower inventory. [The migration plan](migration-plan.md) lists deployment and rollback constraints.

## Decoding a full save

| Evidence | Safe interpretation |
| --- | --- |
| Original rank from 1 through 11 | Keep all earlier original gates complete and the current one open. Keep any matching legacy checkpoint. |
| Rank 12 through 16 | Keep every gate whose rank has been reached. Original progression is complete. No expansion completion follows from this rank alone. |
| Classic checkpoint for meadow-12 through meadow-15 | It belongs to Beyond the Dawn. Maximum stone indices are 3, 4, 5 and 6 respectively. |
| Depths record with stone 0, 1 or 2 | Use that spawn for the matching Depths stage. |
| Depths record with stone 3 | This is a permanent seal. Replay starts at the entrance. |
| Dawn record with a positive cycle | That Dawn stage has a witnessed clear. A positive stone can describe its next replay. |
| No route-specific evidence of a clear | Display Open if accessible, otherwise Locked. Leave the completion mark off. |

Both arrays have four ordered slots, indexed by rank minus 12. [Depths](../../src/game/expedition.ts) retains `stone` and `flower`. [Dawn](../../src/game/dawnProgress.ts) adds `cycle`, a nonnegative integer that orders clears relative to checkpoints. A clear advances the cycle and resets only that route's stone. Repeated clear notifications with no new checkpoint are idempotent. Two devices can clear the same cycle, so it cannot be used as a play count. A clear requires access to the following rank, including 16 after either finale.

Before replacing the classic checkpoint, a Dawn write takes the greater of each slot's stone and the matching classic stone. This imports exact rollback progress. Recording an earlier journey keeps the later classic checkpoint. During a conflict, the newer cycle wins and equal cycles choose the greater stone. A stale classic checkpoint loses to a newer witnessed clear. Depths retains each slot's maximum stamp and the union of its discoveries. Its existing seal representation does not persist intermediate replay stones after completion.

If a rollback client replaces one Dawn checkpoint with another, the Worker saves the previous stone in its own slot. The new checkpoint remains available in the classic field. A later write that clears that field does not increase any completion cycle. The Worker can preserve only progress it receives. An old browser can still overwrite an unsent stone locally before any save reaches the server.

## One garden inventory

Each of the eight expansion flowers can appear on its own route. Two flowers sharing a rank yield one plantable `meadow-N` inventory key. A positive discovery flag must have that key. If a full historical record contains the key without a corresponding Depths discovery, the Dawn pickup is recoverable. With a Depths discovery and no Dawn witness, the Dawn pickup remains unknown. Collecting that variant again can establish its mark without paying out another item.

A fifteen-gate client can see a flower ID while its source is hidden. When merging against a known Depths pickup, that projected ID alone cannot establish a second pickup. An explicit Dawn flag or a full HD track showing the flower was earned outside Depths can. Rank and awakened sites are monotone. Planting uses the existing timestamp comparison, including intentional empty layouts. Older clients cannot move an unseen occupant by planting over its spot.

A signed-in classic cache with neither track puts its existing expansion keys in a local `projectedFlowers` list bound to the player. Until the first complete read, the garden retains all keys and the map leaves unconfirmed route discoveries blank. New pickups count immediately. A queued checkpoint persists that list beside the classic data, including across offline reloads. The browser requests the full document before sending the queue, merges the verified discoveries and removes the list. It never sends the list to D1. An older HD client that adds a Depths bloom to a pre-existing Dawn key also keeps both discoveries, since the Worker can inspect the previous full document.

## Browser and Worker

| Client headers | Visible response |
| --- | --- |
| No recognized `X-Elowisp-Catalog` | The legacy three routes and four planting sites |
| Catalog 7, gate count absent or 7–14 | The requested catalog, default seven |
| Catalog 7, `X-Elowisp-Gates` 15 | All classic keys |
| Full catalog plus `X-Elowisp-Depths` 1 | Classic keys and optional Depths track |
| Those headers plus `X-Elowisp-Dawn` 1 | Both tracks when present |

The [Worker](../../worker/index.ts) validates writes against the caller's view, restores hidden data and validates the reconstructed record before a revision-guarded update. A stale request returns 409 with the caller's current projection. The [browser queue](../../src/net/saves.ts) reconciles discrete snapshots, keeps pending writes on disk and checks for an already-committed retry. Recovery first drains pending saves, then clears the prior player's in-memory tracks before applying the recovered record.

The `elowisp.v2` cache retains classic `data`. Its siblings carry `expedition`, `expeditionOwner` and `dawnHistory` with owner and slots. A mismatched owner prevents carrying a tagged track across accounts after rollback. Untagged expedition arrays remain readable for compatibility. Keep the cache private because it contains credentials. The importer leaves `elowisp.v1` intact and checks same-player queued imports. Incompatible records block overwriting. Audio, controls, graphics and accessibility preferences remain in `elowisp.settings.v1`.
