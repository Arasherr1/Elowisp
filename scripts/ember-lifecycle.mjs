// Local Vite only. Run with CHROMIUM_PATH=/usr/bin/chromium node scripts/ember-lifecycle.mjs http://127.0.0.1:5188/
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const base=new URL(process.argv[2]??'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1'].includes(base.hostname))
const portrait={width:320,height:540},landscape={width:540,height:320}
const dt=1/60
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)

// Seed the player just inside the gate on the current run. Let Run.update,
// celebrate, the game loop and leave handle the actual transitions.
const hooks=`
import {setSettings as configure} from '/src/game/settings.ts'
const firstRun=run
data.unlockedLevel=15
window.configure=configure
window.fixture=name=>{
  if(name!=='end'||!meadow.ember||closing)throw Error('Expected a playable Ember run')
  run.journey.reset(4)
  run.stone=2
  run.player.reset(run.exit,run.exit.y)
  run.light.take(run.player)
  snap=true
}
window.inspectEmber=()=>{
  const {memory,render,programs}=renderer.info
  const d=meadow?.ember
  return {
    sameRun:run===firstRun,tier:d?.tier,quality:quality.tier,
    level:canvas.dataset.level,route:canvas.dataset.route,
    puzzle:run&&[canvas.dataset.player,run.stone,run.journey.progress,run.journey.friend.state,run.light.mode,run.flower],
    duration:closing?.duration,seconds:closing&&seconds,paused:suspended,calm:d?.calm,
    pose:d?.pose,age:d?.age.value,time:run?.time,view:[canvas.width,canvas.height],
    camera:camera.matrixWorld.toArray(),hold:hold.textContent,line:!finale.querySelector('p').hidden,
    overlay:!finale.hidden,stamp:data.depths?.[3],rank:data.unlockedLevel,
    frame:render.frame,calls:render.calls,error:renderer.getContext().getError(),
    counts:{...memory,programs:programs.length}
  }
}
`
const errors=[]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:portrait,deviceScaleFactor:1,serviceWorkers:'block'})
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url())
    if(url.origin!==base.origin||url.pathname.startsWith('/api/')||req.method()!=='GET'){
      errors.push('Blocked '+url.pathname)
      return route.abort()
    }
    if(url.pathname==='/src/main.ts'){
      const response=await route.fetch()
      return route.fulfill({response,body:await response.text()+hooks})
    }
    return route.continue()
  })
  await page.addInitScript(()=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({muted:true,quality:'low'}))
    localStorage.setItem('elowisp.paths','depths')
    let ms=100,frame
    window.requestAnimationFrame=fn=>(frame=fn,1)
    window.tick=delta=>{
      frame(ms+=delta*1000)
      return window.inspectEmber()
    }
  })
  await page.goto(new URL('?level=15&depths&stone=2',base).href)
  const tick=async(delta=dt)=>{
    const state=await page.evaluate(delta=>window.tick(delta),delta)
    assert.deepEqual(errors,[])
    assert.equal(state.error,0)
    assert.ok(state.calls>0)
    return state
  }
  const rotate=async view=>{
    await page.setViewportSize(view)
    await page.evaluate(()=>dispatchEvent(new Event('resize')))
    const state=await tick()
    assert.deepEqual(state.view,[view.width,view.height])
    assert.ok(state.camera.every(Number.isFinite))
    return state
  }
  const tap=async selector=>{
    const point=await page.locator(selector).evaluate(button=>{
      const r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(document.elementFromPoint(x,y)!==button)throw Error('Unreachable '+button.textContent)
      return {x,y}
    })
    await page.touchscreen.tap(point.x,point.y)
  }
  const begin=async mode=>{
    await page.evaluate(mode=>{
      window.configure({reducedMotion:mode==='motion',reducedEffects:mode==='effects'})
      window.fixture('end')
    },mode)
    const first=await tick()
    assert.deepEqual(first.stamp,{stone:3,flower:false})
    assert.equal(first.rank,16)
    assert.equal(first.seconds,0)
    const state=await tick()
    close(state.seconds,dt)
    assert.equal(state.duration,mode?6:34)
    assert.equal(state.calm,!!mode)
    assert.ok(state.overlay&&!state.line&&!state.paused)
    assert.equal(state.hold,'Pause')
    return state
  }
  const finish=async duration=>{
    const before=await page.evaluate(()=>window.inspectEmber())
    // Advance the real visible-time loop up to the final frame, then let
    // the next ordinary animation callback finish without using Skip.
    const last=await tick(duration-before.seconds-dt/2)
    close(last.seconds,duration-dt/2)
    assert.ok(last.overlay&&last.line)
    return tick()
  }
  const home=state=>{
    assert.equal(state.level,'home')
    assert.ok(!state.overlay&&!state.duration&&!state.paused)
    assert.deepEqual(state.stamp,{stone:3,flower:false})
  }

  const tiers=['low','medium','high','ultra']
  let puzzle
  for(const quality of [...tiers,'high','medium','low']){
    await page.evaluate(quality=>window.configure({quality}),quality)
    const state=await tick()
    assert.equal(state.quality,quality)
    assert.equal(state.tier,tiers.indexOf(quality))
    assert.ok(state.sameRun)
    puzzle??=state.puzzle
    assert.deepEqual(state.puzzle,puzzle)
    assert.equal(state.puzzle[1],2)
    assert.equal(state.stamp,undefined)
  }
  console.log('Same run at stone 2, Low → Medium → High → Ultra → High → Medium → Low')
  const start=await begin()
  const live=await tick(12)
  close(live.age,start.seconds+12)
  await tap('.finale .hold')
  const paused=await tick(5)
  assert.equal(paused.hold,'Resume')
  assert.ok(paused.paused)
  assert.equal(paused.frame,live.frame)
  const wide=await rotate(landscape)
  assert.ok(wide.frame>paused.frame)
  assert.notDeepEqual(wide.camera,live.camera)
  assert.deepEqual(wide.pose,live.pose)
  assert.equal(wide.seconds,live.seconds)
  assert.equal(wide.time,live.time)
  await tap('.finale .hold')
  const moving=await tick()
  close(moving.seconds,live.seconds+dt)
  const upright=await rotate(portrait)
  close(upright.seconds,moving.seconds+dt)
  await page.keyboard.press('p')
  const held=await tick(3)
  assert.ok(held.paused)
  assert.equal(held.age,upright.age)
  await page.keyboard.press('p')
  const resumed=await tick()
  close(resumed.age,held.age+dt)

  // Headless Chromium keeps the page focused. Exercise the DOM signal and
  // an explicit hidden callback, then simulate a long gap without callbacks.
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const hidden=await tick(10)
  assert.equal(hidden.frame,resumed.frame)
  assert.equal(hidden.seconds,resumed.seconds)
  await page.evaluate(()=>{
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const visible=await tick(60)
  close(visible.age,resumed.age+dt)
  close(visible.time,resumed.time+dt)
  const returned=await finish(start.duration)
  home(returned)
  console.log('Touch and P, paused and live rotation, visibility, natural 34 s return',returned.counts)

  let entry
  for(const mode of ['skip','motion','effects']){
    await page.evaluate(()=>{
      window.configure({reducedMotion:false,reducedEffects:false})
      document.querySelector('.wayfinder').click()
    })
    const gate=page.locator('.atlas[open] [data-destination="depths.ember-depths"]')
    assert.equal(await gate.getAttribute('aria-label'),'Ember Depths, Completed')
    await gate.evaluate(button=>button.click())
    const replay=await tick()
    assert.equal(replay.route,'depths')
    assert.equal(replay.level,'meadow-15')
    assert.equal(replay.puzzle[1],0)
    assert.equal(replay.age,-1)
    entry??=replay.counts
    assert.deepEqual(replay.counts,entry)
    const end=await begin(mode==='skip'?undefined:mode)
    let result
    if(mode==='skip'){
      await tick(1)
      await page.keyboard.press('p')
      assert.equal((await tick()).paused,true)
      await tap('.finale button:not(.hold)')
      result=await tick()
    }else{
      const a=await tick(2),b=await tick(1)
      assert.deepEqual(a.camera,b.camera)
      assert.equal(b.line,false)
      result=await finish(end.duration)
    }
    home(result)
    assert.deepEqual(result.counts,returned.counts)
    console.log(mode,end.duration+' s','entry',entry,'home',result.counts)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
