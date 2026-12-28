// Local Vite only. A disposable browser profile, simulated saves and no external traffic.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright'

const base=new URL(process.argv[2]??'http://127.0.0.1:5173/')
assert.ok(['127.0.0.1','localhost'].includes(base.hostname))
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
const output=process.env.CAPTURES
if(output)mkdirSync(output,{recursive:true})
try {
  const page=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  // An existing eleven-stage player with one planted flower. Serve every request
  // locally so the real menu, checkpoint and save paths run during the tour.
  let remote={revision:9,data:{v:1,unlockedLevel:12,checkpoint:null,
    flowers:['meadow-1'],planted:[{spot:'mushroom-a',flower:'meadow-1'}],awakened:['mushroom-a'],plantedAt:25}}
  const milestones=new Set()
  await page.route('**/api/**',r=>{
    const req=r.request()
    if(new URL(req.url()).pathname!=='/api/save'||!['GET','PUT'].includes(req.method())){
      errors.push('Unexpected request '+req.method()+' '+req.url())
      return r.abort()
    }
    if(req.method()==='PUT'){
      const {baseRevision,data}=req.postDataJSON()
      if(baseRevision!==remote.revision)return r.fulfill({status:409,json:remote})
      if(data.checkpoint)milestones.add(data.checkpoint.level+'-'+data.checkpoint.stone)
      remote={revision:baseRevision+1,data}
    }
    return r.fulfill({json:remote})
  })
  await page.addInitScript(({seed,quality})=>{
    if(!localStorage.getItem('elowisp.v2'))localStorage.setItem('elowisp.v2',JSON.stringify(seed))
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({muted:true,quality}))
    let callback,time=1
    window.requestAnimationFrame=fn=>{callback=fn;return 1}
    window.step=(ticks=1)=>{
      while(ticks>0){
        time+=Math.min(6,ticks)*1000/60
        callback(time)
        ticks-=6
      }
      return {...document.querySelector('canvas').dataset}
    }
  },{seed:{...remote,token:'b'.repeat(64),code:'ABCD2345WXYZ',queued:false},quality:process.env.QUALITY??'high'})
  // A manual frame burst must not hold the event loop while a real fetch
  // is waiting on the Playwright route. Yield on the very frame a milestone
  // is banked. Observe the acknowledgement before driving another input.
  const step=async(ticks=1)=>{
    let state
    do{
      const result=await page.evaluate(n=>{
        let view,queued=false
        const count=Math.min(n,30)
        let left=count
        do{
          const batch=Math.min(6,left)
          view=window.step(batch)
          left-=batch
          queued=JSON.parse(localStorage.getItem('elowisp.v2')).queued
        }while(left>0 && !queued)
        return {view,queued,spent:count-left}
      },ticks)
      if(result.queued){
        await page.waitForFunction(()=>!JSON.parse(localStorage.getItem('elowisp.v2')).queued,null,{polling:25})
      }
      state=result.view
      ticks-=result.spent
    }while(ticks>0)
    return state
  }
  const tour=async(level,stone)=>{
    const state=await page.evaluate(([l,i])=>{window.tour(l,i); return window.step(18)},[level,stone])
    assert.equal(state.level,'meadow-'+level)
    assert.equal(state.stone,String(stone))
    assert.equal(state.companion,'follow')
    assert.equal(state.light,'held')
    const [draws,tris]=state.stats.match(/\d+/g).map(Number)
    console.log('Journey',level,stone,state.stats,state.memory)
    assert.ok(draws<=100 && tris<=150000,state.stats)
    assert.deepEqual(errors,[])
  }
  const shot=async name=>{
    if(!output)return
    await page.screenshot({path:output+'/'+name+'.png',scale:'css'})
  }
  const tap=async name=>{
    const target=page.getByRole('button',{name,exact:true})
    await target.evaluate(row=>row.scrollIntoView({block:'center',behavior:'instant'}))
    const box=await target.boundingBox()
    assert.ok(box && box.width>=44 && box.height>=44,name)
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
    await step()
  }
  await page.goto(new URL('?level=12',base).href)
  await step(12)
  for(const [level,n] of [[12,4],[13,5],[14,6],[15,7]]){
    for(let stone=0;stone<n;stone++){
      await tour(level,stone)
      if(stone===0||stone===Math.floor(n/2)||stone===n-1)await shot(level+'-'+stone)
    }
  }
  // Use physical key states and real touch releases on the new mechanisms.
  async function move(x,z=0,jump=false){
    const state=await step()
    const [a,,b]=JSON.parse(state.player)
    const dx=x-a,dz=z-b
    const kx=dx>0?'d':'a',kz=dz>0?'s':'w'
    if(jump)await page.keyboard.press('Space')
    const diagonal=Math.round(Math.min(Math.abs(dx),Math.abs(dz))*Math.SQRT2*60/3.5)
    const straight=Math.round(Math.abs(Math.abs(dx)-Math.abs(dz))*60/3.5)
    if(diagonal){
      await page.keyboard.down(kx)
      await page.keyboard.down(kz)
      await step(diagonal)
      await page.keyboard.up(kx)
      await page.keyboard.up(kz)
    }
    if(straight){
      const k=Math.abs(dx)>Math.abs(dz)?kx:kz
      await page.keyboard.down(k)
      await step(straight)
      await page.keyboard.up(k)
    }
    const [u,,v]=JSON.parse((await step()).player)
    assert.ok(Math.hypot(x-u,z-v)<.16,'Missed '+[x,z]+' at '+[u,v])
  }
  async function stone(index,wait=1){
    const state=await step(wait)
    assert.equal(state.stone,String(index),state.level+' at '+state.player)
  }
  async function bloom(name){
    assert.equal((await step()).secret,'true',name)
    await shot(name)
  }
  async function light(count=1,wait=1){
    for(let i=0;i<count;i++){
      await tap('Light')
      await step(wait)
    }
  }
  async function companion(name='Stay',wait=95){
    await tap(name)
    assert.equal((await step(wait)).companion,name==='Stay'?'stay':'follow')
  }
  async function finish(level){
    const state=await step()
    assert.equal(state.level,'meadow-'+level)
    assert.equal(state.mission,'true')
    assert.equal(state.secret,'true')
    assert.equal(state.light,'held')
    await page.keyboard.down('d')
    await step(150)
    await page.keyboard.up('d')
    assert.ok(await page.locator('.finale').isVisible(),'Level '+level+' ending')
    assert.equal((await step(290)).level,'home')
    await shot('reward-'+level)
    assert.deepEqual(errors,[])
    console.log('Returned home from',level,'with flower')
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('elowisp.v2')).queued===false,null,{polling:50})
    assert.equal(remote.data.unlockedLevel,level+1)
    assert.equal(remote.data.checkpoint,null)
    assert.ok(remote.data.flowers.includes('meadow-'+level))
    assert.deepEqual(remote.data.planted,[{spot:'mushroom-a',flower:'meadow-1'}])
    await tap('Gate map')
    assert.match(await gate(level).getAttribute('aria-label'),/Completed, secret flower found$/)
    if(level===15){
      await shot('completed')
      await tap('Close map')
    }else await enter(level+1)
  }
  const gate=n=>page.locator('[data-gate="'+n+'"]')
  async function start(){
    await page.goto(base.href)
    assert.equal((await step()).level,'home')
    if(await page.getByRole('button',{name:'Start',exact:true}).isHidden())await page.touchscreen.tap(162,261)
    await tap('Start')
    await tap('Gate map')
  }
  async function enter(level){
    const label=await gate(level).getAttribute('aria-label')
    assert.match(label,/, Open$/)
    if(level<15)assert.ok(await gate(level+1).isDisabled())
    await tap(label)
    const next=await step(18)
    assert.equal(next.level,'meadow-'+level)
    assert.equal(next.stone,'0')
    assert.equal(next.secret,'false')
  }

  // No tours, teleporting or forced mission states between entrance and home.
  await start()
  await enter(12)
  await move(2.17,-.68)
  await tap('Light')
  await step(160)
  await shot('rain-bed')
  await move(4.35)
  await move(11,0,true)
  await stone(1)
  await move(11.8,-1)
  await light(2)
  await step(165)
  await move(11.8,-2.27)
  await shot('dewdrop-preview')
  await move(11.8,-6,true)
  await bloom('dewdrop')
  await move(11.8,-1)
  await light()
  await move(14.85)
  await light(1,110)
  await light(1,165)
  await move(18.21)
  await move(24.9,0,true)
  await stone(2)
  await move(25.79,.85)
  await light()
  await move(28.28,-1.29)
  await light(2)
  await companion('Stay',195)
  await move(29.98)
  await move(36,0,true)
  await companion('Come')
  await move(37.12)
  await stone(3)
  await move(42.23,.58)
  await companion()
  await step(194)
  await shot('rainflower')
  await companion('Come')
  await move(43.7)
  for(const x of [45.61,47.61,50.3]){
    await move(x,0,true)
    await step(20)
  }
  await finish(12)

  const grow=(n=1)=>light(n,30)
  async function leap(x,y,z=0){
    await move(x,z,true)
    const [,height]=JSON.parse((await step(32)).player)
    assert.ok(Math.abs(height-y)<.01,'Leaf at '+x+' expected '+y+' reached '+height)
  }
  // Grow the greenhouse staircase, reveal the balcony and power the roof.
  await move(3)
  await tap('Light')
  await step(32)
  await move(4.2,0,true)
  await step(30)
  await move(6.2,0,true)
  await step(15)
  await stone(1)
  await move(9.4)
  await grow(2)
  await leap(10.7,2.7)
  await leap(12.7,3.6)
  await move(13.5,-.56)
  await grow()
  await leap(14.68,4.5,-.56)
  await shot('amberheart-preview')
  await leap(14.68,5.4,-2.5)
  await move(14.68,-3.22)
  await bloom('amberheart')
  await move(14.68,-2.46)
  await leap(14.68,4.5,-.56)
  await move(13.5,-.56)
  await step(30)
  await grow()
  await move(21,-.56)
  await stone(2)
  await move(25.3)
  await step(24)
  await grow()
  await move(29.6)
  await stone(3)
  await companion()
  await move(30.6)
  await grow(2)
  await move(37.25)
  await grow()
  await leap(38.2,2.7)
  await leap(40.2,3.6)
  await move(40.6)
  await companion('Come',130)
  await stone(4)
  await move(43)
  await grow(2)
  await move(44.8)
  await grow(2)
  await leap(46.18,4.5)
  await leap(48,5.4)
  await move(49.2)
  await grow(2)
  await step(160)
  await move(51)
  await shot('seed-tree')
  await finish(13)

  // Follow the projected strips without jumping off their marked edges.
  async function trace(points){
    for(const [x,z] of points)await move(x,z)
    assert.equal((await step(120)).companion,'follow')
  }
  await tap('Stay')
  await step(90)
  await move(7)
  await shot('shadow')
  await move(11.55)
  await stone(1,130)
  await move(13,-1)
  await companion()
  await move(15.66,-1.45)
  await move(18,-3.83)
  await shot('crescent-preview')
  await trace([[19.88,-5.45],[20.45,-5.45]])
  await bloom('crescent')
  await move(18,-3.8)
  await move(15.6,-1.45)
  await move(13.5,1)
  await companion()
  await trace([[15.66,1.15],[17.65,2.32],[19.1,2.6],[20.55,2.32],[22.55,1.15],[23.7,0]])
  await stone(2)
  await move(25)
  await light()
  await companion()
  await trace([[27.8,-.6],[29.9,-1.95],[31.72,-1.1],[32.5,-1.1]])
  await stone(3)
  await light(2)
  await companion()
  await trace([[33.28,-1.1],[35.36,.98],[37.42,1.1],[38.6,0]])
  await stone(4)
  await companion()
  await trace([[41.56,0],[43.88,-1.18],[46.87,.73],[48.86,0],[50,0]])
  await move(51.4,-.4)
  await companion()
  await light(2)
  await move(52.16,1.23)
  await step(160)
  await shot('moths')
  await move(53.3)
  await stone(5)
  await finish(14)

  // Record both routes, recover the three fragments and cross with the echo.
  await move(1.7)
  await tap('Light')
  await move(4.43)
  await tap('Light')
  await step(41)
  await shot('echo')
  await step(60)
  await move(12.3)
  assert.equal((await step()).stone,'1')
  await tap('Light')
  await move(14.64,1.53)
  await move(17.42,1.81)
  await tap('Light')
  await step(200)
  await move(17.42,5.2)
  await shot('memory-preview')
  await move(17.42,7.8)
  await bloom('memory')
  await move(17.42,1.81)
  await move(12.3)
  // Erase the optional recording and replace it with the main sequence.
  await light(2)
  await move(14.64,-1.48)
  await move(17.42,-.46)
  await light(1,200)
  await move(18)
  await move(23)
  await stone(2)
  await move(25,-1.2)
  await light()
  await move(25)
  await move(31)
  await stone(3)
  await move(32.57,1.22)
  await light(2)
  await move(32.57)
  await move(39)
  await stone(4)
  await move(41,-1.2)
  await light()
  await move(41)
  await move(47)
  await stone(5)
  await move(48.21)
  await tap('Light')
  await move(49.9,1.48)
  await move(51.6,-.38)
  await move(53.42,1.4)
  await tap('Light')
  await step(232)
  await tap('Stay')
  await step(90)
  await move(54)
  await move(59.3)
  await step(142)
  await shot('first-dawn')
  assert.equal((await step(219)).mission,'true')
  await move(62)
  assert.equal((await step()).stone,'6')
  await finish(15)
  await start()
  for(const [level,last] of [[12,3],[13,4],[14,5],[15,6]]){
    assert.match(await gate(level).getAttribute('aria-label'),/Completed, secret flower found$/)
    for(let i=1;i<=last;i++)assert.ok(milestones.has('meadow-'+level+'-'+i),'Checkpoint '+level+'/'+i)
  }
  await tap('Close map')
  await page.goto(new URL('?forest&wing=31.1',base).href)
  await step(120)
  await shot('lantern')
  for(const [width,height] of [[390,844],[412,915],[430,932],[768,1024],[844,390],[1920,1080]]){
    await page.setViewportSize({width,height})
    // The asynchronous resize clears WebGL. Wait for the new drawing buffer
    // before advancing the manual clock or a first landscape frame can be black.
    await page.waitForFunction(([w,h])=>{
      const canvas=document.querySelector('canvas')
      return innerWidth===w && innerHeight===h && Math.abs(canvas.width-canvas.height*w/h)<3
    },[width,height],{polling:20})
    await step()
    for(const n of [12,13,14,15]){
      await tour(n,n===12?3:2)
      if(width===844)await shot('wide-'+n)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
