"""One reviewed snapshot, one process group, fixed command catalog."""
import ctypes
import errno
import json
import os
from pathlib import Path
import resource
import shutil
import subprocess
import sys
import time

sys.path.insert(0,str(Path(__file__).resolve().parent))
import store


def offline():
    """Disallow IP sockets in a CPU tool and its children. Fail closed on Linux."""
    sec=ctypes.CDLL('libseccomp.so.2')
    sec.seccomp_init.restype=ctypes.c_void_p
    ctx=ctypes.c_void_p(sec.seccomp_init(0x7fff0000))
    if not ctx: raise OSError('seccomp init failed')
    # No socket creation at all for computational jobs. Pipes still work.
    try:
        for name in (b'socket',b'connect',b'bind',b'listen',b'io_uring_setup'):
            nr=sec.seccomp_syscall_resolve_name(name)
            if nr<0 or sec.seccomp_rule_add(ctx,0x50000|errno.EPERM,nr,0):
                raise OSError('seccomp rule unavailable')
        if sec.seccomp_load(ctx): raise OSError('seccomp unavailable')
    finally:
        sec.seccomp_release(ctx)


class Missing(Exception): pass


def execute(row,db):
    jid,kind=row['id'],row['kind']
    limits=json.loads(row['limits'])
    resource.setrlimit(resource.RLIMIT_CORE,(0,0))
    resource.setrlimit(resource.RLIMIT_FSIZE,(min(512,limits['diskMiB'])*1024**2,)*2)
    resource.setrlimit(resource.RLIMIT_CPU,(limits['seconds']*limits['cpu'],)*2)
    resource.setrlimit(resource.RLIMIT_NOFILE,(1024,1024))
    os.nice(10)
    path=store.private(Path(row['work']))
    if path!=store.ROOT/'workspace'/jid: raise ValueError('bad workspace')
    run=store.private(path/str(row['attempt']))
    temp=store.private(run/'tmp')
    root=run/'candidate'
    before=run/'before'
    art=store.private(store.ROOT/'artifacts'/jid/str(row['attempt']))
    checks=[]
    full_study=kind in ('pilot','study')
    node=shutil.which('node')
    if not node: raise Missing('Node missing')
    env=dict(PATH=str(Path(node).parent)+':/usr/bin:/bin',HOME=str(run),TMPDIR=str(temp),
             LANG='C.UTF-8',TZ='UTC',CI='true',WRANGLER_SEND_METRICS='false',
             STUDIO_JOB_ID=jid,PLAYWRIGHT_BROWSERS_PATH=str(store.ROOT/'cache/chromium'),
             NODE_OPTIONS='--max-old-space-size='+str(min(3072,limits['ramMiB']//2)))
    def note(message):
        with db: store.event(db,jid,message)
    def write_report():
        payload=dict(id=jid,kind=kind,objective=row['objective'],revision=row['rev'],baseline=row['base'],
                     checks=checks,limits=limits,tools={'python':sys.version.split()[0],
                     'node':subprocess.check_output([node,'--version'],env=env,text=True).strip()})
        (art/'checks.json').write_text(json.dumps(payload,indent=2)+'\n')
        with db: db.execute('UPDATE jobs SET checks=? WHERE id=?',(json.dumps(checks),jid))

    def step(name,cmd,cwd=root,isolated=True,output=None):
        note('Start '+name)
        start=time.monotonic()
        # Tool diagnostics remain in private scratch until sanitized. Only controlled
        # JSON and tabular metrics are admitted as separate output documents.
        with (run/'output').open('wb') as f:
            p=subprocess.run(cmd,cwd=cwd,env=env,stdout=f,stderr=subprocess.STDOUT if not output else subprocess.DEVNULL,
                stdin=subprocess.DEVNULL,preexec_fn=offline if isolated else None)
        seconds=round(time.monotonic()-start,3)
        check=dict(name=name,exit=p.returncode,seconds=seconds)
        checks.append(check)
        if p.returncode:
            if name.startswith('install'):
                check['diagnosis']='Prepare the locked npm cache before submitting an offline build.'
            elif name=='matched captures':
                check['diagnosis']='Check Chromium and the report in views/.'
            else:
                check['diagnosis']='Reproduce this check interactively on the reviewed snapshot.'
        write_report()
        note(name+' exit '+str(p.returncode))
        if p.returncode:
            if name.startswith('install'): raise Missing('offline npm cache incomplete')
            raise RuntimeError(name)
        if output:
            result=(run/'output').read_bytes()
            if output.endswith('.json'): json.loads(result)
            (art/output).write_bytes(result)
        return seconds
    try:
        store.snapshot(row['rev'],root)
        if full_study or kind in ('compare','scene'):
            store.snapshot(row['base'],before)
        note('Isolated source snapshot ready')
        cache=store.ROOT/'cache/three'
        def script(name,source,*args,output=None):
            perms=['--permission','--allow-fs-read='+str(run),'--allow-fs-read='+str(art),
                   '--allow-fs-write='+str(art),'--allow-fs-write='+str(temp),'--allow-fs-read='+str(cache)]
            if source=='graphics/generate.mjs':
                perms+=['--allow-fs-write='+str(root/'src/render/depths')]
            if source=='graphics/scene.mjs': perms+=['--experimental-transform-types']
            return step(name,[node,*perms,'studio/'+source,*args],output=output)
        if kind=='metrics':
            step('benchmark',[sys.executable,'-I',str(Path(__file__).with_name('audit.py')),art,'--benchmark'])
        if kind=='plan':
            budget=json.loads(row['budget'])
            step('specialist plan',[sys.executable,'-I',str(Path(__file__).with_name('advisor.py')),
                 root,art,store.ROOT/'config',row['role'],str(budget['tokens']),str(budget['requests'])])
        if full_study or kind=='generate':
            asset=root/'src/render/depths/spring.generated.ts'
            previous=store.digest(asset) if asset.exists() else None
            script('generate','graphics/generate.mjs',art/'graphics','--integrate')
            script('reproduce','graphics/generate.mjs',art/'verified','--check')
            a=store.manifest(art/'graphics')
            if a!=store.manifest(art/'verified'): raise ValueError('non-reproducible asset')
            shutil.rmtree(art/'verified')
            if full_study and previous!=store.digest(asset):
                raise ValueError('Review the proposed generated module before building')
        if full_study or kind in ('validate','world'):
            script('authored stage','qa/route.mjs',art/'route')
        if full_study or kind=='validate':
            for source in ('qa/checks.spec-node.mjs','qa/stones.spec-node.mjs','qa/route.spec-node.mjs',
                           'graphics/garden.spec-node.mjs','compliance/tests.mjs'):
                script(source,source)
        if full_study or kind in ('worker','validate'):
            script('synthetic API','compliance/benchmark.mjs',output='worker.json')
        if full_study or kind=='scene':
            three=cache/'three.module.js'
            if not three.is_file(): raise Missing('stage the locked Three build in cache/three')
            script('scene lifecycle','graphics/scene.mjs',str(before),str(three),output='scene.json')
        if kind in ('develop','compliance','pilot','compare','soak'):
            if not (store.ROOT/'cache/npm/_cacache').is_dir():
                raise Missing('offline npm cache incomplete')
            # No package lifecycle scripts. Locked cache prepared by the operator.
            for repo in ([before,root] if before.is_dir() else [root]):
                step('install '+repo.name,['npm','ci','--offline','--ignore-scripts','--no-fund',
                    '--no-audit','--cache',store.ROOT/'cache/npm'],repo,False)
                if repo==root and kind in ('develop','pilot'):
                    step('typecheck',['npm','run','typecheck'],isolated=False)
                    step('vitest',['npm','test'],isolated=False)
                duration=step('build '+repo.name,['npm','run','build'],repo,False)
            env['STUDIO_BUILD_MS']=str(max(1,round(duration*1000)))
            if kind in ('develop','pilot'):
                step('isolated D1',[node,'scripts/local-api.mjs'],isolated=False)
            step('Free validation',[node,'studio/compliance/check.mjs',art/'free'],isolated=False)
            if kind in ('compare','pilot'):
                step('cold download',[node,'scripts/hd-download.mjs',before,root],
                     isolated=False,output='cold.txt')
                step('matched captures',[node,'studio/qa/compare.mjs',before/'dist',root/'dist',art/'views'],
                     isolated=False)
                if kind=='pilot':
                    step('buffers',[node,'scripts/art-buffers.mjs',before,root],isolated=False,output='buffers.md')
            if kind=='soak':
                step('input, performance and orientation',[sys.executable,'-I',
                        str(Path(__file__).with_name('browser.py')),art],isolated=False)
        if full_study or kind in ('generate','develop','compare'):
            (art/'review.md').write_text('# Elowisp review\n\n'+row['rev']+' against '+row['base']+
              '\n\nInspect the generated module, movement clearances, mobile captures and resource reports. '
              'No publication step. Owner review required.\n')
            if kind!='generate':
                (art/'changes.diff').write_bytes(store.git('diff',row['base'],row['rev'],'--','src/render/depths','src/net','src/ui/menu.ts'))
        return 0
    except Missing as error:
        note('Blocked: '+str(error))
        return 75
    except Exception as error:
        note('Stop: '+type(error).__name__)
        return 1


if __name__=='__main__':
    if os.read(int(sys.argv[2]),1)!=b'1': sys.exit(1)
    os.close(int(sys.argv[2]))
    db=store.connect()
    row=store.job(db,sys.argv[1])
    if row['status']!='running' or row['pid']!=os.getpid(): sys.exit(1)
    sys.exit(execute(row,db))
