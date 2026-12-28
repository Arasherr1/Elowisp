"""One-time, opt-in provisioning for a separate, networked, unprivileged builder."""
import json
import os
import shutil
import subprocess
import uuid
from pathlib import Path

import store


def prepare(db,rev):
    if not db.execute("SELECT 1 FROM trusted WHERE rev=?",(rev,)).fetchone():
        raise ValueError('Approve a reviewed commit first')
    cache=store.ROOT/'cache'
    if shutil.disk_usage(cache).free<4*1024**3: raise ValueError('Low disk space')
    scratch=store.private(cache/('scratch-'+uuid.uuid4().hex))
    npm=store.private(cache/'npm')
    browser=store.private(cache/'chromium')
    three=store.private(cache/'three')
    node=Path(shutil.which('node')).resolve()
    env=dict(PATH=str(node.parent)+':/usr/bin:/bin',HOME=str(scratch),CI='true',LANG='C.UTF-8',
             PLAYWRIGHT_BROWSERS_PATH=str(browser),WRANGLER_SEND_METRICS='false')
    try:
        # Fixed manifests only, no checkout scripts, .npmrc or caller credentials.
        for name,expected in [
            ('package-lock.json','3f099cf90ae6b40646f9b651132bdc53f6bdca36036fd3a8775065f026e02155'),
            ('package.json','5cb3a82624df1a16aca323ac06f96ac4fb64c728229f1ec406a4d8b4ea94f8c3')]:
            path=scratch/name
            path.write_bytes(store.git('show',rev+':'+name))
            if store.digest(path)!=expected: raise ValueError('Review dependency changes first')
        lock=json.loads((scratch/'package-lock.json').read_text())
        for name,entry in lock['packages'].items():
            if name and (not entry['resolved'].startswith('https://registry.npmjs.org/') or
                         not entry['integrity'].startswith('sha512-')):
                raise ValueError('Unexpected package source')
        def run(*cmd):
            subprocess.run(cmd,cwd=scratch,env=env,check=True,timeout=600,stdin=subprocess.DEVNULL)
        run('npm','ci','--cache',str(npm),'--ignore-scripts','--no-fund','--no-audit',
            '--fetch-retries=1','--fetch-retry-mintimeout=1000')
        installed=scratch/'node_modules'
        for name in ['build/three.module.js','build/three.core.js','LICENSE']:
            target=three/Path(name).name
            source=installed/'three'/name
            if target.is_symlink() or (target.exists() and store.digest(target)!=store.digest(source)):
                raise ValueError('Existing Three cache differs')
            if not target.exists(): shutil.copyfile(source,target)
        metadata=three/'package.json'
        if not metadata.exists(): metadata.write_text('{"private":true,"type":"module"}\n')
        run(str(node),'node_modules/playwright/cli.js','install','chromium','--only-shell')
        print('Staged locked npm, Three and Chromium caches under',cache)
    finally:
        shutil.rmtree(scratch)
