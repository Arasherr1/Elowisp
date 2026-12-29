// Isolated render cost, distinct from requestAnimationFrame pacing. The readback
// includes GPU completion and synchronization. Never extrapolate this to phone FPS.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const [before,after,out]=process.argv.slice(2)
const servers=[new URL(before),new URL(after)]
assert.ok(out && servers.every(u=>['localhost','127.0.0.1'].includes(u.hostname)))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const errors=[]
const report={browser:browser.version(),samples:[]}
try{
  for(const mode of ['low','high']){
    const pages=[]
    for(const server of servers){
      const page=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:2,
        isMobile:true,hasTouch:true,serviceWorkers:'block'})
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.route('**/*',r=>{
        const u=new URL(r.request().url())
        if(u.origin!==server.origin || u.pathname.startsWith('/api/') || r.request().method()!=='GET')return r.abort()
        return r.continue()
      })
      await page.addInitScript(q=>{
        localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:q,muted:true}))
        let frame,time=100
        window.requestAnimationFrame=f=>(frame=f,1)
        window.batch=n=>{
          const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
          const info=gl.getExtension('WEBGL_debug_renderer_info')
          const gpu=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
          const pixels=new Uint8Array(4)
          const draw=()=>{
            const start=performance.now()
            frame(time+=17)
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
            return Math.round((performance.now()-start)*10)/10
          }
          if(n)window.tour(n>15?n-4:n,1,n>15)
          for(let i=0;i<3;i++)draw()
          const ms=Array.from({length:8},draw)
          const {level,route,player,stats}=canvas.dataset
          return {gpu,level,route,player,stats,buffer:[canvas.width,canvas.height],ms,error:gl.getError()}
        }
      },mode)
      await page.goto(new URL('?forest',server).href)
      pages.push(page)
    }
    for(const n of [0,12,16,13,17,14,18,15,19]){
      const row={mode,n}
      // Alternate order to distribute warm cache and scheduling effects.
      for(const i of (n%2?[1,0]:[0,1])){
        const page=pages[i]
        await page.bringToFront()
        const result=await page.evaluate(index=>window.batch(index),n)
        assert.deepEqual(errors,[])
        assert.equal(result.error,0)
        assert.equal(result.level,n?'meadow-'+(n>15?n-4:n):'home')
        assert.equal(result.route==='depths',n>15)
        assert.deepEqual(result.buffer,mode==='low'?[360,640]:[720,1280])
        report.gpu??=result.gpu
        assert.equal(report.gpu,result.gpu)
        row[i?'after':'before']={stats:result.stats,player:result.player,ms:result.ms}
      }
      assert.equal(row.before.player,row.after.player)
      report.samples.push(row)
      writeFileSync(out,JSON.stringify(report,null,2)+'\n')
      console.log(mode,n,row.before.stats,row.after.stats)
    }
    for(const page of pages)await page.close()
  }
}finally{await browser.close()}
