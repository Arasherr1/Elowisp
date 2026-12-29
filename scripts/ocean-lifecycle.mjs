// Local Vite only. Pass a second argument for native WebGL frames and a landscape HUD check.
// CHROMIUM_PATH=/usr/bin/chromium node scripts/ocean-lifecycle.mjs http://127.0.0.1:5173/ /tmp/farewell
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {chromium} from 'playwright'

const base=new URL(process.argv[2]??'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1'].includes(base.hostname))
const output=process.argv[3]
if(output)mkdirSync(output,{recursive:true})
const portrait={width:360,height:640},landscape={width:640,height:360}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)

// Isolate a ferry ride and the departure from route verification. Use the
// real simulation, completion, controls, drawing buffer and scene disposal.
const hooks=`
import {setSettings as configure} from '/src/game/settings.ts'
data.unlockedLevel=14
window.configure=configure
window.lift=()=>{
  const d=run.journey,span=d.spans[2]
  d.reset(span.index)
  run.player.reset(span.launch,span.launch.y)
  span.active=true
  d.motion(1/60,{jump:true,x:0,z:0,light:false,release:false,aimX:0,aimZ:0})
  snap=true
}
window.shore=()=>{
  if(run?.journey?.kind!==2 || closing)throw Error('Expected a playable Ocean run')
  run.journey.reset(4)
  run.stone=2
  run.time=7
  run.player.reset(run.exit,run.exit.y)
  run.light.take(run.player)
  snap=true
}
window.ocean=()=>{
  const {memory,render}=renderer.info
  const singer=meadow?.scene.getObjectByName('tide-singer')
  const ferry=meadow?.scene.getObjectByName('bell-ferry')
  return {
    level:canvas.dataset.level,quality:quality.tier,view:[canvas.width,canvas.height],
    stamp:data.depths?.[2],rank:data.unlockedLevel,overlay:!finale.hidden,
    paused:suspended,hold:hold.textContent,duration:closing?.duration,seconds,
    camera:camera.matrixWorld.toArray(),pose:singer?.matrixWorld.toArray(),
    age:singer?.userData.farewell,clock:singer?.material.uniforms.clock.value,
    rider:JSON.parse(canvas.dataset.player),ride:run?.journey.ride,
    bell:ferry?.visible?[ferry.position.x,ferry.position.y+.73*ferry.scale.y,ferry.position.z]:null,
    frame:render.frame,calls:render.calls,triangles:render.triangles,memory,
    error:renderer.getContext().getError()
  }
}
`
const errors=[]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout:180000})
try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:portrait,deviceScaleFactor:2,serviceWorkers:'block'})
  page.setDefaultTimeout(180000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url())
    if(url.origin!==base.origin||url.pathname.startsWith('/api/')||req.method()!=='GET'){
      errors.push('Blocked '+url.pathname)
      return route.abort()
    }
    if(url.pathname==='/src/main.ts'){
      const response=await route.fetch({maxRedirects:0,timeout:180000})
      return route.fulfill({response,body:await response.text()+hooks})
    }
    return route.continue()
  })
  await page.addInitScript(()=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({muted:true,quality:'high'}))
    let ms=100,frame
    window.requestAnimationFrame=fn=>(frame=fn,1)
    window.advance=({ticks,capture})=>{
      // At most six 60 Hz updates per animation frame, just like a busy browser.
      while(ticks>0){
        const step=Math.min(6,ticks)
        frame(ms+=1000*step/60)
        ticks-=step
      }
      const state=window.ocean()
      // Read synchronously before the browser clears the drawing buffer.
      const png=capture?document.querySelector('canvas').toDataURL().split(',')[1]:null
      return {state,png}
    }
  })
  await page.goto(new URL('?level=14&depths&stone=2',base).href)
  const tick=async (ticks=1,name)=>{
    const {state:s,png}=await page.evaluate(args=>window.advance(args),{ticks,capture:!!(name&&output)})
    assert.deepEqual(errors,[])
    assert.equal(s.error,0)
    assert.ok(s.calls>0&&s.calls<=100&&s.triangles<=150000,JSON.stringify(s))
    assert.ok(s.camera.every(Number.isFinite))
    if(png)writeFileSync(join(output,name+'.png'),Buffer.from(png,'base64'))
    if(name)console.log(name,s.view,s.seconds,s.calls,s.triangles,s.memory)
    return s
  }
  const tap=async selector=>{
    const point=await page.locator(selector).evaluate(button=>{
      const r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(document.elementFromPoint(x,y)!==button)throw Error('Unreachable '+button.textContent)
      return {x,y}
    })
    await page.touchscreen.tap(point.x,point.y)
  }
  const rotate=async view=>{
    await page.setViewportSize(view)
    await page.evaluate(()=>dispatchEvent(new Event('resize')))
  }
  const begin=async mode=>{
    await page.evaluate(mode=>{
      window.configure({reducedMotion:mode==='motion',reducedEffects:mode==='effects'})
      window.shore()
    },mode)
    const s=await tick()
    assert.equal(s.duration,mode?2.6:4.8)
    assert.equal(s.seconds,0)
    assert.deepEqual(s.stamp,{stone:3,flower:false})
    assert.equal(s.rank,15)
    assert.ok(s.overlay&&!s.paused)
    return s
  }
  const home=s=>{
    assert.equal(s.level,'home')
    assert.ok(!s.overlay&&!s.duration&&!s.paused)
    assert.deepEqual(s.stamp,{stone:3,flower:false})
    return s.memory
  }
  const replay=async()=>{
    await page.evaluate(()=>{
      window.configure({reducedMotion:false,reducedEffects:false})
      window.tour(14,2,true)
    })
    return tick()
  }

  const entry=await tick()
  assert.equal(entry.stamp,undefined)
  await page.evaluate(()=>window.lift())
  for(const ticks of [1,75,75]){
    const s=await tick(ticks)
    assert.ok(s.ride>0&&s.ride<1&&s.bell)
    s.bell.forEach((v,i)=>close(v,s.rider[i]))
  }
  assert.equal((await tick(4)).bell,null)
  console.log('Ferry supports rider at launch, crest and landing')

  const first=await begin()
  const early=await tick(12,'01-salute')
  assert.deepEqual(early.view,[720,1280])
  close(early.age,.2/4.8)
  await tap('.finale .hold')
  const paused=await tick(6)
  assert.ok(paused.paused&&paused.hold==='Resume')
  assert.equal(paused.frame,early.frame)
  await rotate(landscape)
  const wide=await tick()
  assert.deepEqual(wide.view,[1280,720])
  assert.deepEqual(wide.pose,early.pose)
  assert.equal(wide.seconds,early.seconds)
  await tap('.finale .hold')
  const turn=await tick(60,'02-turn')
  if(output)await page.screenshot({path:join(output,'02-turn-hud.png')})
  close(turn.seconds,1.2)
  assert.notDeepEqual(turn.pose,early.pose)
  await page.keyboard.press('p')
  await page.evaluate(()=>window.configure({quality:'low'}))
  const held=await tick(6)
  assert.ok(held.paused)
  assert.equal(held.quality,'high')
  assert.equal(held.clock,turn.clock)
  await page.keyboard.press('p')
  const mid=await tick(72,'03-bank')
  close(mid.age,.5)
  await rotate(portrait)
  const dive=await tick(54,'04-dive')
  close(dive.seconds,3.3)
  const last=await tick(78,'05-departure')
  close(last.seconds,4.6)
  assert.ok(last.pose[14]<first.pose[14]-5)
  assert.equal(last.quality,'high')
  const returned=await tick(14)
  const memory=home(returned)
  assert.equal(returned.quality,'low')
  console.log('Ordinary return, rotation, touch and keyboard pause, deferred High → Low',memory)

  const again=await replay()
  await begin()
  const repeat=await tick(144)
  assert.deepEqual(repeat.pose,mid.pose)
  assert.equal(repeat.clock,mid.clock)
  await page.keyboard.press('Escape')
  assert.deepEqual(home(await tick()),memory)
  console.log('Replayed bank matches at Low, Escape returns to forest')
  for(const mode of ['motion','effects']){
    assert.deepEqual((await replay()).memory,again.memory)
    const beginReduced=await begin(mode)
    const held=await tick(126)
    assert.equal(held.clock,0)
    assert.deepEqual(held.pose,beginReduced.pose)
    assert.deepEqual(held.camera,beginReduced.camera)
    if(mode==='effects'){
      await page.keyboard.press('p')
      assert.ok((await tick()).paused)
      await tap('.finale button:not(.hold)')
    }
    assert.deepEqual(home(await tick(mode==='motion'?32:1)),memory)
    console.log('Reduced',mode,mode==='motion'?'natural return':'touch Skip while paused')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
