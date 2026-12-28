# Free plan release checks

Run in a fresh checkout of a trusted revision. Use Node 22.24 or current 24 with the checked-in lockfile. The synthetic probe uses Node's built-in TypeScript support, synchronous module hooks and experimental SQLite. The size check uses the same local esbuild package and options as the existing isolated API harness. Nothing here contacts an account or needs production credentials.

```bash
node studio/compliance/tests.mjs
node studio/compliance/benchmark.mjs
out="$(mktemp -d)"
start=$(date +%s%3N)
npm run build && STUDIO_BUILD_MS=$(($(date +%s%3N)-start)) node studio/compliance/check.mjs "$out"
cat "$out/compliance.md"
node scripts/local-api.mjs
node scripts/hd-download.mjs
```

The last two commands require the locked development dependencies and the last one also needs Playwright Chromium. The CLI writes private `compliance.json` and `compliance.md` files in a clean absolute output directory. Exit 1 blocks review for release. Exit 2 signals an input or output error. If local build timing is absent the report warns about the missing dimensions. Optional argument two is a workload JSON file with nonnegative integer overrides, for example `{"returningSessions":800,"buildsPerMonth":12}`. Never include identities, credentials or save contents.

## Limits reviewed 2026-12-28

- [Worker limits](https://developers.cloudflare.com/workers/platform/limits/) and [pricing](https://developers.cloudflare.com/workers/platform/pricing/) specify 100,000 requests per day, 10 ms CPU, 128 MB per isolate, 50 external and 1,000 internal subrequests per invocation, six concurrent outgoing connections and one second startup. The current Worker size limit is 64 MiB uncompressed. The local ESM bundle estimates uploaded script size without invoking deployment tools.
- [Static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) and [limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets) allow 20,000 files of up to 25 MiB each per version. The approved configuration forces only `/api/*` through the Worker. Matching game resources can be served directly at no request charge. Unmatched resources may invoke the Worker. Keep this routing. Static requests needing Worker execution could receive 429 after quota exhaustion.
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) and [pricing](https://developers.cloudflare.com/d1/platform/pricing/) specify 5 million reads and 100,000 writes per day in rows, 500 MB per database, 5 GB storage and ten databases per account. A batch counts as one of up to 1,000 queries per invocation.
- [Builds](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/) allow 3,000 build minutes per month, one concurrent build and 20 minutes per build. Local build wall time omits Cloudflare setup and publication. The estimate adds 120 seconds per build by default.

## Evidence and bounds

The stricter game budgets are under 25,000,000 bytes per file and under 5,000,000 bytes for the whole distribution. Use the complete distribution as an upper budget for a single copy of each file. Per-file gzip is a compression estimate. The separate cold-load probe measures actual response bodies and transfer in local Chromium with off-origin and API requests blocked. Run it on each production build. Static checks scan literal network origins, imports and transports, inventory distribution files, block special files and require exact digests for the approved configuration, manifest, lockfile and initial schema at b06bda4. Review intentional changes before updating digests. Computed or obfuscated URLs and unvisited behaviours require separate review. Treat the validator as a check for regressions. Run only trusted source on the studio.

The SQL probe executes the actual Worker module with an in-memory adapter and synthetic tokens that never leave the process. It times serial requests after warmup and tests mixed authenticated reads, full saves, stale revisions and a 503 caused by an injected D1 exception. The sampled Node process CPU includes SQLite, Web Crypto and runtime overhead. A local per-route P95 above 10 ms blocks for investigation. Local heap, query plans, database pages, CPU tails and call counts cannot establish workerd memory, CPU or account row usage. Keep the independent Miniflare checks. The existing token-to-save join, recovery hash and expiry cleanup use indexes. No schema change is proposed.

The model in [budget.mjs](budget.mjs) reserves a quarter of daily shared requests and rows and monthly build minutes, one database and 250 MB of storage. These are illustrative ceilings. Adjust downward for the actual shared account. Each returning session and recovery contributes a GET. New players use one transactional creation. Each session has six saves by default. Extra PUTs model conflicts and reconnects. Other Worker traffic models misses unrelated to D1. The following conservative allowances include index work and up to sixteen expiry deletions per recovery.

| Request | Estimated rows read | Estimated rows written |
| --- | ---: | ---: |
| Create | 8 | 7 |
| Recover | 80 | 56 |
| GET | 4 | 0 |
| PUT including possible race | 10 | 1 |

The storage projection starts at an illustrative 10 MB. It adds 4,096 bytes per new profile and 1,024 per recovery for 30 days. PUT replaces one record. Page growth, retained tokens, outages, abuse, other applications and traffic bursts can materially change the estimates. There is no unlimited capacity guarantee. The owner must confirm the Free subscription, shared headroom, real build time, CPU, errors, database storage and row consumption in the dashboard before release. If a budget fails, reduce demand, revise the design or hold release.
