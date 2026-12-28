"""One local scheduler. Jobs have separate process groups and revision snapshots."""
import fcntl
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import time

import audit
import store

MIB=1024**2
TICKS=os.sysconf('SC_CLK_TCK')


def process(pid):
    try:
        fields=Path('/proc',str(pid),'stat').read_text().rsplit(')',1)[1].split()
        return dict(group=int(fields[2]),birth=fields[19],rss=int(fields[21])*os.sysconf('SC_PAGE_SIZE'),
                    ticks=sum(map(int,fields[11:15])))
    except (OSError,ValueError,IndexError):
        return {}


def sample(pid):
    rows=[process(p.name) for p in Path('/proc').iterdir() if p.name.isdigit()]
    group=[r for r in rows if r.get('group')==pid]
    return sum(r['rss'] for r in group),sum(r['ticks'] for r in group)/TICKS


def stop_group(pid):
    if not pid or pid<=1: return
    for sig in (signal.SIGTERM,signal.SIGKILL):
        try: os.killpg(pid,sig)
        except ProcessLookupError: break
        if sig==signal.SIGTERM: time.sleep(.25)


def recover(db):
    # The caller owns the scheduler lock. Only signal this studio's own
    # recorded group, with matching process birth and worker invocation.
    for r in db.execute("SELECT * FROM jobs WHERE status='running'").fetchall():
        pid=r['pid']
        if pid and process(pid).get('birth')==r['birth']:
            try:
                cmd=Path('/proc',str(pid),'cmdline').read_bytes().split(b'\0')
                if r['id'].encode() in cmd and os.fsencode(Path(__file__).with_name('worker.py')) in cmd:
                    stop_group(pid)
            except OSError: pass
        status='cancelled' if r['cancel'] else ('queued' if r['attempt']<=r['retries'] else 'failed')
        with db:
            db.execute("UPDATE jobs SET status=?,ended=?,reason='interrupted',pid=NULL WHERE id=?",
                       (status,time.time(),r['id']))
            store.event(db,r['id'],'Recovered after interruption: '+status)
        store.remove('workspace',r['id'])


def launch(db,row,cores):
    jid=row['id']
    # Transaction closes the window between claim and child reading its PID.
    db.execute('BEGIN IMMEDIATE')
    if store.job(db,jid)['status']!='queued':
        db.rollback()
        return
    env=dict(PATH=os.environ['PATH'],HOME=str(store.ROOT),ELOWISP_HOME=str(store.ROOT),LC_ALL='C.UTF-8')
    read_fd,write_fd=os.pipe()
    try:
        proc=subprocess.Popen([sys.executable,'-I',str(Path(__file__).with_name('worker.py')),jid,str(read_fd)],
            stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,env=env,
            start_new_session=True,pass_fds=(read_fd,))
        os.sched_setaffinity(proc.pid,set(cores))
        birth=process(proc.pid)['birth']
        start=time.time()
        db.execute("""UPDATE jobs SET status='running',started=?,ended=NULL,pid=?,birth=?,
          reason=NULL,attempt=attempt+1,checks=NULL WHERE id=?""",(start,proc.pid,birth,jid))
        store.event(db,jid,'Running with CPU set '+str(cores))
        db.commit()
        os.write(write_fd,b'1')
    finally:
        os.close(write_fd)
        os.close(read_fd)
    return dict(proc=proc,cores=cores,limits=json.loads(row['limits']),start=time.monotonic(),
                stats=dict(peakRSSBytes=0,peakDiskBytes=0,cpuSeconds=0),lastDisk=0)


