// Local Vite only. Sample actual presentation intervals, separate from fixed-time captures.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [url,target,revision]=process.argv.slice(2)
const base=new URL(url)
assert.ok(['127.0.0.1','localhost'].includes(base.hostname) && target && revision)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const results={revision,browser:browser.version(),samples:[]}
try{
  const page=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',r=>{
    const u=new URL(r.request().url())
    return u.origin!==base.origin || u.pathname.startsWith('/api/') || r.request().method()!=='GET'?r.abort():r.continue()
  })
  await page.addInitScript(()=>localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true})))
  await page.goto(new URL('?level=12&depths',base).href)
  await page.waitForFunction(()=>window.tour && document.querySelector('canvas').dataset.stats)
  for(let pass=0;pass<2;pass++)for(const deep of [true,false])for(let n=12;n<=15;n++){
    const row=await page.evaluate(async ([n,deep,pass])=>{
      const frame=()=>new Promise(done=>requestAnimationFrame(()=>done(performance.now())))
      const c=document.querySelector('canvas'),gl=c.getContext('webgl2')
      const start=await frame()
      window.tour(n,1,deep)
      const built=performance.now()-start
      await frame()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      const first=performance.now()-start
      for(let i=0;i<(pass?2:6);i++)await frame()
      const times=[]
      let t=performance.now()
      if(!pass)for(let i=0;i<24;i++){
        const next=await frame()
        times.push(Math.round(10*(next-t))/10)
        t=next
      }
      const sorted=times.slice().sort((a,b)=>a-b)
      return {pass,n,deep,built:Math.round(built),first:Math.round(first),p50:sorted[11],p95:sorted[22],
        times,stats:c.dataset.stats,buffer:[c.width,c.height],...JSON.parse(c.dataset.memory)}
    },[n,deep,pass])
    console.log(row.n,row.deep,row.p50,row.p95,row.stats,row.geometries,row.textures)
    results.samples.push(row)
    writeFileSync(target,JSON.stringify(results,null,2))
    assert.deepEqual(errors,[])
    assert.ok(parseInt(row.stats)<=100 && parseInt(row.stats.split('/')[1])<=150000)
  }
}finally{await browser.close()}
