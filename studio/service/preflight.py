"""Refuse to start the optional system service without its isolation boundary."""
import ctypes
import os
from pathlib import Path
import pwd
import stat
import subprocess
import sys


def require(condition, reason):
    if not condition:
        raise SystemExit('Studio preflight: ' + reason)


def check():
    uid = os.getuid()
    account = pwd.getpwuid(uid)
    require(uid != 0 and account.pw_name == 'elowisp-studio', 'expected a dedicated user')
    require(set(os.getgroups()) <= {account.pw_gid}, 'unexpected supplementary group')
    status = dict(line.split(':', 1) for line in Path('/proc/self/status').read_text().splitlines())
    require(int(status['NoNewPrivs']) == 1 and int(status['CapBnd'], 16) == 0,
            'check service privileges')
    interfaces = {s.split(':')[0].strip() for s in Path('/proc/net/dev').read_text().splitlines()[2:]}
    require(interfaces == {'lo'}, 'private loopback namespace required')
    require(not any(Path('/run').iterdir()), 'expected private empty /run')
    root = Path('/var/lib/elowisp-studio')
    require(os.environ.get('ELOWISP_HOME') == str(root) and root.resolve() == root
            and root.is_dir() and root.stat().st_uid == uid
            and stat.S_IMODE(root.stat().st_mode) == 0o700, 'invalid private state directory')
    repo = Path('/opt/elowisp-studio/repo')
    node = repo.parent / 'node/bin/node'
    require(Path.cwd() == repo and (repo/'.git').is_dir(), 'expected an installed Git clone')
    for item in (repo.parent, repo, repo/'.git', repo/'studio/studio.py', node):
        require(item.resolve() == item and item.stat().st_uid == 0 and not os.access(item, os.W_OK),
                'expected read-only root-owned checkout and runtime')
    ctypes.CDLL('libseccomp.so.2')
    version = subprocess.check_output([str(node), '-p', 'process.versions.node'], text=True, timeout=5)
    major, minor, _ = map(int, version.strip().split('.'))
    require(major == 24 or (major == 22 and minor >= 24), 'use reviewed Node 22.24+ or 24.x')


if __name__ == '__main__':
    try:
        check()
    except (OSError, KeyError, ValueError, subprocess.SubprocessError) as error:
        sys.exit('Studio preflight failed: ' + type(error).__name__)
