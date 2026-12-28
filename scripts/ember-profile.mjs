// Run both local Vite servers on the same machine. This uses the browser's
// actual animation callbacks. Only explicit scene samples force a readback.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const [original,candidate,output]=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const rows=[],errors=[]
try{
  for(const quality of ['medium','high']){
    // Reverse the order for the second pair.
    for(const version of quality==='medium'?['before','after']:['after','before']){
      const url=new URL(version==='before'?original:candidate)
      assert.ok(['localhost','127.0.0.1'].includes(url.hostname))
      const page=await browser.newPage({viewport:{width:360,height:720},isMobile:true,
        hasTouch:true,deviceScaleFactor:3,serviceWorkers:'block'})
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.route('**/*',route=>{
        const u=new URL(route.request().url())
        return u.origin!==url.origin||u.pathname.startsWith('/api/')||route.request().method()!=='GET'?route.abort():route.continue()
      })
      await page.addInitScript(quality=>{
        localStorage.setItem('elowisp.settings.v1',JSON.stringify({muted:true,quality}))
        const raf=window.requestAnimationFrame.bind(window)
        const rows=[]
        window.recorded=rows
        window.requestAnimationFrame=fn=>raf(t=>{
          const start=performance.now()
          fn(t)
          const end=performance.now()
          const canvas=document.querySelector('canvas')
          if(canvas?.dataset.route==='depths')rows.push({start,submit:end-start})
        })
      },quality)
      await page.goto(new URL('?level=15&depths&stone=2',url).href)
      await page.waitForFunction(()=>window.recorded.length>=41,null,{polling:100,timeout:120000})
      const values=await page.evaluate(()=>{
        const c=document.querySelector('canvas'),gl=c.getContext('webgl2')
        const m=window.recorded.slice(8,41)
        const gaps=m.slice(1).map((f,i)=>f.start-m[i].start)
        const band=(array,p)=>array.slice().sort((a,b)=>a-b)[Math.ceil(p*array.length)-1]
        const sampler=gl.getExtension('WEBGL_debug_renderer_info')
        return {agent:navigator.userAgent,device:sampler&&gl.getParameter(sampler.UNMASKED_RENDERER_WEBGL),
          first:window.recorded[0].start+window.recorded[0].submit,
          stats:c.dataset.stats,res:c.dataset.resolution,memory:JSON.parse(c.dataset.memory),
          rate:32000/(m[32].start-m[0].start),p50:band(gaps,.5),p95:band(gaps,.95),
          submit:band(m.map(f=>f.submit),.5),error:gl.getError(),gaps}
      })
      assert.equal(values.error,0)
      assert.deepEqual(errors,[])
      rows.push({quality,version,...values})
      writeFileSync(output,JSON.stringify(rows,null,2))
      console.log(quality,version,values.stats,values.rate,values.p50,values.p95,values.submit)
      await page.close()
    }
  }
}finally{await browser.close()}
