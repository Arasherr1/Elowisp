// Compare two local Vite previews in separate mobile contexts. No dev hooks.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const urls=process.argv.slice(2).map(v=>new URL(v))
assert.ok(urls.length===2 && urls.every(u=>['localhost','127.0.0.1','[::1]'].includes(u.hostname)))
const flowers=Array.from({length:11},(_,i)=>'meadow-'+(i+1))
const awakened=['mushroom-a','mushroom-b','leaf-a','leaf-b','lantern-a','lantern-b','lantern-c']
const planted=awakened.map((spot,i)=>({spot,flower:flowers[i]}))
const data={v:1,unlockedLevel:12,checkpoint:null,flowers,planted,awakened,plantedAt:1}
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  for(const i of [0,1,1,0,0,1]){
    const page=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'})
    const errors=[]
    page.setDefaultTimeout(90000)
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
    await page.route('**/api/**',route=>route.fulfill({json:{revision:1,data}}))
    await page.addInitScript(data=>{
      localStorage.setItem('elowisp.settings.v1',JSON.stringify({muted:true,quality:'high'}))
      localStorage.setItem('elowisp.v2',JSON.stringify({data,revision:1,token:'a'.repeat(64),code:'ABCD2345WXYZ',queued:false}))
      const measurements=window.readings={frames:[],firstPixel:0}
      const watch=new MutationObserver(records=>{
        const canvas=document.querySelector('canvas')
        if(!records.some(r=>r.target===canvas))return
        if(!measurements.firstPixel){
          const gl=canvas.getContext('webgl2')
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
          measurements.firstPixel=performance.now()
        }
        if(!document.querySelector('.wayfinder')?.getBoundingClientRect().width)return
        measurements.frames.push(performance.now())
        if(measurements.frames.length===34)watch.disconnect()
      })
      watch.observe(document,{subtree:true,attributes:true,attributeFilter:['data-stats']})
    },data)
    await page.goto(urls[i].href)
    await page.getByRole('button',{name:'Start',exact:true}).tap()
    await page.waitForFunction(()=>window.readings.frames.length===34,null,{polling:100})
    const result=await page.evaluate(()=>{
      const {firstPixel,frames}=window.readings
      const {stats,level}=document.querySelector('canvas').dataset
      const ms=(frames[33]-frames[2])/31
      const resources=['navigation','resource'].flatMap(name=>performance.getEntriesByType(name))
      const bytes=resources.reduce((sum,r)=>sum+r.encodedBodySize,0)
      return {firstPixel:Math.round(firstPixel),meanMs:+ms.toFixed(1),fps:+(1000/ms).toFixed(2),stats,bytes,level}
    })
    assert.equal(result.level,undefined,'Expected production output')
    assert.ok(result.bytes>100000 && result.bytes<5000000)
    assert.match((await page.locator('.flowers').textContent()).trim(),/(?:^|\s)4$/)
    assert.deepEqual(errors,[])
    console.log(JSON.stringify({version:i?'after':'before',...result}))
    await page.close()
  }
}finally{await browser.close()}
