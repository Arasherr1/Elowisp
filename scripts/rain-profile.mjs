// Run against two local Vite worktrees. Alternate order to limit warm-up bias.
// Example: node scripts/rain-profile.mjs http://127.0.0.1:5184 http://127.0.0.1:5173
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const origins=process.argv.slice(2).map(input=>new URL(input))
assert.equal(origins.length,2)
for(const url of origins)assert.ok(['127.0.0.1','localhost'].includes(url.hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
// READBACK=1 advances the real render callback manually and waits for the
// drawing buffer on each frame. This is deliberately separate from real rAF.
const readback=process.env.READBACK==='1'
const timings=[[],[]]
const errors=[]
try{
  for(const i of [0,1,1,0]){
    const base=origins[i]
    const page=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2})
    page.on('pageerror',err=>errors.push(err.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.route('**/*',r=>{
      const url=new URL(r.request().url())
      return url.origin===base.origin && !url.pathname.startsWith('/api/') && r.request().method()==='GET'
        ?r.continue():r.abort()
    })
    await page.addInitScript(()=>localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true})))
    if(readback)await page.addInitScript(()=>{
      let frame,t=100
      window.requestAnimationFrame=f=>(frame=f,1)
      window.pump=()=>frame(t+=100)
    })
    await page.goto(new URL('?level=12&stone=1',base).href)
    if(readback)await page.evaluate(()=>window.pump())
    await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.route==='rain')
    const sample=await page.evaluate(async()=>{
      const c=document.querySelector('canvas'),gl=c.getContext('webgl2')
      const pixel=new Uint8Array(4)
      const tick=()=>{
        if(!window.pump)return new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())))
        window.pump()
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        return performance.now()
      }
      await tick()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      for(let j=0;j<6;j++)await tick()
      const times=[]
      let last=await tick()
      for(let j=0;j<24;j++){
        const now=await tick()
        times.push(Math.round((now-last)*10)/10)
        last=now
      }
      const {stone,route,stats,memory,detail,player}=c.dataset
      return {stone,route,player,stats,detail,buffer:[c.width,c.height],...JSON.parse(memory),times}
    })
    assert.deepEqual(errors,[])
    assert.equal(sample.stone,'1')
    assert.equal(sample.route,'rain')
    assert.equal(sample.detail,'2')
    assert.deepEqual(sample.buffer,[720,1600])
    console.log(JSON.stringify({revision:i,...sample}))
    timings[i].push(...sample.times)
    await page.close()
  }
  for(const [revision,times] of timings.entries()){
    times.sort((a,b)=>a-b)
    console.log(JSON.stringify({revision,readback,engine:browser.version(),n:times.length,
      median:(times[times.length/2-1]+times[times.length/2])/2,p95:times[Math.ceil(times.length*.95)-1]}))
  }
}finally{await browser.close()}
