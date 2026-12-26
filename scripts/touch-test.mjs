// Run against Vite. Step the fixed simulation clock so even software WebGL
// holds the star for the intended duration. No players or saves are created.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const page=await browser.newPage({viewport:{width:390,height:705},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  page.setDefaultTimeout(90_000)
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    let queue=[],now=0
    window.requestAnimationFrame=cb=>queue.push(cb)
    window.step=(ms=100)=>{
      now+=ms
      const callbacks=queue
      queue=[]
      for(const cb of callbacks)cb(now)
      return {...document.querySelector('canvas').dataset}
    }
  })
  const client=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const tick=(ms=100)=>page.evaluate(ms=>window.step(ms),ms)
  const origin=process.argv[2]||'http://127.0.0.1:5173/'
  const restart=async()=>{
    await page.goto(new URL('?level=1&stone=1',origin).href)
    assert.equal((await tick()).light,'held')
  }
  const capture=async name=>{
    if(process.argv[3])await page.screenshot({path:process.argv[3]+'/'+name+'.png'})
  }
  const land=async()=>{
    let state
    for(let i=0;i<7;i++)state=await tick()
    assert.equal(state.light,'ground')
    assert.deepEqual(JSON.parse(state.orb),[10.2,0])
  }
  await restart()
  const stick={x:80,y:563,id:1},star={x:341,y:566,id:2}
  await touch('touchStart',stick)
  await touch('touchMove',{...stick,x:113})
  const moved=await tick()
  assert.ok(JSON.parse(moved.player)[0]>4.8)
  assert.deepEqual(await page.evaluate(()=>{
    const zone=document.querySelector('.move-zone')
    return [zone.classList.contains('held'),getComputedStyle(zone).backgroundColor,zone.firstChild.hidden]
  }),[true,'rgba(0, 0, 0, 0)',false])
  await capture('joystick')
  await touch('touchEnd')
  await tick()
  await touch('touchStart',star)
  await touch('touchMove',{...star,x:331,y:560})
  for(let i=0;i<3;i++)await tick()
  assert.equal((await tick()).aim,'locked')
  await capture('aim')
  for(let i=0;i<11;i++)assert.equal((await tick()).aim,'locked')
  await touch('touchEnd')
  assert.equal((await tick()).light,'flight')
  await land()
  await restart()
  await page.touchscreen.tap(230,280)
  assert.equal((await tick()).light,'held','tapping empty sky should do nothing')
  await page.touchscreen.tap(280,401)
  assert.equal((await tick()).light,'flight','tap the gold stone to throw')
  await land()
  await capture('landing')
  // The side stone projects onto the joystick area. A drag and return over
  // the same stone must not count as a tap, but a stationary tap should.
  await page.goto(new URL('?level=1&stone=4',origin).href)
  assert.equal((await tick()).light,'held')
  const side={x:90,y:356,id:1}
  await touch('touchStart',side)
  await touch('touchMove',{...side,x:125})
  await touch('touchMove',side)
  await touch('touchEnd')
  assert.equal((await tick()).light,'held')
  await page.touchscreen.tap(side.x,side.y)
  assert.equal((await tick()).light,'flight')
  for(let i=0;i<7;i++)await tick()
  assert.deepEqual(JSON.parse((await tick()).orb),[20,-4])
  assert.deepEqual(errors,[])
  console.log('Portrait joystick, thumb jitter, full hold, empty tap and stone taps on both halves passed.')
}finally{await browser.close()}
