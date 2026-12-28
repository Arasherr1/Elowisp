"""Management CLI for the private Elowisp CPU studio. Run as an unprivileged user."""
import argparse
import fcntl
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys
import time

sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent/'core'))
import advisor
import audit
import prepare
import scheduler
import store


def arguments():
    parser=argparse.ArgumentParser(description=__doc__)
    commands=parser.add_subparsers(dest='action',required=True)
    for name in ('status','workers','list','run','serve','backup'):
        commands.add_parser(name)
    commands.add_parser('prepare').add_argument('--rev',required=True)
    commands.add_parser('trust').add_argument('rev')
    for name in ('show','cancel','resume','artifacts','logs','export','verify'):
        commands.add_parser(name).add_argument('id')
    create=commands.add_parser('create')
    create.add_argument('kind',choices=sorted(store.KINDS))
    create.add_argument('--rev',required=True,help='full, explicitly trusted local commit')
    create.add_argument('--base',default=store.BASE)
    create.add_argument('--priority',type=int,default=50)
    create.add_argument('--objective')
    create.add_argument('--after',action='append',default=[])
    create.add_argument('--timeout',type=int,default=0,help='seconds, capped by job class')
    create.add_argument('--retries',type=int,default=0)
    create.add_argument('--tokens',type=int,default=0)
    create.add_argument('--requests',type=int,default=0)
    create.add_argument('--role',choices=sorted(advisor.ROLES),default='director')
    create.add_argument('--follow',choices=['scene','validate','generate','world','worker'],
                        action='append',default=[],help='permit a plan to enqueue one of these offline tasks')
    create.add_argument('--require',choices=store.CAPABILITIES+store.FUTURE,action='append',default=[])
    clean=commands.add_parser('prune')
    clean.add_argument('--days',type=int,default=30)
    clean.add_argument('--apply',action='store_true',help='default is a dry run')
    return parser.parse_args()


def details(row):
    return {k:json.loads(v) if k in ('dependencies','limits','capabilities','budget','artifacts',
                  'checks','stats') and v else v for k,v in row.items()}


def emit(data):
    print(json.dumps(data,indent=2))


def jobs(db):
    return [dict(r) for r in db.execute('SELECT id,kind,status,priority,attempt,reason FROM jobs ORDER BY created')]


def health(db):
    cpu,ram=audit.quotas()
    rows=jobs(db)
    counts={}
    for row in rows:
        counts[row['status']]=counts.get(row['status'],0)+1
    active=[]
    for row in rows:
        if row['status']=='running':
            detail=store.job(db,row['id'])
            rss,seconds=scheduler.sample(detail['pid'])
            active.append(dict(id=row['id'],pid=detail['pid'],rssBytes=rss,cpuSeconds=seconds))
    with (store.ROOT/'state/scheduler.lock').open('a') as lock:
        try:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            running=False
        except BlockingIOError: running=True
    finished=sum(counts.get(k,0) for k in ('completed','awaiting review','failed'))
    return dict(home=str(store.ROOT),scheduler='active' if running else 'stopped',
                health=db.execute('PRAGMA quick_check').fetchone()[0],states=counts,
                queueLength=counts.get('queued',0),failureRate=counts.get('failed',0)/finished if finished else None,
                workers=active,capabilities=store.CAPABILITIES,unavailable=store.FUTURE,
                effectiveCPU=cpu,effectiveMiB=ram,memory=audit.memory(),load=os.getloadavg(),
                diskFree=shutil.disk_usage(store.ROOT).free,artifactBytes=store.usage(store.ROOT/'artifacts'))


def update(db,args):
    db.execute('BEGIN IMMEDIATE')
    with db:
        row=store.job(db,args.id)
        if args.action=='cancel':
            if row['status'] in store.TERMINAL: raise ValueError('Job has already ended')
            db.execute("UPDATE jobs SET cancel=1 WHERE id=?",(args.id,))
            if row['status']!='running':
                db.execute("UPDATE jobs SET status='cancelled',ended=? WHERE id=?",(time.time(),args.id))
        elif row['status'] in ('blocked','failed'):
            db.execute("""UPDATE jobs SET status='queued',cancel=0,reason=NULL,ended=NULL
                WHERE id=?""",(args.id,))
        else: raise ValueError('Resume requires failed or blocked state')
        store.event(db,args.id,'Operator '+args.action)
    print(store.job(db,args.id)['status'])


