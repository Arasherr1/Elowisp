"""Exercise existing local Chromium scripts sequentially."""
import os
from pathlib import Path
import subprocess
import sys
import time
import http.client

out=Path(sys.argv[1])
host='127.0.0.1'
vite=subprocess.Popen(['node','node_modules/vite/bin/vite.js','--host',host,'--strictPort'])
try:
    for _ in range(60):
        if vite.poll() is not None: raise RuntimeError('Vite exited')
        try:
            client=http.client.HTTPConnection(host,5173,timeout=1)
            client.request('GET','/')
            if client.getresponse().status==200: break
        except OSError: pass
        finally: client.close()
        time.sleep(0.5)
    else: raise RuntimeError('Vite startup timeout')
    for test,args in [('performance',['http://127.0.0.1:5173/',out/'performance.md']),
                      ('depths-test',[]),('chapter-test',['11']),('touch-test',[]),
                      ('landscape-test',[]),('settings-test',[]),('atlas-test',[])]:
        subprocess.run(['node','scripts/'+test+'.mjs',*args],check=True,
                       env=dict(os.environ,QUALITY='low',CAPTURES=str(out/test)))
finally:
    vite.terminate()
    try: vite.wait(timeout=10)
    except subprocess.TimeoutExpired: vite.kill();vite.wait()