def poll(db,jid,live,shutdown):
    row=store.job(db,jid)
    p=live['proc']
    stats=live['stats']
    l=live['limits']
    now=time.monotonic()
    out=store.ROOT/'artifacts'/jid
    rss,cpu=sample(p.pid)
    stats['peakRSSBytes']=max(rss,stats['peakRSSBytes'])
    stats['cpuSeconds']=max(cpu,stats['cpuSeconds'])
    stats['elapsedSeconds']=round(now-live['start'],3)
    if now-live['lastDisk']>=1 or p.poll() is not None:
        live['lastDisk']=now
        disk=store.usage(Path(row['work']))+store.usage(out)
        stats['peakDiskBytes']=max(stats['peakDiskBytes'],disk)
    reason=''
    if row['cancel']: reason='cancelled'
    elif shutdown: reason='interrupted'
    elif stats['elapsedSeconds']>l['seconds']: reason='timeout'
    elif rss>l['ramMiB']*MIB: reason='RSS limit'
    elif stats['peakDiskBytes']>l['diskMiB']*MIB: reason='disk limit'
    elif shutil.disk_usage(store.ROOT).free<512*MIB: reason='disk reserve'
    if not reason and p.poll() is None: return False
    stop_group(p.pid)
    rc=p.wait()
    status='completed'
    if reason=='cancelled': status='cancelled'
    elif not reason and rc==75:
        status,reason='blocked','missing prerequisite'
    elif reason or rc:
        reason=reason or 'check failed'
        status='queued' if row['attempt']<=row['retries'] else 'failed'
    elif row['kind'] in ('generate','study','pilot','develop','compare','plan','world'):
        status='awaiting review'
    try:
        artifacts=store.manifest(out)
    except (OSError,ValueError):
        status,reason,artifacts='failed','invalid artifact',[]
    store.remove('workspace',jid)
    with db:
        db.execute('UPDATE jobs SET status=?,ended=?,reason=?,stats=?,artifacts=?,pid=NULL WHERE id=?',
                   (status,time.time(),reason,json.dumps(stats),json.dumps(artifacts),jid))
        store.event(db,jid,status+' '+reason)
    return True


def schedule(db,watch=False):
    lock=(store.ROOT/'state/scheduler.lock').open('a')
    try:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    except BlockingIOError:
        lock.close()
        raise ValueError('Scheduler already active')
    recover(db)
    live={}
    stopping=False
    def stop(*_):
        nonlocal stopping
        stopping=True
    previous={sig:signal.signal(sig,stop) for sig in (signal.SIGINT,signal.SIGTERM)}
    try:
        while True:
            for jid in list(live):
                if poll(db,jid,live[jid],stopping): del live[jid]
            if stopping and not live: break
            cpu,ram=audit.quotas()
            pool=sorted(os.sched_getaffinity(0))[:max(1,cpu-1)]
            free=[n for n in pool if all(n not in v['cores'] for v in live.values())]
            reserve=min(3072,ram//4)
            memory=min(audit.memory()['MemAvailable'],ram-sum(v['limits']['ramMiB'] for v in live.values()))-reserve
            disk=min(16*1024-store.usage(store.ROOT/'artifacts')//MIB,
                     shutil.disk_usage(store.ROOT).free//MIB-1024)-sum(v['limits']['diskMiB'] for v in live.values())
            rows=db.execute("""SELECT * FROM jobs WHERE status='queued' OR
                (status='blocked' AND reason IN ('dependency','resources'))
                ORDER BY priority DESC,created""").fetchall()
            pending=False
            for row in rows:
                if stopping: break
                jid=row['id']
                limits=json.loads(row['limits'])
                deps=[store.job(db,i)['status'] for i in json.loads(row['dependencies'])]
                if any(s in ('failed','cancelled','blocked') for s in deps): reason='dependency'
                elif set(json.loads(row['capabilities']))-set(store.CAPABILITIES): reason='capability'
                elif any(s not in ('completed','awaiting review') for s in deps): continue
                elif limits['ramMiB']>memory or limits['diskMiB']>disk: reason='resources'
                else: reason=None
                if reason:
                    if row['reason']!=reason:
                        with db:
                            db.execute("UPDATE jobs SET status='blocked',reason=? WHERE id=? AND status IN ('queued','blocked')",
                                       (reason,jid))
                            store.event(db,jid,'Blocked: '+reason)
                    continue
                if row['status']=='blocked':
                    with db:
                        db.execute("UPDATE jobs SET status='queued',reason=NULL WHERE id=? AND status='blocked'",(jid,))
                if live and (limits['heavy'] or any(x['limits']['heavy'] for x in live.values())): break
                if len(live)>=2 or (live and len(free)<limits['cpu']): break
                launched=launch(db,row,free[:limits['cpu']])
                if launched:
                    live[jid]=launched
                    pending=True
                    break
            if not live and not pending and not watch: break
            time.sleep(.18 if live else 2)
    finally:
        for jid,worker in live.items():
            stop_group(worker['proc'].pid)
            worker['proc'].wait()
        for sig,fn in previous.items(): signal.signal(sig,fn)
        lock.close()
