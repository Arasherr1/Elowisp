# Elowisp private CPU studio

ELOWISP-STUDIO-INFRA-001 · Development tools only. Read [the repository rules](../AGENTS.md) and [the integration audit](AUDIT.md) before operating the queue. The existing game build uses committed TypeScript and static resources. Players use the existing Cloudflare assets, API and D1. No queue, Python interpreter, browser automation, model, second origin or new binding participates in serving the game.

## Workstation and service

Use a private, unprivileged Linux environment with Git and a full reviewed clone, Python 3.8+ with SQLite, libseccomp.so.2 and Node 22.24 or 24. Use stable absolute paths and a PATH containing only trusted tools. Use an isolated development account with no credentials, elevated groups or container sockets. No command in this guide needs root. The [system service guide](service/README.md) separately covers administrator installation of the dedicated account, read-only application tree, private network, cgroup limits, restart policy and recovery. Do not expose a runner to pull requests. The CLI has no network listener.

Start at the repository root in Bash. Review the code, scripts, lockfile, both revisions and any changes before the trust commands. Use a fresh private directory outside the clone. The default is `$HOME/elowisp-studio`. Do not start a second scheduler on a service-managed queue.

```bash
umask 077
export ELOWISP_HOME="$HOME/elowisp-studio"
export WRANGLER_SEND_METRICS=false
studio_queue() { python3 -I -B studio/studio.py "$@"; }
git fsck --full
git status --short
rev=$(git rev-parse HEAD)
base=fd216680ffcac1cec7b05dcfab2dcc3bb14ac87f
git diff --stat "$base" "$rev"
studio_queue status
studio_queue trust "$base"
studio_queue trust "$rev"
plan=$(studio_queue create plan --role procedural --follow generate --base "$base" --rev "$rev")
check=$(studio_queue create validate --priority 60 --after "$plan" --base "$base" --rev "$rev")
studio_queue run
studio_queue list
studio_queue logs "$plan"
studio_queue show "$check"
studio_queue verify "$check"
studio_queue export "$check"
```

`trust` records a full local commit. The sole historical exception, fd21668, is comparison-only. It is the pre-integration grotto from PR #30. Other approved revisions must descend from 9c52a28. Every job checks both commits. If omitting `--base`, first review and trust the default `9c52a28586f31c0c7f93af96930ad8ec6bf6ebd5`. For a single-revision job, `--base "$rev"` works as well. A trusted commit authorizes executing its tools. Do not trust unreviewed content or give the operator's Git credentials to the scheduler.

`run` drains runnable jobs. For continuous operation run `studio_queue serve` in the foreground or use the service. When it is active, omit `run`. A successful scheduler exit only describes queue operation. Read each job's state and check list. `completed` and `awaiting review` mean the assigned commands finished. The latter requires inspection. Neither authorizes publication.

## Tool catalog

