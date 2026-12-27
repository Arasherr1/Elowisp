// Alternate the two local checkouts, replaying the same movement with a
// controlled clock. A single pixel read forces completion of each frame.
// This measures end-to-end wait including readback, never physical GPU FPS.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const urls=process.argv.slice(2).map(v=>new URL(v))
assert.ok(urls.length===2 && urls.every(u=>['localhost','127.0.0.1','[::1]'].includes(u.hostname)))
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
const errors=[]
const pages=[]
const records=[[],[]]
try{
  for(const url of urls){
    const page=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.route('**/api/**',route=>route.abort())
    await page.addInitScript(()=>{
      localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
      let frame,time=100
      window.requestAnimationFrame=fn=>{frame=fn;return 1}
      const pixel=new Uint8Array(4)
      window.paint=()=>{
        const canvas=document.querySelector('canvas')
        const gl=canvas.getContext('webgl2')
        const start=performance.now()
        frame(time+=50)
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        const ms=performance.now()-start
        if(gl.isContextLost())throw Error('WebGL context lost')
        return {ms:+ms.toFixed(2),player:canvas.dataset.player,stats:canvas.dataset.stats}
      }
    })
    await page.goto(new URL('?level=1',url).href)
    await page.evaluate(()=>window.paint())
    pages.push(page)
  }
  for(const [level,stone] of [[4,2],[7,1],[8,1],[9,1]]){
    const positions=[]
    for(const i of level%2?[1,0]:[0,1]){
      const page=pages[i]
      await page.bringToFront()
      const start=await page.evaluate(([level,stone])=>{
        window.tour(level,stone)
        window.paint()
        return window.paint()
      },[level,stone])
      await page.keyboard.down('d')
      const frames=await page.evaluate(()=>Array.from({length:12},()=>window.paint()))
      await page.keyboard.up('d')
      const path=frames.map(frame=>frame.player)
      positions.push(path)
      assert.ok(JSON.parse(path.at(-1))[0]>JSON.parse(start.player)[0]+1.9)
      assert.deepEqual(errors,[])
      const ms=frames.map(frame=>frame.ms)
      records[i].push(...ms)
      console.log(JSON.stringify({level,stone,version:i?'after':'before',ms,end:path.at(-1),stats:frames.at(-1).stats}))
    }
    assert.deepEqual(positions[0],positions[1])
  }
  for(const [i,values] of records.entries()){
    values.sort((a,b)=>a-b)
    const at=q=>values[Math.ceil(q*values.length)-1]
    const mean=values.reduce((sum,v)=>sum+v,0)/values.length
    console.log(JSON.stringify({version:i?'after':'before',count:values.length,mean,median:(values[23]+values[24])/2,p95:at(.95)}))
  }
}finally{await browser.close()}
