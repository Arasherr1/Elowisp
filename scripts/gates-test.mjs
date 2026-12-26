// Real gate crossings against local Vite. Only the initial profile and the
// Worker are fixtures. No scene overrides, position setters or forced wins.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const url=new URL(process.argv[2]||'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
const errors=[]
async function start(unlockedLevel,checkpoint){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const remote={revision:1,data:{v:1,unlockedLevel,checkpoint,flowers:[],planted:[],awakened:[],plantedAt:0}}
  await page.route('**/api/**',route=>{
    const req=route.request()
    if(req.method()==='PUT'){
      const {data,baseRevision}=req.postDataJSON()
      assert.equal(baseRevision,remote.revision)
      remote.revision++
      remote.data=data
    }
    return route.fulfill({json:remote})
  })
  await page.addInitScript(seed=>{
    localStorage.setItem('elowisp.v2',JSON.stringify({...seed,token:'b'.repeat(64),code:'ABCD2345WXYZ',queued:false}))
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
    let frame,t=100,submitted=0
    const pixel=new Uint8Array(4)
    window.requestAnimationFrame=fn=>{frame=fn;return 1}
    window.advance=async n=>{
      const canvas=document.querySelector('canvas')
      while(n--){
        frame(t+=100)
        // Bound the SwiftShader command queue and let pending save responses
        // run between batches without changing the simulated game clock.
        if(++submitted%4===0){
          const gl=canvas.getContext('webgl2')
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
          await new Promise(resolve=>setTimeout(resolve,0))
        }
      }
      return {...canvas.dataset}
    }
  },remote)
  const tick=(n=1)=>page.evaluate(n=>window.advance(n),n)
  const hold=async(keys,n)=>{
    for(const key of keys)await page.keyboard.down(key)
    const state=await tick(n)
    for(const key of keys)await page.keyboard.up(key)
    return state
  }
  const tap=async selector=>{
    const box=await page.locator(selector).boundingBox()
    assert.ok(box,selector)
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  }
  const client=await page.context().newCDPSession(page)
  const steer=async(dx,dz,n)=>{
    const send=(type,touchPoints=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[{x:90,y:660,id:1}])
    await send('touchMove',[{x:90+dx,y:660+dz,id:1}])
    const state=await tick(n)
    await send('touchEnd')
    return state
  }
  const shot=async name=>{
    if(process.argv[3])await page.screenshot({path:process.argv[3]+'/'+name+'.png',scale:'css',animations:'disabled'})
  }
  const saved=async()=>{
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('elowisp.v2')).revision===2,null,{polling:100})
    assert.equal(remote.revision,2)
    const local=await page.evaluate(()=>JSON.parse(localStorage.getItem('elowisp.v2')).data)
    assert.deepEqual(remote.data,local)
    return local
  }
  await page.goto(url.href)
  assert.equal((await tick()).level,'home')
  if(await page.locator('[data-action=start]').isHidden())await page.touchscreen.tap(162,261)
  await tap('[data-action=start]')
  await tick()
  return {page,tick,steer,tap,hold,shot,saved,remote}
}

try{
  {
    const checkpoint={level:'meadow-2',stone:3}
    const {page,tick,steer,tap,hold,shot,saved,remote}=await start(3,checkpoint)
    await shot('forest')
    assert.equal((await steer(27,-49,3)).level,'meadow-1')
    await tick(3)
    await shot('entrance')
    assert.equal((await steer(-45,-45,2)).level,'meadow-1')
    assert.ok(await page.locator('.gate-fade').isVisible())
    assert.equal((await tick(2)).level,'home')
    // Pause during fade-in must not leave the menu behind an opaque curtain.
    await page.keyboard.press('Escape')
    await tick(3)
    assert.ok(await page.locator('.gate-fade').isHidden())
    assert.ok(await page.locator('[data-action=resume]').isVisible())
    await page.keyboard.press('Escape')
    const returned=await tick(6)
    assert.equal(returned.level,'home')
    assert.deepEqual(JSON.parse(returned.player),[1.56,0,1.16])
    assert.equal(remote.revision,1)
    await shot('return')
    console.log('Touch entry, short fade, pause mid-transition and return without a save passed.')

    await tap('.wayfinder')
    await tap('[data-gate="3"]')
    assert.equal((await tick(3)).level,'meadow-3')
    await tap('.Light')
    assert.equal((await tick()).light,'held')
    // Tap the side wall, wait for the ram, then collect the flower on foot.
    await page.touchscreen.tap(352,486)
    assert.equal((await tick()).light,'flight')
    assert.deepEqual(JSON.parse((await tick(10)).orb),[4.7,-1.4])
    await tick(16)
    await hold('w',4)
    await hold('d',17)
    await tick()
    assert.ok(await page.locator('.flowers').isVisible())
    await shot('flower')
    await hold('a',19)
    const forest=await tick(9)
    assert.equal(forest.level,'home')
    const [x,,z]=JSON.parse(forest.player)
    assert.ok(x===4 && Math.abs(z-1.36)<1e-6)
    const data=await saved()
    assert.equal(data.unlockedLevel,3)
    assert.deepEqual(data.checkpoint,checkpoint)
    assert.deepEqual(data.flowers,['meadow-3'])
    await shot('flower-return')
    console.log('New flower banked once locally and remotely on walk-out. Checkpoint and unlocks intact.')

    // Intentionally step into the same gate again and stand in the ram's lane.
    assert.equal((await steer(0,-60,2)).level,'meadow-3')
    await tick(2)
    await tap('.Light')
    await tick()
    await hold('d',12)
    await hold('s',1)
    await hold('e',4)
    assert.equal((await tick()).light,'flight')
    await tick(11)
    assert.match(await page.locator('.guide [role=status]').textContent(),/ram’s path/)
    await shot('warning')
    const bump=await tick(11)
    assert.equal(bump.light,'ground')
    await shot('bump')
    const after=await tick(6)
    assert.deepEqual(JSON.parse(after.orb),[6.85,0])
    assert.ok(JSON.parse(after.player)[0]>3)
    await shot('wall-open')
    assert.ok(JSON.parse((await hold('d',13)).player)[0]>7.5)
    console.log('Re-entry, charge warning, knockback and crossing the broken wall passed.')
    await page.close()
  }
  {
    const {page,tick,steer,shot,saved}=await start(1,{level:'meadow-1',stone:6})
    // Enter by walking so the parked forest actor is still inside the trigger.
    const spawn=await steer(27,-49,3)
    assert.equal(spawn.level,'meadow-1')
    assert.equal(JSON.parse(spawn.player)[0],44)
    await steer(60,0,8)
    await tick(8)
    assert.ok(await page.locator('.finale').isVisible())
    await shot('complete')
    await tick(19)
    const state=await tick(12)
    assert.equal(state.level,'home')
    assert.deepEqual(JSON.parse(state.player),[1.56,0,1.16])
    await shot('after-completion')
    const data=await saved()
    assert.equal(data.unlockedLevel,2)
    assert.equal(data.checkpoint,null)
    assert.equal((await steer(0,-60,2)).level,'meadow-1')
    assert.equal(JSON.parse((await tick()).player)[0],0)
    console.log('Natural end, no automatic re-entry, one unlock and deliberate replay passed.')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
