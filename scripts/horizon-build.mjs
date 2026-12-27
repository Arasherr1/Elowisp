// Compare CPU-only construction costs, alternating page order every pass.
// The browser clock and texture uploads are excluded from the measurement.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const urls=process.argv.slice(2).map(u=>new URL(u))
assert.ok(urls.length===2 && urls.every(u=>['localhost','127.0.0.1','[::1]'].includes(u.hostname)))
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const pages=[]
  for(const url of urls){
    const page=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true})
    await page.route('**/api/**',r=>r.abort())
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>1})
    await page.goto(new URL('?level=1',url).href)
    await page.evaluate(async()=>{
      const {world}=await import('/src/render/world.ts')
      const {levels}=await import('/src/levels/catalog.ts')
      const {Run}=await import('/src/game/run.ts')
      const {dispose}=await import('/src/render/art.ts')
      window.construct=()=>levels.map(level=>{
        const run=new Run(level)
        const start=performance.now()
        const {scene}=world(run,2)
        const elapsed=performance.now()-start
        dispose(scene)
        return +elapsed.toFixed(2)
      })
    })
    pages.push(page)
  }
  const records=[[],[]]
  for(const i of [0,1,1,0,0,1,1,0,0,1]){
    const ms=await pages[i].evaluate(()=>window.construct())
    console.log(i?'After':'Before',ms.join(' '))
    records[i].push(ms)
  }
  for(const [i,samples] of records.entries()){
    const sorted=samples.slice(1).flat().sort((a,b)=>a-b)
    console.log(i?'After':'Before','median ms after warm-up',.5*(sorted[21]+sorted[22]))
  }
}finally{await browser.close()}
