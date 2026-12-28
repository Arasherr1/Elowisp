"""Private queue data, reviewed git objects and content-addressed evidence."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import stat
import subprocess
import time
import uuid

REPO = Path(__file__).resolve().parents[2]
ROOT = Path(os.environ.get('ELOWISP_HOME', Path.home() / 'elowisp-studio')).absolute()
BASE = '9c52a28586f31c0c7f93af96930ad8ec6bf6ebd5'
SPRING_BASE = 'fd216680ffcac1cec7b05dcfab2dcc3bb14ac87f'
KINDS = {
    # capability, cores, resident MiB, disk MiB, seconds, exclusive
    'metrics': ('cpu-generation', 4, 1024, 256, 150, True),
    'plan': ('cpu-inference', 2, 4096, 256, 240, True),
    'generate': ('mesh-processing', 4, 4096, 256, 180, True),
    'scene': ('cpu-rendering', 2, 4096, 384, 240, True),
    'validate': ('cpu-validation', 2, 2048, 320, 240, False),
    'world': ('world-generation', 1, 1024, 256, 120, False),
    'worker': ('cpu-validation', 1, 1024, 256, 120, False),
    'develop': ('typescript', 2, 4096, 2048, 1200, True),
    'compliance': ('typescript', 2, 4096, 2048, 1200, True),
    'soak': ('browser-validation', 4, 6144, 3072, 3600, True),
    'compare': ('browser-validation', 2, 6144, 4096, 1800, True),
    'study': ('cpu-rendering', 4, 4096, 640, 450, True),
    'pilot': ('browser-validation', 4, 7168, 4608, 3600, True),
}
CAPABILITIES = sorted({v[0] for v in KINDS.values()} | {'texture-processing'})
FUTURE = ['gpu-rendering','gpu-generation','gpu-simulation']
TERMINAL = ('failed','cancelled','completed','awaiting review')
SHA = re.compile('[a-f0-9]{40}')
ID = re.compile('[a-f0-9]{32}')


def private(folder):
    if folder.resolve()!=folder: raise ValueError('Unsafe directory path')
    folder.mkdir(mode=0o700,parents=True,exist_ok=True)
    info = folder.lstat()
    if (folder.resolve()!=folder or info.st_uid!=os.getuid() or info.st_mode & 0o077
            or not stat.S_ISDIR(info.st_mode)):
        raise ValueError('Require owned, private directory (0700), no links: '+str(folder))
    return folder


def connect():
    os.umask(0o077)
    if os.getuid()==0 or ROOT==REPO or REPO in ROOT.parents:
        raise ValueError('Run unprivileged with an external private ELOWISP_HOME')
    private(ROOT)
    for name in ('workspace','artifacts','reports','state','config','logs','backups','cache'):
        private(ROOT/name)
    for file in ('jobs.sqlite','jobs.sqlite-wal','jobs.sqlite-shm','jobs.sqlite-journal',
                 'scheduler.lock','advisors.sqlite','advisors.sqlite-shm','advisors.sqlite-wal','advisors.sqlite-journal'):
        path=ROOT/'state'/file
        try: info=path.lstat()
        except FileNotFoundError: continue  # SQLite removes transient WAL files on close.
        if (not stat.S_ISREG(info.st_mode) or info.st_nlink!=1
                or info.st_uid!=os.getuid() or info.st_mode & 0o077):
            raise ValueError('Unsafe state file')
    db=sqlite3.connect(str(ROOT/'state/jobs.sqlite'),timeout=15)
    db.row_factory=sqlite3.Row
    db.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS trusted(rev TEXT PRIMARY KEY, approved REAL);
        CREATE TABLE IF NOT EXISTS jobs(
          id TEXT PRIMARY KEY, kind TEXT, objective TEXT, rev TEXT, base TEXT, work TEXT,
          priority INTEGER, dependencies TEXT, limits TEXT, capabilities TEXT, budget TEXT,
          role TEXT, retries INTEGER, attempt INTEGER DEFAULT 0, status TEXT, created REAL,
          started REAL, ended REAL, pid INTEGER, birth TEXT, reason TEXT, stats TEXT,
          artifacts TEXT, checks TEXT, cancel INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS delegation(parent TEXT PRIMARY KEY, permitted TEXT, child TEXT);
        CREATE TABLE IF NOT EXISTS events(id TEXT, at REAL, message TEXT);
    """)
    return db


