# Private CPU service

The [unit](elowisp-studio.service) runs the queue on a Linux development host. GitHub Actions remains independent. The game has no dependency on this process. No port, public runner, cloud credential or production database is needed. The service is optional. Only a host administrator should install it.

## Prepare a reviewed release

Use a separate unprivileged staging account on a compatible Linux host with authorized package access. Use the same architecture, system libraries and Node installation as the CPU machine. These instructions assume a fresh staging directory, a verified Node 22.24.x or 24.x distribution in `$STAGE/node` and Python 3.8+ with SQLite. Use a vendor-supported build of the browser and OS. Check the browser's required shared libraries on the actual CPU machine. Do not change host security policies to get a browser running.

1. Choose a full 40-character commit ID after reviewing its diff, build scripts, test fixtures and dependency changes. Set `REVIEWED_SHA` to that exact ID. The revision must descend from the baseline in `studio/core/store.py`. A public pull request by itself grants no trust.
2. Place the verified Node distribution in `$STAGE/node`. Check [Node release signatures and hashes](https://github.com/nodejs/node#verifying-binaries) before extraction. No path in the installed distribution can depend on an operator's home directory.
3. Prepare the checkout and caches as the staging user. Run in Bash with a clean environment and no package tokens or private npm configuration.

```bash
set -eu
umask 077
: "${STAGE:?Set to the absolute private staging directory}"
: "${REVIEWED_SHA:?Set to the reviewed commit}"
export PATH="$STAGE/node/bin:/usr/bin:/bin"
export ELOWISP_HOME="$STAGE/state"
export WRANGLER_SEND_METRICS=false
git clone --no-checkout https://github.com/Arasherr1/Elowisp.git "$STAGE/repo"
cd "$STAGE/repo"
git fsck --full
git checkout --detach "$REVIEWED_SHA"
test "$(git rev-parse HEAD)" = "$REVIEWED_SHA"
node --version
npm --version
python3 -I studio/studio.py trust "$REVIEWED_SHA"
python3 -I studio/studio.py prepare --rev "$REVIEWED_SHA"
```

Use a complete, self-contained clone with a regular `.git` directory and no credentials, local hooks, alternate object storage or untracked secrets. Do not transfer a staging user's home directory or the staging queue. Verify the approved lockfile and package integrity, the [locked Playwright browser revision](https://playwright.dev/docs/browsers) and both Three.js files pinned in `studio/graphics/scene.mjs`. Recheck file digests through an independent trusted manifest after any transfer. Prepare all required lockfiles if the comparison baseline and candidate differ. On an offline host without a matching cache, queue only jobs whose prerequisites are available.

## Install on the CPU host

Start from an administrator-controlled, checked staging area. Use a fresh destination. If the account, unit or installation path exists, inspect it and follow the upgrade procedure below. The host needs systemd as the system manager, Linux namespaces, cgroup controllers, Git, Python with SQLite, libseccomp.so.2 and compatible Chromium libraries. Validate the template before installation. The unit targets systemd 245 and later. These checks do not start a service.

```bash
cd "$STAGE/repo"
python3 -I -B studio/service/test_preflight.py -v
systemd-analyze verify "$PWD/studio/service/elowisp-studio.service"
```

The following commands require administrator rights to create a dedicated account, protect the code and install the system unit. Keep the service account out of sudo, container, device and shared login groups. The private state path must be reserved exclusively for this installation. Run these steps from the host, never from a job.

```bash
app=/opt/elowisp-studio
state=/var/lib/elowisp-studio
sudo useradd --system --user-group --home-dir "$state" --no-create-home --shell /usr/sbin/nologin elowisp-studio
sudo install -d -o root -g elowisp-studio -m 0750 "$app"
sudo cp -a --no-preserve=ownership "$STAGE/repo" "$STAGE/node" "$app/"
sudo chgrp -R elowisp-studio "$app/repo" "$app/node"
sudo chmod -R u=rwX,g=rX,o= "$app/repo" "$app/node"
sudo install -d -o elowisp-studio -g elowisp-studio -m 0700 "$state" "$state/cache" "$state/cache/npm"
sudo cp -a --no-preserve=ownership "$STAGE/state/cache/npm/_cacache" "$state/cache/npm/"
sudo cp -a --no-preserve=ownership "$STAGE/state/cache/chromium" "$STAGE/state/cache/three" "$state/cache/"
sudo chown -R elowisp-studio:elowisp-studio "$state/cache"
sudo chmod -R u=rwX,go= "$state/cache"
sudo install -o root -g root -m 0644 "$app/repo/studio/service/elowisp-studio.service" /etc/systemd/system/
sudo systemctl daemon-reload
```

Use the command function below in the administrator's shell to access the private queue as its owner. It clears the caller's environment. Keep this ability with trusted operators. Anyone who can approve a commit and queue a build can authorize code execution under the service identity. Use the system service for execution. Running `run` or `serve` directly from a shell bypasses the systemd boundary.

```bash
elowisp_queue() (
    cd /
    sudo -u elowisp-studio /usr/bin/env -i \
        HOME=/var/lib/elowisp-studio ELOWISP_HOME=/var/lib/elowisp-studio \
        PATH=/opt/elowisp-studio/node/bin:/usr/bin:/bin LC_ALL=C.UTF-8 \
        /usr/bin/python3 -I -B /opt/elowisp-studio/repo/studio/studio.py "$@"
)
elowisp_queue status
elowisp_queue trust 9c52a28586f31c0c7f93af96930ad8ec6bf6ebd5
elowisp_queue trust "$REVIEWED_SHA"
sudo systemctl enable --now elowisp-studio.service
sudo systemctl is-active elowisp-studio.service
sudo systemctl show elowisp-studio.service -p CPUQuotaPerSecUSec -p MemoryMax -p TasksMax -p ControlGroup
job=$(elowisp_queue create validate --rev "$REVIEWED_SHA")
elowisp_queue show "$job"
elowisp_queue logs "$job"
```

Approve the baseline above only after reviewing it. The CLI also accepts an explicit trusted `--base`. After the job ends, inspect its state and checks before using `elowisp_queue verify "$job"`. A valid checksum establishes artifact integrity. It cannot turn a failed job into a passed check. For a service startup failure inspect `sudo journalctl -u elowisp-studio.service -n 50 --no-pager` privately. Check privileges, filesystem ownership, namespace support and runtime availability. Stop a restart loop with `sudo systemctl stop elowisp-studio.service` before troubleshooting.

## Isolation and resource limits

- [systemd execution controls](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html) give the service private loopback networking, a private temporary area, an empty /run, a read-only system tree and one writable state directory. The preflight checks the account, groups, effective namespace interfaces, privileges, root-owned code paths and runtime. It exits on unexpected conditions. Browser probes and synthetic API tests use loopback within the service. They do not need an inbound firewall rule.
- The [resource controls](https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html) request a six-CPU aggregate quota, 11 GiB maximum and 512 tasks for this host class. Confirm actual enforcement on the host. For cgroup v1 inspect the unit's cpu.cfs_quota_us, cpu.cfs_period_us, memory.limit_in_bytes and pids.max files in the respective controller mounts. For v2 inspect cpu.max, memory.max and pids.max. The CLI's status command can report its caller's limits when invoked outside the unit. Use an in-service metrics job for comparison.
- A per-job process group, file limits and sampled CPU, RSS and disk controls supplement service-wide limits. Sampling can miss transient spikes. Keep free space for caches and backups and monitor it separately. Jobs share a Unix identity and state. Run only trusted, reviewed inputs. The control process has no reason to possess any deployment or player secret. No Docker socket, shell listener, GitHub runner or credential forwarding is configured.
- The service cannot fetch updates. For an upgrade, stop new submissions, let active jobs finish, stop the unit and take a backup. Stage a new verified full clone separately, retaining the reviewed revisions required by open jobs. Preserve the old installation for rollback. Install the replacement with the same ownership, verify the unit again, approve the new revision and restart. Never point a running service at a developing worktree.

## Back up and recover

For a consistent recovery set, pause submissions and wait for active jobs to finish. Stop the service and run the [SQLite backup](https://sqlite.org/backup.html) command as the queue owner.

```bash
sudo systemctl stop elowisp-studio.service
elowisp_queue backup
```

The CLI prints each backup path and SHA-256 digest. Retain the jobs database and the optional advisor ledger together, along with a separate private copy of the corresponding artifacts, exported reports, trusted configuration, checksums and approved repository revisions. Store the recovery set outside the writable queue directory with restricted permissions. Record the backup time. Do not copy a live SQLite database without its transaction log. Backups and exports need their own retention schedule.

1. Keep the unit stopped and prevent other writers. Validate all checksums before restoring. Quarantine the existing state directory as a whole, including SQLite sidecar files. Preserve it until the replacement passes verification.
2. Restore into a fresh private state directory at the original absolute path with owner `elowisp-studio`, directory mode 0700 and data file mode 0600. Place the verified jobs backup at `state/jobs.sqlite` and the matching advisor backup, if used, at `state/advisors.sqlite`. Restore retained artifacts and configuration. Rebuild caches from the reviewed inputs. Keep AI budgets disabled if the ledger cannot be recovered.
3. Run `elowisp_queue status` and require database health `ok`. Check `elowisp_queue list`, inspect queued work, confirm every referenced Git object remains available and revalidate retained outputs. Use `sudo systemctl start elowisp-studio.service` only after review.
4. The scheduler reconciles interrupted jobs at startup. Inspect the event history. After fixing a missing prerequisite, use `elowisp_queue resume "$job"` for a failed or blocked job. Inspect `elowisp_queue prune --days 30` as a dry run before approving any deletion.

No part of recovery needs a game deployment, a production credential or a change to the player database.