| Kind | Work and additional inputs |
| --- | --- |
| metrics | Local inventory, 1 and up to 4 compression workers, 20 s sustained test, bounded 64 MiB disk write and cached verification |
| plan | [Twelve scoped specialists](core/ADVISOR.md), deterministic inventory, optional pinned offline inference, optional one-step delegation |
| generate | [Seeded mesh, pigments and preview sheets](graphics/README.md), two generations with exact manifest comparison, isolated TS candidate |
| world | [Stage editor inputs](qa/README.md#stage-authoring), Caverns traversal and clearance analysis, plan SVG |
| worker | Actual API handlers on synthetic in-memory SQLite, quota scenarios, query plans and local CPU samples |
| validate | Stage, gameplay, network failure, graphics and budget tests plus the synthetic Worker workload |
| scene | Two reviewed Three.js scenes with storage, construction and disposal checks. Needs verified cache/three |
| study | Generation, validation, scene comparison and a scoped review diff. Needs cache/three |
| develop | Offline install, typecheck, Vitest, timed game build, isolated API, [Free checks](compliance/README.md), review diff |
| compliance | Offline install, timed production build, Free and production independence checks |
| compare | Two builds, Free checks, cold transfer and [matched browser views](qa/README.md) |
| soak | Build and budgets, repeated performance tours, Depths, chapter 11, touch, rotation, settings and map scripts |
| pilot | Study plus two builds, game tests, isolated API, budgets, transfer, paired captures and buffer audit |

For the last five kinds, stage the locked npm cache on a separate network-enabled builder as described in the service guide. On that builder only, after trust, use `studio_queue prepare --rev "$rev"`. The command checks the two manifest hashes and package sources, installs with lifecycle scripts disabled and stages Three and the locked Playwright Chromium headless shell. Verify the transferred cache independently. Browser jobs need compatible OS libraries. Do not connect a restricted worker to the internet to resolve missing files. For CPU studies alone, supply the matching Three module pair and module package metadata as described in the graphics guide. Never copy a token or .npmrc.

```bash
bench=$(studio_queue create metrics --rev "$rev" --base "$rev")
study=$(studio_queue create study --rev "$rev" --base "$base" --after "$bench" --retries 1)
studio_queue run
studio_queue workers
studio_queue artifacts "$study"
studio_queue verify "$study"
studio_queue export "$study"
# After staging all caches, select a job kind appropriate to the review.
job=$(studio_queue create pilot --rev "$rev" --base "$base" --timeout 3600)
studio_queue run
studio_queue show "$job"
studio_queue logs "$job"
```

Replace `pilot` with `develop`, `compare`, `compliance` or `soak` and omit the timeout for class defaults. The game development worker checks scoped changes. The generator alone can replace its marked TS file inside the isolated snapshot. To adopt a new version, inspect the candidate and follow the graphics guide on a feature branch. A study fails if regeneration differs from the committed module. No worker edits the live developer checkout or pushes commits. Role advice does not grant general code editing.

## Scheduling, evidence and recovery

- `core/store.py` declares per-class caps and capabilities. Higher priority (0–100) comes first, then submission time. Use repeated `--after ID` for dependencies. A blocked or failed prerequisite blocks its dependents. Heavy jobs run alone. At most two lighter jobs run on separate CPU sets. The scheduler accounts for effective CPU and RAM, available memory, free disk and reservations. It leaves one core where possible, up to 3 GiB RAM and 1 GiB disk at admission. GPU requests such as `--require gpu-rendering` stay blocked until an isolated implementation with that capability exists.
- Affinity, process CPU and file limits supplement sampled wall time, process tree memory and disk thresholds. Detached browser descendants are tracked by PID and kernel start time. Summed RSS can count shared pages more than once. Sampling can miss short spikes or short-lived processes. Use the service's OS limits for an additional boundary. CPU tasks deny socket creation. Restricted Node tools receive explicit filesystem scopes. Builds and browsers need loopback and rely on the enclosing private network. Trusted jobs share the service identity.
- Workflow state, trust and event logs live in `state/jobs.sqlite`. Optional model reservations live in `state/advisors.sqlite`. The scheduler takes an exclusive lock, reconciles stale jobs on restart and retries within `--retries` (0–2). Retry repeats a fixed action. Use `studio_queue cancel "$job"` for pending or active work. After diagnosing and correcting a blocked or failed job use `studio_queue resume "$job"`. A cancelled job requires a new submission. TERM or Ctrl-C requests a controlled stop.
- `workspace/ID/attempt` holds private Git blob snapshots and scratch. `artifacts/ID/attempt` contains generated sources, optimized files, previews, tests and checksums registered in the database. Only allowlisted types, up to 64 MiB per file and 2,500 files per job, qualify. Terminal cleanup removes scratch. Verify before export to `reports/`. Inspect `checks.json`, job events, artifact manifests and the before/after PNGs. Failed checks are never waived by a valid checksum.
- The artifact admission ceiling is 16 GiB. Run `studio_queue prune --days 30` to preview cleanup. Add `--apply` only after review. Pending reviews, configuration, tool caches, exports and backups are preserved. Manage those separately. Use `studio_queue backup` and follow the [recovery procedure](service/README.md#back-up-and-recover). Stop and investigate a non-ok database health result, mismatched digest, unexpected endpoint or locked service. Never remove lock or journal files from a running service.

## Reproduction and change review

```bash
python3 -I -B -m unittest discover -s studio/tests -v
python3 -I -B studio/service/test_preflight.py -v
node --test studio/qa/*.spec-node.mjs studio/graphics/*.spec-node.mjs studio/compliance/tests.mjs
git diff --check
```

Use a separate developer checkout to fetch current main, record the base ID and start a new branch. Review the full diff and run the repository checks including `npm run typecheck`, `npm test` and `npm run build` on the locked installation. Use a draft PR with revision IDs, checks, before/after evidence and limitations. Only the owner merges. The GitHub workflow uses ephemeral hosted runners with read access and seven-day artifacts. Only the named internal push runs the full pilot. No production service or database operation is part of review.

The 2026-12-28 host audit observed eight x86-64 vCPUs, 15.62 GiB RAM, no swap, about 96.7 GiB of storage and no visible GPU. Under a four-core reservation, zlib processed 113.34 MiB/s on one worker and 451.71 MiB/s sustained across four. A 64 MiB write with fsync reached 215.93 MiB/s. Run metrics again on the intended service account. These are development measurements. The [integrated browser comparison](https://github.com/Arasherr1/Elowisp/actions/runs/52388380765) found 3,150 extra visible triangles and unchanged draw counts at High, with 6,263 extra cold transfer bytes. Investigate software timing variation on physical devices. Verify actual Free plan status and shared usage in the owner's dashboard.
