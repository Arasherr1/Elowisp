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
  // An existing rank-12 player with one planted flower. Serve every request
  // locally so the real menu, checkpoint and save paths run during the tour.
  let remote={revision:9,data:{v:1,unlockedLevel:12,checkpoint:{level:'meadow-12',stone:3},
    flowers:['meadow-1'],planted:[{spot:'mushroom-a',flower:'meadow-1'}],awakened:['mushroom-a'],plantedAt:25}}
  const milestones=new Set()
  page.setDefaultTimeout(120000)
  await page.route('**/api/**',r=>{
    const req=r.request()
    if(new URL(req.url()).pathname!=='/api/save'||!['GET','PUT'].includes(req.method())){
      errors.push('Unexpected request '+req.method()+' '+req.url())
      return r.abort()
    }
    if(req.method()==='PUT'){
      const {baseRevision,data}=req.postDataJSON()
      if(baseRevision!==remote.revision)return r.fulfill({status:409,json:remote})
      data.depths?.forEach((d,i)=>milestones.add((12+i)+'-'+d.stone))
      assert.equal(req.headers()['x-elowisp-depths'],'1')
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
  },{seed:{...remote,token:'b'.repeat(64),code:'ABCD2345WXYZ',queued:false},quality:process.env.QUALITY??'low'})
  // Long synchronous batches starve pending fetch responses on software
  // WebGL. Yield between whole frames, preserving the exact input/tick count.
  const step=async(ticks=1)=>{
    while(ticks>30){
      await page.evaluate(()=>window.step(30))
      ticks-=30
    }
    return page.evaluate(n=>window.step(n),ticks)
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
  const gate=n=>page.locator('[data-gate="'+(n+4)+'"]')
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

  // Real menu, map, gameplay and finale. Never call tour or write the player.
  const go=async(key,ticks)=>{
    await page.keyboard.down(key)
    const state=await step(ticks)
    await page.keyboard.up(key)
    return state
  }
  const hand=async(name,ticks=105)=>{
    await tap(name)
    const state=await step(ticks)
    assert.equal(state.companion,name==='Stay'?'stay':'follow',state.player)
  }
  const lips=[4.5,16,29,39], shores=[10,23,35,46]
  await start()
  await tap('The Depths')
  await shot('map')
  for(let n=12;n<=15;n++){
    await enter(n)
    assert.equal((await step()).route,'depths')
    console.log('Entering',n)
    await shot(n+'-entrance')
    if(n===12){
      await go('s',50)
      const recovered=await step(110)
      assert.equal(recovered.light,'held')
      assert.deepEqual(JSON.parse(recovered.player),[0,0,0])
    }
    for(let k=0;k<4;k++){
      if(k===1){
        await tap('Pause')
        await tap('Restart from Checkpoint')
        await stone(1,8)
        await move(13,-1.9)
        await hand('Stay',145)
        await move(13,-8)
        assert.equal((await step()).secret,'true')
        await shot(n+'-flower')
        await move(13)
        await hand('Come')
      }
      const lip=lips[k],end=shores[k],sign=n===13?1:-1
      await move(lip-2)
      await hand('Stay',78)
      if(k===2){
        await move(lip-3.6,-sign*1.28)
        await tap('Light')
      }
      if(k){
        await move(lip-1.74,sign*1.45)
        await tap('Light')
        await move(lip-1.74)
      }
      if(n===14 && k===0 || n===15 && k===3)await go('d',27) // The trigger takes over before the lip.
      else await move(lip-.41)
      await step(66)
      if(n===12 && k===0){
        const standing=await step()
        for(const quality of ['medium','low']){
          await page.evaluate(async pref=>(await import('/src/game/settings.ts')).setSettings({quality:pref}),quality)
          const state=await step(6)
          assert.equal(state.player,standing.player)
          assert.equal(state.light,standing.light)
          assert.equal(state.companion,'stay')
          assert.equal(state.detail,quality==='low'?'0':'1')
        }
      }
      await shot(n+'-crossing-'+k)
      if(n===14||n===15&&k===3){
        if(n===14 && k>0)await page.keyboard.press('Space')
        await step(165)
      }else await go('d',Math.round((end-lip+1.1)*60/(n===12?4.55:3.5)))
      const landed=await step()
      console.log('Landing',n,k,landed.player,landed.stats)
      assert.ok(JSON.parse(landed.player)[0]>=end-.05,landed.player)
      await move(end+1)
      await hand('Come',140)
      await stone(Math.min(2,k+1))
    }
    assert.equal((await step()).mission,'true')
    await go('d',64)
    await step(110)
    assert.ok(await page.locator('.finale').isVisible())
    await shot(n+'-restored')
    await page.keyboard.press('Enter')
    assert.equal((await step(15)).level,'home')
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('elowisp.v2')).queued===false,null,{polling:50})
    assert.deepEqual(remote.data.checkpoint,{level:'meadow-12',stone:3})
    assert.equal(remote.data.unlockedLevel,n+1)
    assert.deepEqual(remote.data.depths[n-12],{stone:3,flower:true})
    for(let j=1;j<=3;j++)assert.ok(milestones.has(n+'-'+j))
    assert.deepEqual(errors,[])
    // Approach the actual arch from its dry landing pad. A replay always
    // starts at the first stone once its final seal has been banked.
    await go('w',11)
    const again=await step(6)
    assert.equal(again.route,'depths')
    assert.equal(again.level,'meadow-'+n)
    assert.equal(again.stone,'0')
    assert.equal(again.secret,'true')
    await tap('Pause')
    await tap('Return to Forest')
    assert.equal((await step(12)).level,'home')
    await tap('Gate map')
    assert.match(await gate(n).getAttribute('aria-label'),/Completed, secret flower found$/)
  }
  await start()
  await tap(await gate(15).getAttribute('aria-label'))
  await stone(0,10)
  assert.equal((await step()).secret,'true')
  await tap('Pause')
  await tap('Return to Forest')
  assert.equal((await step(10)).level,'home')
  await tap('Gate map')
  await tap('Beyond the Dawn')
  const rain=page.locator('[data-destination="dawn.rain-gardens"]')
  assert.equal(await rain.getAttribute('aria-label'),'Rain Gardens, Open')
  await tap(await rain.getAttribute('aria-label'))
  await stone(3,10)
  assert.deepEqual(errors,[])
  console.log('Both journeys restored from the same profile.')
}finally{await browser.close()}
