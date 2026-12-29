// Real mobile controls on a local build or the public release. Never send
// profile or save traffic. No development URLs, query flags or scene edits.
import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const origin=new URL(process.argv[2]||'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(origin.hostname)||
  origin.href==='https://elowisp.arasher1200.workers.dev/')
const dir=process.argv[3]
if(dir)mkdirSync(dir,{recursive:true})
const endpoint=process.env.HTTPS_PROXY||process.env.https_proxy
const proxy=endpoint && origin.protocol==='https:'?new URL(endpoint):null
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  proxy:proxy?{server:proxy.origin,username:decodeURIComponent(proxy.username),
    password:decodeURIComponent(proxy.password)}:undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
const errors=[]
const routes=['River','Wind','Moth','Glowing Forest','Crystal Cave','Frozen Forest',
  'Tree of Life','Still Marsh','Wind Cliffs','Echo Cavern','Dawn Summit','Rain Gardens','Amber Conservatory','Moonshadow Observatory','Sea of Memories']
try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,
    isMobile:true,hasTouch:true,serviceWorkers:'block'})
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const profile={revision:1,data:{v:1,unlockedLevel:routes.length+1,checkpoint:null,
    flowers:routes.map((_,i)=>'meadow-'+(i+1)),planted:[],awakened:[],plantedAt:0}}
  await page.route('**/*',r=>{
    const req=r.request(),url=new URL(req.url())
    if(url.origin!==origin.origin)return r.abort()
    if(url.pathname.startsWith('/api/')){
      if(req.method()!=='GET')errors.push('Unexpected progress write')
      return r.fulfill({json:profile})
    }
    return req.method()==='GET'?r.continue():r.abort()
  })
  await page.addInitScript(data=>{
    localStorage.setItem('elowisp.v2',JSON.stringify({...data,token:'b'.repeat(64),code:'ABCD2345WXYZ',queued:false}))
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
    let frame,time=100
    const pixel=new Uint8Array(4)
    window.requestAnimationFrame=run=>{frame=run;return 1}
    window.advance=count=>{
      while(count--)frame(time+=100)
      const canvas=document.querySelector('canvas')
      const gl=canvas.getContext('webgl2')
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return {...canvas.dataset}
    }
  },profile)
  const tick=async(n=1)=>{
    const state=await page.evaluate(count=>window.advance(count),n)
    const [calls,triangles]=state.stats.match(/\d+/g).map(Number)
    assert.ok(calls<=100 && triangles<=150000,state.stats)
    assert.deepEqual(errors,[])
    return state
  }
  const tap=async selector=>{
    const el=page.locator(selector)
    await el.evaluate(button=>button.scrollIntoView({block:'center',behavior:'instant'}))
    const box=await el.boundingBox()
    assert.ok(box && box.width>=44 && box.height>=44,selector)
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  }
  const shot=async name=>{
    if(dir)await page.screenshot({path:dir+'/'+name+'.png',animations:'disabled',scale:'css'})
  }
  assert.equal((await page.goto(origin.href)).status(),200)
  await tick()
  if(await page.locator('[data-action=start]').isHidden())await page.touchscreen.tap(162,261)
  await shot('title')
  await tap('[data-action=start]')
  await tick(2)
  await shot('home')
  const client=await page.context().newCDPSession(page)
  const touch=(type,touchPoints=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const destinations=[...routes,'Luminous Caverns','Crimson Silk','Astral Ocean','Ember Depths']
  for(let i=1;i<=destinations.length;i++){
    const rank=i>15?i-4:i
    await tap('.wayfinder')
    assert.equal(await page.locator('[data-gate]').count(),destinations.length)
    const selector='[data-gate="'+i+'"]'
    const label=await page.locator(selector).getAttribute('aria-label')
    assert.ok(label.startsWith(destinations[i-1]+(i<=11?', Completed':', Open')),label)
    await tap(selector)
    const scene=await tick(2)
    if(scene.level){
      assert.equal(scene.level,'meadow-'+rank)
      assert.equal(scene.route==='depths',i>15)
    }
    assert.ok(await page.locator('.wayfinder').isHidden(),label)
    if(i<=3 || i>=12)await shot('arrival-'+i)
    const walk=async(dx,dz)=>{
      await touch('touchStart',[{x:90,y:660,id:1}])
      await touch('touchMove',[{x:90+dx,y:660+dz,id:1}])
      const result=await tick(2)
      await touch('touchEnd')
      return result
    }
    const leave=async capture=>{
      await walk(-45,-45)
      assert.ok(await page.locator('.gate-fade').isVisible(),label)
      if(capture && i===1)await shot('crossing')
      const returned=await tick(6)
      assert.ok(await page.locator('.gate-fade').isHidden(),label)
      assert.ok(await page.locator('.wayfinder').isVisible(),label)
      if(returned.level)assert.equal(returned.level,'home')
      if(capture && (i<=3 || i>=12))await shot('return-'+i)
      return returned
    }
    const returned=await leave(true)
    // Walk back through the forest arch without opening the map.
    const replay=await walk(0,-60)
    if(replay.level){
      assert.equal(replay.level,'meadow-'+rank)
      assert.equal(replay.route,scene.route)
    }
    assert.ok(await page.locator('.wayfinder').isHidden(),label)
    await tick(2)
    await leave(false)
    console.log(i,destinations[i-1],scene.stats,returned.stats)
  }
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('elowisp.v2')).data),profile.data)
  assert.deepEqual(errors,[])
  console.log('All nineteen selections, direct entries and touch returns passed, simulated profile unchanged')
}finally{await browser.close()}
