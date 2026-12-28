"""Private host inventory and bounded local benchmark. No sockets or credentials."""
import concurrent.futures
import json
import os
from pathlib import Path
import platform
import resource
import shutil
import stat
import subprocess
import tempfile
import time
import zlib


def read(path):
    try:
        return Path(path).read_text().strip()
    except OSError:
        return None


def command(*args):
    try:
        return subprocess.check_output(args, timeout=3, stderr=subprocess.DEVNULL,
                                       universal_newlines=True).strip()
    except (OSError, subprocess.SubprocessError):
        return None


def memory():
    return {k: int(v.split()[0]) // 1024 for k, v in
            (line.split(':', 1) for line in read('/proc/meminfo').splitlines())
            if k in ('MemTotal', 'MemAvailable', 'SwapTotal', 'SwapFree')}


def quotas():
    cpus = len(os.sched_getaffinity(0))
    ram = memory()['MemTotal']
    groups = {c: p.lstrip('/') for _, names, p in
              (s.split(':', 2) for s in read('/proc/self/cgroup').splitlines())
              for c in names.split(',')}
    for controller in ('', 'cpu', 'memory'):
        if controller not in groups:
            continue
        root = Path('/sys/fs/cgroup') / controller
        current = root / groups[controller]
        while current == root or root in current.parents:
            cpu = read(current / 'cpu.max')
            if cpu:
                amount, period = cpu.split()
            else:
                amount, period = read(current / 'cpu.cfs_quota_us'), read(current / 'cpu.cfs_period_us')
            if amount and period and amount.isdigit():
                cpus = min(cpus, max(1, int(amount) // int(period)))
            limit = read(current / 'memory.max') or read(current / 'memory.limit_in_bytes')
            if limit and limit.isdigit():
                ram = min(ram, int(limit) // (1024*1024))
            current = current.parent
    return cpus, ram


def inventory(out):
    cpu = dict(line.split(':', 1) for line in command('lscpu').splitlines() if ':' in line)
    ssh = Path.home() / '.ssh'
    tools = ['node', 'npm', 'git', 'python3', 'gh', 'codex', 'docker', 'podman',
             'bwrap', 'blender', 'chromium', 'ffmpeg', 'game-dev']
    services = command('systemctl','list-units','--state=running','--type=service',
                       '--no-legend','--plain')
    return {
        'utc':time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'os':platform.platform(), 'release':next((s for s in read('/etc/os-release').splitlines()
                                                  if s.startswith('PRETTY_NAME=')), None),
        'cpu':{k:v.strip() for k,v in cpu.items() if k in (
            'Model name','Architecture','CPU(s)','Hypervisor vendor','Virtualization type','Flags')},
        'effective_cpu_ramMiB':quotas(), 'memoryMiB':memory(),
        'load_1_5_15':os.getloadavg(), 'diskBytes':shutil.disk_usage(out)._asdict(),
        'temporaryBytesFree':shutil.disk_usage(tempfile.gettempdir()).free,
        'filesystem':command('stat','-f','-c','%T',str(out)),
        'visible_gpu_devices':[p.name for pattern in ('dri/render*','nvidia[0-9]*')
                               for p in Path('/dev').glob(pattern)],
        'temperatures_milliC':[read(p) for p in Path('/sys/class/thermal').glob('thermal_zone*/temp')],
        'throttling':read('/sys/fs/cgroup/cpu/user.slice/cpu.stat') or read('/sys/fs/cgroup/cpu.stat'),
        'network':{d.name:{k:read(d/k) for k in ('operstate','mtu','speed')}
                   for d in Path('/sys/class/net').glob('*')},
        'namespace_interfaces':[s.split(':')[0].strip() for s in read('/proc/net/dev').splitlines()[2:]],
        'sshDirectoryMode':oct(stat.S_IMODE(ssh.stat().st_mode)) if ssh.is_dir() else None,
        'firewall':command('ufw','status') and 'status readable, rules withheld' or 'unverified',
        'runningServices':[s.split()[0] for s in services.splitlines()] if services else None,
        'visibleProcessNames':sorted(set((command('ps','-eo','comm=') or '').splitlines())),
        'toolVersions':{k:(command(k,'--version') or 'installed').splitlines()[0] if shutil.which(k)
                        else None for k in tools},
    }


def compress(seconds):
    # Fixed repeating byte pattern and compression level for comparable runs.
    data = bytes(range(256))*4096
    end = time.monotonic()+seconds
    n = 0
    while time.monotonic() < end:
        zlib.compress(data, 6)
        n += 1
    return n


def benchmark(folder, seconds=4):
    result = {'workload':'zlib level 6, 1 MiB repeating 0..255', 'zlib':zlib.ZLIB_RUNTIME_VERSION}
    for name,n,duration in [('single',1,seconds),('parallel',min(4,quotas()[0]),seconds),
                            ('sustained',min(4,quotas()[0]),seconds*5)]:
        start = time.monotonic()
        with concurrent.futures.ProcessPoolExecutor(n) as pool:
            size = sum(pool.map(compress,[duration]*n))
        wall = time.monotonic()-start
        result[name] = dict(workers=n, seconds=wall, MiBperSecond=size/wall)
    if shutil.disk_usage(folder).free < 256*1024**2:
        raise OSError('insufficient scratch space')
    data = os.urandom(2**20)
    with tempfile.TemporaryFile(dir=folder) as disk:
        t = time.monotonic()
        for _ in range(64):
            disk.write(data)
        disk.flush()
        os.fsync(disk.fileno())
        result['write64MiBfsyncMiBps'] = 64/(time.monotonic()-t)
        disk.seek(0)
        t = time.monotonic()
        for _ in range(64):
            if disk.read(len(data)) != data:
                raise IOError('scratch mismatch')
        result['cachedReadVerifyMiBps'] = 64/(time.monotonic()-t)
    result['maxChildRSSKiB'] = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
    return result


if __name__ == '__main__':
    import sys
    folder = Path(sys.argv[1])
    folder.mkdir(mode=0o700,parents=True,exist_ok=True)
    data = {'before':inventory(folder)}
    if '--benchmark' in sys.argv:
        data['benchmark'] = benchmark(folder)
        data['after'] = inventory(folder)
    (folder/'host.json').write_text(json.dumps(data,indent=2)+'\n')
