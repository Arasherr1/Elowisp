// Use Vite's isolated tour. Drive the same controls as on a phone.
import { chromium } from 'playwright'
import { existsSync,mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const url=new URL(process.argv[2]||'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const dir=process.argv[3]
if(dir)mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const errors=[]
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  const client=await page.context().newCDPSession(page)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/api/**',r=>r.abort())
  await page.addInitScript(()=>{
    let next,t=100
    window.requestAnimationFrame=f=>{next=f;return 1}
    window.advance=n=>{
      while(n-->0)next(t+=100)
      const canvas=document.querySelector('canvas')
      return {...canvas.dataset,width:canvas.width,height:canvas.height}
    }
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
  })
  const tick=(n=1)=>page.evaluate(n=>window.advance(n),n)
  const capture=async name=>{
    if(dir)await page.screenshot({path:dir+'/'+name+'.png',scale:'css'})
  }
  const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  // CDP can acknowledge touchCancel before the compositor delivers
  // pointercancel after a resize. The manual clock must follow that event.
  const cancel=async()=>{
    await page.evaluate(()=>{
      window.cancelled=false
      window.addEventListener('pointercancel',()=>{window.cancelled=true},{once:true})
    })
    await touch('touchCancel')
    await page.waitForFunction(()=>window.cancelled && !document.querySelector('.controls .held'),null,{polling:20})
  }
  const point=async (sel,id=1)=>{
    const box=await page.locator(sel).boundingBox()
    assert.ok(box && box.height>=44 && box.width>=44,sel)
    const {width,height}=page.viewportSize()
    assert.ok(box.y>=0 && box.x>=0 && box.x+box.width<=width+.1 && box.y+box.height<=height+.1,sel)
    return {x:box.x+box.width/2,y:box.y+box.height/2,id}
  }
  const tap=async sel=>{
    const {x,y}=await point(sel)
    await page.touchscreen.tap(x,y)
  }
  const visit=async (level,stone)=>{
    await page.evaluate(([l,s])=>window.tour(l,s),[level,stone])
    return tick(3)
  }
  const checkBudget=state=>{
    const [calls,tris]=state.stats.match(/\d+/g).map(Number)
    console.log(state.level,state.width,state.height,state.stats)
    assert.ok(calls<=100 && tris<=150000,state.stats)
  }
  url.search='?forest'
  await page.goto(url.href)
  const start=await tick(4)
  await capture('wide-home')
  checkBudget(start)
  await tap('.wayfinder')
  assert.equal(await page.locator('.atlas-route button:enabled').count(),19)
  await capture('wide-map')
  await tap('[aria-label="Close map"]')
  for(const [i,s] of [[1,1],[2,2],[3,3],[4,2],[5,2],[6,4],[7,2],[8,1],[9,2],[10,1],[11,2],[12,2],[13,3],[14,4],[15,5]]){
    const state=await visit(i,s)
    assert.equal(state.level,'meadow-'+i)
    checkBudget(state)
    await capture('wide-'+i)
  }
  const base=await visit(1,1)
  const stick={x:83,y:298,id:1},drag={...stick,x:132}
  const jump=await point('.Jump',2)
  await touch('touchStart',stick)
  await touch('touchMove',drag)
  await touch('touchStart',drag,jump)
  const moving=await tick(2)
  const [x,y]=JSON.parse(moving.player)
  assert.ok(x>JSON.parse(base.player)[0]+.3 && y>.3,moving.player)
  await capture('wide-touch')
  await cancel()
  const idle=await tick()
  assert.equal(JSON.parse(idle.player)[0],x)
  await visit(1,1)
  const star=await point('.Light',3)
  await touch('touchStart',star)
  await tick(6)
  const ring=()=>page.locator('.charge').evaluate(el=>parseFloat(getComputedStyle(el).strokeDashoffset))
  assert.ok(await ring()>40 && await ring()<90)
  await page.setViewportSize({width:844,height:366})
  assert.equal((await tick(2)).aim,'locked')
  await cancel()
  assert.equal((await tick()).light,'held')
  assert.equal(await ring(),100)
  await tap('[aria-label="Pause"]')
  await capture('wide-pause')
  await tap('[data-action=settings]')
  await tap('[data-tab=Controls]')
  await capture('wide-controls')
  await tap('[data-action=done]')
  await tap('[data-action=resume]')
  await page.keyboard.down('d')
  const moved=await tick()
  // Playwright forces the page to stay focused, suppressing native
  // visibilitychange even on CDP freeze. Exercise the DOM events explicitly.
  await page.evaluate(()=>document.dispatchEvent(new Event('freeze')))
  await client.send('Page.setWebLifecycleState',{state:'frozen'})
  await client.send('Page.setWebLifecycleState',{state:'active'})
  await page.evaluate(()=>document.dispatchEvent(new Event('resume')))
  assert.equal((await tick(2)).player,moved.player)
  await page.keyboard.up('d')
  await page.keyboard.down('a')
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  assert.equal((await tick(2)).player,moved.player)
  await page.keyboard.up('a')
  for(const [width,height] of [[390,844],[568,320],[320,480],[844,390]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>dispatchEvent(new Event('resize')))
    const state=await tick(3)
    assert.equal(state.width>state.height,width>height)
    await point('.Jump')
    await point('.Light')
    await capture('phone-'+width)
  }
  assert.deepEqual(errors,[])
  console.log('First frame, map, fifteen routes, multi-touch, charge, cancellation, tab freeze and rotation passed.')
} finally {await browser.close()}