def backup():
    for name in ('jobs','advisors'):
        source=store.ROOT/'state'/(name+'.sqlite')
        if not source.exists(): continue
        dest=store.ROOT/'backups'/(name+'-'+str(time.time_ns())+'.sqlite')
        with sqlite3.connect(str(source)) as src, sqlite3.connect(str(dest)) as dst:
            src.backup(dst)
            if dst.execute('PRAGMA integrity_check').fetchone()[0]!='ok':
                raise ValueError('Invalid database backup')
        print(str(dest),store.digest(dest))


def prune(db,args):
    if args.days<1: raise ValueError('Keep at least one day')
    cutoff=time.time()-86400*args.days
    with db:
        db.execute('BEGIN IMMEDIATE')
        for row in db.execute("""SELECT id FROM jobs WHERE ended<? AND artifacts IS NOT NULL
                              AND status IN ('completed','cancelled','failed')""",(cutoff,)).fetchall():
            jid=row['id']
            print(('Removing ' if args.apply else 'Eligible ')+jid)
            if args.apply:
                store.remove('artifacts',jid)
                db.execute('UPDATE jobs SET artifacts=NULL WHERE id=?',(jid,))
                store.event(db,jid,'Expired artifacts')
        # Temporary cache workspaces are created exclusively by the bootstrap command.
        for folder in (store.ROOT/'cache').glob('scratch-*'):
            if not store.ID.fullmatch(folder.name[8:]) or folder.lstat().st_mtime>=cutoff: continue
            print(('Removing ' if args.apply else 'Eligible ')+str(folder))
            if args.apply: shutil.rmtree(store.private(folder))


def main():
    args=arguments()
    db=store.connect()
    key=args.action
    if key=='trust':
        store.trust(db,args.rev)
        print(args.rev)
    elif key=='prepare': prepare.prepare(db,args.rev)
    elif key=='create':
        if not 0<=args.priority<=100: raise ValueError('Priority must be between 0 and 100')
        print(store.submit(db,args))
    elif key in ('run','serve'):
        scheduler.schedule(db,key=='serve')
        emit(health(db))
    elif key=='list': emit(jobs(db))
    elif key in ('workers','status'): emit(health(db))
    elif key=='backup': backup()
    elif key=='prune': prune(db,args)
    elif key in ('cancel','resume'): update(db,args)
    else:
        row=details(store.job(db,args.id))
        if key=='logs':
            emit([dict(r) for r in db.execute('SELECT at,message FROM events WHERE id=? ORDER BY rowid',(args.id,))])
        elif key=='show': emit(row)
        elif key=='artifacts':
            emit(dict(directory=str(store.ROOT/'artifacts'/args.id),files=row['artifacts']))
        elif key in ('verify','export'):
            if not row['artifacts'] or store.manifest(store.ROOT/'artifacts'/args.id)!=row['artifacts']:
                raise ValueError('Artifact verification failed or no retained outputs')
            if key=='verify':
                print('Checksums verified:',len(row['artifacts']))
            else:
                folder=store.ROOT/'reports'
                name=args.id+'-'+str(time.time_ns())
                data=folder/(name+'.json')
                with data.open('x') as out: json.dump(row,out,indent=2)
                with (folder/(name+'.md')).open('x') as out:
                    print('# Elowisp studio job',row['id'],file=out)
                    print('\n',row['objective'],'\n\n',row['status'],row['reason'] or '',file=out)
                    print('\nRevision',row['rev'],'against',row['base'],file=out)
                    print('\n## Checks\n',file=out)
                    for item in row['checks'] or []:
                        print('-',item['name'],'exit',item['exit'],'in',item['seconds'],'s',file=out)
                    print('\n## Resource samples\n\n```json\n'+json.dumps(row['stats'],indent=2)+'\n```',file=out)
                    print('\n## Artifacts\n',file=out)
                    for f in row['artifacts']: print('-',f['file'],f['bytes'],'bytes',f['sha256'],file=out)
                print(data)
    db.close()


if __name__=='__main__':
    try: main()
    except (ValueError,OSError,sqlite3.Error,subprocess.CalledProcessError) as error:
        sys.exit(str(error))