def git(*args):
    return subprocess.check_output(['git','-C',str(REPO),'-c','safe.directory='+str(REPO),'-c','core.hooksPath=/dev/null',*args],
        env={'PATH':os.environ['PATH'],'GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':'/dev/null',
             'GIT_TERMINAL_PROMPT':'0','GIT_NO_REPLACE_OBJECTS':'1'},timeout=45)


def trust(db, rev):
    if not SHA.fullmatch(rev) or git('rev-parse','--verify',rev+'^{commit}').decode().strip()!=rev:
        raise ValueError('Expected full, local commit ID')
    # Review is a deliberate local operator action. Neither git events nor job
    # input can approve revisions. Pull refs and remote users have no interface.
    if rev!=SPRING_BASE: git('merge-base','--is-ancestor',BASE,rev)
    with db:
        db.execute('INSERT OR IGNORE INTO trusted VALUES(?,?)',(rev,time.time()))


def snapshot(rev, dest):
    """Read Git blobs, never a developer's untracked secrets or a checkout hook."""
    private(dest)
    items=[]
    for record in git('ls-tree','-rz',rev).split(b'\0'):
        if not record: continue
        meta, name=record.decode().split('\t',1)
        mode,kind,oid=meta.split()
        if name=='studio/.gitignore': continue
        if name.startswith('docs/') and not name.endswith('.md'): continue
        if name.startswith(('reference/','.github/')): continue
        if not (name.startswith(('src/','worker/','tests/','scripts/','studio/','migrations/','docs/','public/'))
                or name in ('package.json','package-lock.json','index.html','wrangler.jsonc','tsconfig.json','vite.config.ts')):
            continue
        if (kind!='blob' or mode not in ('100644','100755') or not SHA.fullmatch(oid)
                or not re.fullmatch(r'[a-zA-Z0-9_./-]+',name) or '..' in name or '/.' in name):
            raise ValueError('Unsafe source path')
        items.append((oid,dest/name))
    total=0
    with subprocess.Popen(['git','-C',str(REPO),'-c','safe.directory='+str(REPO),'--no-replace-objects','cat-file','--batch'],
                          stdin=subprocess.PIPE,stdout=subprocess.PIPE) as cat:
        for oid,path in items:
            cat.stdin.write((oid+'\n').encode())
            cat.stdin.flush()
            sha,kind,size=cat.stdout.readline().decode().split()
            total+=int(size)
            if sha!=oid or kind!='blob' or total>48*1024**2:
                raise ValueError('Invalid or oversized snapshot')
            content=cat.stdout.read(int(size))
            if cat.stdout.read(1)!=b'\n' or len(content)!=int(size):
                raise ValueError('Truncated snapshot')
            path.parent.mkdir(parents=True,exist_ok=True)
            with path.open('xb') as f: f.write(content)
        cat.stdin.close()
        if cat.wait(timeout=10): raise ValueError('Git read failed')


def event(db,jid,message):
    db.execute('INSERT INTO events VALUES(?,?,?)',(jid,time.time(),message))


def job(db,jid):
    row=db.execute('SELECT * FROM jobs WHERE id=?',(jid,)).fetchone()
    if row is None: raise ValueError('No such job')
    return dict(row)


