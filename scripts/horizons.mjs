// Compare identical views on two local Vite revisions. Use the same script for both.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const base = new URL(process.argv[2] || 'http://127.0.0.1:5173/')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname))
const dir = process.argv[3] || 'horizons'
const stages = process.argv.slice(4).map(Number)
const stops = [[0,3,6],[0,4,7],[0,2,4],[0,2,4],[0,2,4],[0,3,5],[0,1,3],[0,1,2],[0,1,2],[0,1,2],[0,1,2]]
const orientations = [[360,640,2],[844,390,2]]
const devices = [[390,844,3],[412,915,3],[430,932,3],[768,1024,2],[1920,1080,1]]
const tiers = ['low','medium','high']
const errors = []
mkdirSync(dir, {recursive:true})
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const matrix = process.env.MATRIX === '1'
  const sizes = matrix ? devices : orientations
  for (const [width,height,dpr] of sizes) {
    if (process.env.WIDTH && width !== Number(process.env.WIDTH)) continue
    const quality = process.env.DETAIL || 'high'
    const page = await browser.newPage({
      viewport:{width,height},deviceScaleFactor:dpr,isMobile:width<1200,hasTouch:width<1200,serviceWorkers:'block'
    })
    page.setDefaultTimeout(90000)
    page.on('pageerror', e=>errors.push(e.message))
    page.on('console', m=>{if (m.type()==='error') errors.push(m.text())})
    await page.route('**/api/**', route=>route.abort())
    await page.addInitScript(quality=>{
      localStorage.setItem('elowisp.settings.v1',JSON.stringify({muted:true,quality}))
      let frame, now=100
      window.requestAnimationFrame=fn=>{frame=fn;return 1}
      window.tick=n=>{
        for (let i=0;i<n;i++)frame(now+=100)
        const canvas=document.querySelector('canvas')
        return {...canvas.dataset,width:canvas.width,height:canvas.height}
      }
    },quality)
    await page.goto(new URL('?level=1',base).href)
    await page.evaluate(()=>window.tick(2))
    for (const [index,stones] of stops.entries()) {
      const stage=index+1
      if (stages.length && !stages.includes(stage))continue
      for (const [shot,stone] of stones.entries()) {
        if ((matrix || process.env.MID) && shot!==1) continue
        const state = await page.evaluate(([stage,stone])=>{
          window.tour(stage,stone)
          return window.tick(3)
        },[stage,stone])
        const tag=[width,quality,stage,shot].join('-')
        const [calls,triangles] = state.stats.match(/\d+/g).map(Number)
        console.log(tag,state.player,state.stats)
        assert.equal(state.level,'meadow-'+stage)
        assert.equal(state.detail,String(tiers.indexOf(quality)))
        const scale=Math.max(1,Math.round(Math.min(width,height)*dpr/360))
        assert.equal(state.width,Math.ceil(width*dpr/scale))
        assert.equal(state.height,Math.ceil(height*dpr/scale))
        assert.ok(calls<=100 && triangles<=150000, tag+' '+state.stats)
        assert.deepEqual(errors,[])
        await page.screenshot({path:dir+'/'+tag+'.png',scale:'css',animations:'disabled'})
      }
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
