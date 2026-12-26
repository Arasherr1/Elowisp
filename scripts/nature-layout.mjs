// Isolated touch layout tour. Default Chromium. WEBKIT=1 uses the iPhone
// device descriptor with Playwright's Linux WebKit build.
import { chromium,webkit,devices } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync,mkdirSync } from 'node:fs'
const base=new URL(process.argv[2]||'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1'].includes(base.hostname))
const dir=process.argv[3]
if(dir)mkdirSync(dir,{recursive:true})
const ios=process.env.WEBKIT==='1'
const browser=ios?await webkit.launch({executablePath:process.env.WEBKIT_PATH}):
  await chromium.launch({executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const sizes=[[320,480,2],[360,640,2],[390,705,2],[390,844,3],[412,915,3],[430,932,3],[844,390,2],[1366,768,1]]
const errors=[]
try {
  console.log(ios?'WebKit':'Chromium',browser.version())
  for(const [width,height,dpr] of ios?[[390,844,3],[844,390,3]]:sizes){
    const touch=width<1000
    const page=await browser.newPage({
      ...(ios?devices['iPhone 13']:{}),viewport:{width,height},screen:{width,height},deviceScaleFactor:dpr,
      isMobile:touch,hasTouch:touch,serviceWorkers:'block'
    })
    page.setDefaultTimeout(90000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
    await page.route('**/api/**',route=>route.abort())
    await page.addInitScript(compact=>{
      localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true,
        ...(compact&&{mirrored:true,size:88,inset:32})}))
      let t=0,frame
      window.requestAnimationFrame=fn=>{frame=fn;return 1}
      window.tick=n=>{
        while(n--)frame(t+=100)
        return {...document.querySelector('canvas').dataset}
      }
    },width===320)
    const tick=n=>page.evaluate(n=>window.tick(n),n)
    const tap=async selector=>{
      const el=page.locator(selector)
      if(selector.startsWith('[data-gate'))await el.evaluate(el=>el.scrollIntoView({block:'center'}))
      const r=await el.boundingBox()
      assert.ok(r && r.width>=44 && r.height>=44,selector)
      const pt=[r.x+r.width*.5,r.y+r.height*.5]
      if(touch)await page.touchscreen.tap(...pt)
      else await page.mouse.click(...pt)
    }
    const check=async id=>{
      const data=await page.evaluate(()=>{
        const canvas=document.querySelector('canvas')
        const controls=[...document.querySelectorAll('.action,.hud button,.wayfinder,.flowers')].map(el=>el.getBoundingClientRect()).filter(r=>r.width)
        return {size:[canvas.width,canvas.height],fit:controls.every(r=>r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight),
          separate:controls.every((r,i)=>controls.slice(i+1).every(s=>s.top>=r.bottom||s.bottom<=r.top||s.right<=r.left||s.left>=r.right)),
          stats:canvas.dataset.stats}
      })
      const factor=Math.max(1,Math.round(Math.min(width,height)*dpr/360))
      console.log(width,height,dpr,id,data.stats)
      assert.deepEqual(data.size,[Math.ceil(width*dpr/factor),Math.ceil(height*dpr/factor)])
      assert.ok(data.fit && data.separate,JSON.stringify(data))
      const [draws,tris]=data.stats.match(/\d+/g).map(Number)
      assert.ok(draws<=100 && tris<=150000,data.stats)
      assert.deepEqual(errors,[])
      if(dir)await page.screenshot({path:dir+'/'+width+'x'+height+'-'+id+'.png',scale:'css',animations:'disabled'})
    }
    await page.goto(new URL('?forest&wing=-4',base).href)
    await tick(5)
    await check('home')
    if(!ios && width===844){
      await page.keyboard.down('d')
      const samples=await page.evaluate(()=>Array.from({length:32},()=>window.tick(1).stats))
      await page.keyboard.up('d')
      const high=samples.map(s=>s.match(/\d+/g).map(Number))
      const calls=Math.max(...high.map(([d])=>d)),tris=Math.max(...high.map(([,t])=>t))
      console.log('Across the grove',calls,tris)
      assert.ok(calls<=100 && tris<=150000)
    }
    await tap('.wayfinder')
    await tap('[data-gate="8"]')
    assert.equal((await tick(3)).level,'meadow-8')
    await check('play')
    await tap('.Companion')
    assert.equal((await tick(14)).companion,'stay')
    await tap('.Jump')
    assert.ok(JSON.parse((await tick(1)).player)[1]>0)
    await tap('[aria-label="Pause"]')
    await tap('[data-action=resume]')
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