def submit(db,args,parent=None):
    if args.rev==SPRING_BASE: raise ValueError('Historical build is for comparisons only')
    for rev in (args.rev,args.base):
        if not db.execute('SELECT 1 FROM trusted WHERE rev=?',(rev,)).fetchone():
            raise ValueError('Approve the exact reviewed SHA with trust first')
    for dep in args.after: job(db,dep)
    cap,cores,ram,disk,seconds,heavy=KINDS[args.kind]
    if not 0<=args.retries<=2 or not 1<=args.timeout<=seconds and args.timeout!=0:
        raise ValueError('Invalid retries or timeout')
    if not 0<=args.tokens<=4096 or args.requests not in (0,1):
        raise ValueError('AI budget out of range')
    if args.follow and args.kind!='plan': raise ValueError('Only a plan may select one follow-up')
    if not re.fullmatch('[a-z-]{2,40}',args.role): raise ValueError('Invalid role')
    jid=uuid.uuid4().hex
    limits=dict(cpu=cores,ramMiB=ram,diskMiB=disk,seconds=args.timeout or seconds,heavy=heavy)
    objective=args.objective or 'Execute Elowisp '+args.kind
    if not re.fullmatch(r'[A-Za-z0-9 .,()_-]{1,140}',objective) or re.search(
            r'(?i)secret|token|password|bearer|private.key|[a-z0-9_-]{32}',objective):
        raise ValueError('Use a short non-sensitive objective')
    caps=[cap]+args.require
    if args.kind in ('study','pilot','generate'): caps+=['texture-processing','mesh-processing']
    if args.kind in ('study','pilot'): caps+=['cpu-validation','world-generation','cpu-rendering']
    if args.kind=='pilot': caps+=['typescript']
    with db:
        db.execute('''INSERT INTO jobs(id,kind,objective,rev,base,work,priority,dependencies,limits,
            capabilities,budget,role,retries,status,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)''',
            (jid,args.kind,objective,args.rev,args.base,str(ROOT/'workspace'/jid),args.priority,
             json.dumps(args.after),json.dumps(limits),json.dumps(sorted(set(caps))),
             json.dumps(dict(tokens=args.tokens,requests=args.requests)),args.role,args.retries,'queued',time.time()))
        if parent:
            changed=db.execute('UPDATE delegation SET child=? WHERE parent=? AND child IS NULL',
                               (jid,parent)).rowcount
            if changed!=1: raise ValueError('Duplicate task')
            event(db,parent,'Delegated '+args.kind+' '+jid)
        if args.follow:
            db.execute('INSERT INTO delegation VALUES(?,?,NULL)',(jid,json.dumps(args.follow)))
        event(db,jid,'Enqueued '+args.kind)
    return jid


def usage(folder):
    total=0
    for d,_,files in os.walk(folder):
        for f in files:
            try: total+=os.lstat(Path(d)/f).st_size
            except FileNotFoundError: pass  # temporary files may disappear between samples
    return total


def digest(path):
    if path.is_symlink() or not path.is_file() or path.stat().st_nlink!=1:
        raise ValueError('Unsafe artifact')
    h=hashlib.sha256()
    with path.open('rb') as src:
        for chunk in iter(lambda:src.read(1024**2),b''): h.update(chunk)
    return h.hexdigest()


def manifest(folder):
    if folder.resolve()!=folder: raise ValueError('Unsafe artifact path')
    items=[]
    for path in sorted(folder.rglob('*')):
        if path.is_symlink(): raise ValueError('Artifact links forbidden')
        if path.is_dir(): continue
        if path.stat().st_size>64*1024**2 or len(items)>=2500:
            raise ValueError('Oversized artifact set')
        if path.suffix not in {'.png','.jpg','.md','.json','.ts','.txt','.diff','.svg','.csv'}:
            raise ValueError('Unrecognized artifact type')
        items.append(dict(file=str(path.relative_to(folder)),bytes=path.stat().st_size,
                          sha256=digest(path)))
    return items


def remove(parent,jid):
    if not ID.fullmatch(jid): raise ValueError('Invalid cleanup target')
    folder=ROOT/parent/jid
    if folder.exists():
        private(folder)
        shutil.rmtree(folder)
