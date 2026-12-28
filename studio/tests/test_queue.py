"""Linux CLI integration tests on a locally reviewed HEAD with isolated SQLite state.

Use an unprivileged account, Node 22.24 or 24, libseccomp and full Git history.
No npm installation, browser, model, daemon or network required.
"""
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import time
import unittest


REPO = Path(__file__).resolve().parents[2]
CLI = [sys.executable, '-I', '-B', str(REPO / 'studio/studio.py')]


class QueueTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rev = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=REPO, text=True).strip()

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.home = self.root / 'private'
        # No inherited service settings, auth material, npm options or model keys.
        self.env = dict(PATH=os.environ['PATH'], HOME=str(self.root),
                        ELOWISP_HOME=str(self.home), LC_ALL='C.UTF-8')
        self.cli('trust', self.rev)
        self.db = sqlite3.connect(str(self.home / 'state/jobs.sqlite'), timeout=5)
        self.addCleanup(self.db.close)

    def cli(self, *args, reject=False):
        result = subprocess.run(CLI + list(args), cwd=REPO, env=self.env,
                                capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode != 0, reject, result.stderr)
        return result.stdout.strip()

    def create(self, *flags, kind='worker'):
        job = self.cli('create', kind, '--rev', self.rev, '--base', self.rev, *flags)
        self.assertRegex(job, r'^[0-9a-f]{32}$')
        return job

    def show(self, job):
        return json.loads(self.cli('show', job))

    def test_cpu_tools_cannot_open_sockets_or_read_outside_scope(self):
        # Exercise the actual filter in a short-lived child. No connection is attempted.
        code = """
import sys, socket
sys.path.insert(0,sys.argv[1])
import worker
worker.offline()
try:
    socket.socket()
except PermissionError:
    sys.exit(0)
sys.exit(1)
"""
        subprocess.run([sys.executable,'-I','-B','-c',code,str(REPO/'studio/core')],
                       env=self.env, cwd=self.root, check=True, timeout=5)
        sibling = self.root / 'outside'
        sibling.write_text('fixture')
        subprocess.run(['node','--permission','--allow-fs-read='+str(self.home),
                        '-e', "require('node:assert').throws(()=>require('node:fs').readFileSync(process.argv[1]),"
                        "{code:'ERR_ACCESS_DENIED'})", str(sibling)],
                       env=self.env, cwd=self.root, check=True, timeout=5)

    def test_detached_browser_process_is_sampled_and_stopped(self):
        sys.path.insert(0,str(REPO/'studio/core'))
        try:
            import scheduler
        finally:
            sys.path.pop(0)
        code = """
import subprocess, time
p=subprocess.Popen(['/bin/sleep','20'],start_new_session=True)
print(p.pid,flush=True)
time.sleep(20)
"""
        root = subprocess.Popen([sys.executable,'-I','-c',code],env=self.env,
                                stdout=subprocess.PIPE,start_new_session=True)
        tracked = {}
        try:
            child = int(root.stdout.readline())
            rss,_ = scheduler.sample(root.pid,tracked)
            self.assertIn(child,tracked)
            self.assertNotIn(os.getpid(),tracked)
            self.assertGreater(rss,0)
            scheduler.stop_group(root.pid,tracked)
            root.wait(timeout=3)
            self.assertFalse(scheduler.process(child).get('rss'))
        finally:
            if root.poll() is None:
                scheduler.stop_group(root.pid,tracked)
                root.wait(timeout=3)
            root.stdout.close()

    def test_only_reviewed_revisions_and_bounded_commands(self):
        self.cli('trust', 'HEAD', reject=True)
        self.cli('create', 'worker', '--rev', '0'*40, '--base', self.rev, reject=True)
        self.cli('create', 'shell', '--rev', self.rev, '--base', self.rev, reject=True)
        for option, value in [('--role', 'unknown'), ('--after', 'a'*32),
                              ('--objective', 'secret placeholder'), ('--objective', 'go; unexpected'),
                              ('--tokens', '4097'), ('--requests', '2'), ('--retries', '3'),
                              ('--priority', '101'), ('--timeout', '9999')]:
            with self.subTest(option=option):
                self.cli('create', 'worker', '--rev', self.rev, '--base', self.rev,
                         option, value, reject=True)
        self.assertEqual(json.loads(self.cli('list')), [])

    def test_priority_dependency_evidence_and_private_export(self):
        low = self.create('--priority', '10')
        high = self.create('--priority', '90')
        dependent = self.create('--priority', '100', '--after', low)
        self.assertEqual(json.loads(self.cli('status'))['queueLength'], 3)
        self.cli('run')
        a, b, c = map(self.show, (low, high, dependent))
        self.assertEqual([x['status'] for x in (a, b, c)], ['completed']*3)
        self.assertLess(b['started'], a['started'])
        self.assertLessEqual(a['ended'], c['started'])
        self.assertEqual(c['dependencies'], [low])
        self.assertEqual(c['checks'][-1]['exit'], 0)
        self.assertFalse(Path(c['work']).exists())
        self.assertGreater(c['stats']['peakDiskBytes'], 0)
        self.assertEqual(self.home.stat().st_mode & 0o077, 0)
        self.cli('verify', dependent)
        report = Path(self.cli('export', dependent))
        self.assertEqual(json.loads(report.read_text())['id'], dependent)
        self.assertEqual(report.stat().st_mode & 0o077, 0)
        self.assertTrue(report.with_suffix('.md').is_file())
        evidence = json.loads(self.cli('artifacts', dependent))
        output = Path(evidence['directory']) / evidence['files'][0]['file']
        original = output.read_bytes()
        output.write_bytes(original + b' ')
        self.cli('verify', dependent, reject=True)
        self.cli('export', dependent, reject=True)
        external = self.root / 'unrelated.json'
        external.write_bytes(original)
        output.unlink()
        output.symlink_to(external)
        self.cli('verify', dependent, reject=True)
        self.assertEqual(external.read_bytes(), original)

    def test_queued_cancel_gpu_and_impossible_reservations(self):
        cancelled = self.create()
        dependent = self.create('--after', cancelled)
        gpu = self.create('--require', 'gpu-rendering')
        self.assertEqual(self.cli('cancel', cancelled), 'cancelled')
        self.cli('resume', cancelled, reject=True)
        # Simulate unavailable capacity without actually consuming RAM or disk.
        large = []
        for field in ('ramMiB', 'diskMiB'):
            job = self.create()
            limits = self.show(job)['limits']
            limits[field] = 2**40
            with self.db:
                self.db.execute('UPDATE jobs SET limits=? WHERE id=?', (json.dumps(limits), job))
            large.append(job)
        self.cli('run')
        for job, reason in [(dependent, 'dependency'), (gpu, 'capability'),
                            (large[0], 'resources'), (large[1], 'resources')]:
            row = self.show(job)
            self.assertEqual((row['status'], row['reason'], row['attempt']), ('blocked', reason, 0))
        self.assertEqual(self.cli('resume', gpu), 'queued')

    def check_shutdown(self, command):
        job = self.create('--timeout', '10', kind='metrics')
        proc = subprocess.Popen(CLI + [command], env=self.env, cwd=REPO,
                                stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
        try:
            end = time.monotonic() + 5
            while time.monotonic() < end and proc.poll() is None:
                row = self.db.execute('SELECT status, pid FROM jobs WHERE id=?', (job,)).fetchone()
                if row[0] == 'running':
                    break
                time.sleep(.025)
            else:
                self.fail('Worker did not start')
            self.assertLessEqual(len(os.sched_getaffinity(row[1])), self.show(job)['limits']['cpu'])
            self.cli('run', reject=True)
            if command == 'run':
                self.cli('cancel', job)
            else:
                self.assertEqual(json.loads(self.cli('workers'))['scheduler'], 'active')
                proc.terminate()
            _, stderr = proc.communicate(timeout=10)
            self.assertEqual(proc.returncode, 0, stderr)
            if command == 'run':
                self.assertEqual(self.show(job)['status'], 'cancelled')
            else:
                self.assertEqual(self.show(job)['reason'], 'interrupted')
                self.assertEqual(json.loads(self.cli('workers'))['scheduler'], 'stopped')
            self.assertFalse((self.home / 'workspace' / job).exists())
        finally:
            if proc.poll() is None:
                proc.terminate()
                proc.wait(timeout=10)
            proc.stderr.close()

    def test_running_cancel_and_single_scheduler(self):
        self.check_shutdown('run')

    def test_graceful_service_shutdown(self):
        self.check_shutdown('serve')

    def test_live_resource_caps(self):
        # Exercise enforcement by reducing each reservation below ordinary use.
        # Neither run should reach the multithreaded benchmark or disk phase.
        for key, reason in [('ramMiB', 'RSS limit'), ('diskMiB', 'disk limit')]:
            with self.subTest(key=key):
                job = self.create('--timeout', '3', kind='metrics')
                limits = self.show(job)['limits']
                limits[key] = 1
                with self.db:
                    self.db.execute('UPDATE jobs SET limits=? WHERE id=?', (json.dumps(limits), job))
                self.cli('run')
                row = self.show(job)
                self.assertEqual((row['status'], row['reason']), ('failed', reason))
                self.assertFalse(Path(row['work']).exists())

    def test_timeout_is_enforced(self):
        # The benchmark starts with a four-second single-core sample.
        job = self.create('--timeout', '1', kind='metrics')
        self.cli('run')
        row = self.show(job)
        self.assertEqual((row['status'], row['reason'], row['attempt']), ('failed', 'timeout', 1))
        self.assertFalse(Path(row['work']).exists())
        self.assertEqual(self.cli('resume', job), 'queued')

    def test_restart_recovery_and_retry_ceiling(self):
        retry = self.create('--retries', '1')
        exhausted = self.create()
        # A reboot has left persistent running rows but no corresponding PIDs.
        with self.db:
            self.db.execute("UPDATE jobs SET attempt=1, status='running', pid=NULL")
        old_workspace = self.home / 'workspace' / retry
        old_workspace.mkdir(mode=0o700)
        (old_workspace / 'leftover').write_text('interrupted attempt')
        self.cli('run')
        recovered = self.show(retry)
        self.assertEqual((recovered['status'], recovered['attempt']), ('completed', 2))
        self.assertFalse(old_workspace.exists())
        self.assertIn('Recovered after interruption', self.cli('logs', exhausted))
        failed = self.show(exhausted)
        self.assertEqual((failed['status'], failed['reason'], failed['attempt']),
                         ('failed', 'interrupted', 1))

    def test_backup_integrity_retention_and_unrelated_paths(self):
        old = self.create()
        recent = self.create()
        self.cli('run')
        self.cli('backup')
        snapshot, = (self.home / 'backups').glob('jobs-*.sqlite')
        copy = sqlite3.connect(str(snapshot))
        self.addCleanup(copy.close)
        self.assertEqual(copy.execute('PRAGMA integrity_check').fetchone()[0], 'ok')
        self.assertEqual(copy.execute('SELECT count(*) FROM jobs').fetchone()[0], 2)
        unrelated = self.home / 'artifacts' / ('a'*32)
        unrelated.mkdir(mode=0o700)
        with self.db:
            self.db.execute('UPDATE jobs SET ended=? WHERE id=?', (time.time()-40*86400, old))
        self.assertIn(old, self.cli('prune'))
        self.cli('verify', old)
        self.cli('prune', '--apply')
        self.assertFalse((self.home / 'artifacts' / old).exists())
        self.assertTrue(unrelated.exists())
        self.cli('verify', old, reject=True)
        self.cli('verify', recent)
        self.assertIsNotNone(copy.execute('SELECT artifacts FROM jobs WHERE id=?', (old,)).fetchone()[0])

    def test_role_can_launch_one_preapproved_task_only(self):
        plan = self.create('--role', 'procedural', '--follow', 'generate', kind='plan')
        skipped = self.create('--role', 'procedural', '--follow', 'worker', kind='plan')
        self.cli('run')
        self.cli('run')
        jobs = json.loads(self.cli('list'))
        children = [self.show(x['id']) for x in jobs if x['kind'] != 'plan']
        self.assertEqual(len(children), 1)
        self.assertEqual(children[0]['dependencies'], [plan])
        self.assertEqual(children[0]['kind'], 'generate')
        self.assertEqual(children[0]['budget'], {'requests': 0, 'tokens': 0})
        self.assertEqual(children[0]['status'], 'awaiting review')
        self.assertIn('No authorized follow-up', self.cli('logs', skipped))
        self.cli('create','worker','--rev',self.rev,'--base',self.rev,'--follow','worker',reject=True)

    def test_linked_state_and_ancestors_are_refused(self):
        target = self.root / 'not-a-database'
        target.touch()
        (self.home/'state/scheduler.lock').symlink_to(target)
        self.cli('status', reject=True)
        (self.home/'state/scheduler.lock').unlink()
        external = self.root/'outside'
        external.mkdir()
        (self.root/'alias').symlink_to(external, target_is_directory=True)
        self.env['ELOWISP_HOME'] = str(self.root/'alias'/'nested')
        self.cli('status',reject=True)
        self.assertFalse((external/'nested').exists())

    def test_unsafe_storage_root_rejected(self):
        other = self.root / 'external'
        other.mkdir(mode=0o700)
        symlink = self.root / 'linked'
        symlink.symlink_to(other, target_is_directory=True)
        self.env['ELOWISP_HOME'] = str(symlink)
        self.cli('status', reject=True)
        self.assertEqual(list(other.iterdir()), [])


if __name__ == '__main__':
    unittest.main()
