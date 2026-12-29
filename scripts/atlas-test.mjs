// Run against local Vite. Each case gets an isolated profile and a simulated Worker.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright'

const url=new URL(process.argv[2] || 'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
const errors=[],viewport={width:360,height:640}
const token='b'.repeat(64),code='ABCD2345WXYZ'
const legacy={v:1,unlockedLevel:4,checkpoint:null,flowers:['meadow-1'],
  planted:[{flower:'meadow-1',spot:'mushroom-a'}],awakened:['mushroom-a'],plantedAt:25}
let remote={revision:3,data:legacy},writes=0
const names=['River','Wind','Moth','Glowing Forest','Crystal Cave','Frozen Forest','Tree of Life','Still Marsh','Wind Cliffs','Echo Cavern','Dawn Summit','Rain Gardens','Amber Conservatory','Moonshadow Observatory','Sea of Memories']

async function profile(old=false){
  const page=await browser.newPage({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/api/**',route=>{
    const req=route.request(),path=new URL(req.url()).pathname
    if(!old && path==='/api/players' && req.method()==='POST')
      return route.fulfill({status:201,json:{token,recoveryCode:code}})
    if(old && path==='/api/save' && req.headers().authorization==='Bearer '+token){
      if(req.headers()['x-elowisp-gates']!==String(names.length))errors.push('Missing gate count')
      if(req.headers()['x-elowisp-catalog']!=='7')errors.push('Missing catalog version')
      if(req.method()==='GET')return route.fulfill({json:remote})
      if(req.method()==='PUT'){
        const {baseRevision,data}=req.postDataJSON()
        if(baseRevision!==remote.revision)return route.fulfill({status:409,json:remote})
        writes++
        remote={revision:baseRevision+1,data}
        return route.fulfill({json:remote})
      }
    }
    errors.push('Unexpected save request '+req.method()+' '+path)
    return route.fulfill({status:400,json:{}})
  })
  await page.addInitScript(seed=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'low',muted:true}))
    if(seed && !localStorage.getItem('elowisp.v1'))localStorage.setItem('elowisp.v1',JSON.stringify(seed))
    let frame,t=100
    window.requestAnimationFrame=fn=>{frame=fn;return 1}
    window.advance=n=>{while(n--)frame(t+=100)}
  },old?{revision:3,data:legacy,queued:false,token,code}:null)

  const tick=(count=1)=>page.evaluate(count=>{
    window.advance(count)
    return {...document.querySelector('canvas').dataset}
  },count)
  const button=name=>page.getByRole('button',{name,exact:true})
  const tap=async locator=>{
    const target=typeof locator==='string'?button(locator):locator
    if(typeof locator!=='string')await target.evaluate(row=>row.scrollIntoView({block:'center',behavior:'instant'}))
    const box=await target.boundingBox()
    assert.ok(box && box.width>=44 && box.height>=44,'Touch target missing or too small: '+target)
    assert.ok(box.y>=0 && box.y+box.height<=viewport.height,'Target outside the viewport')
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  }
  const start=async()=>{
    await page.goto(url.href)
    assert.equal((await tick()).level,'home')
    if(await button('Start').isHidden())await page.touchscreen.tap(162,261)
    await tap('Start')
    await tick()
  }
  const gate=n=>page.locator('[data-gate="'+n+'"]')
  const deep=['Luminous Caverns','Crimson Silk','Astral Ocean','Ember Depths']
  const map=async unlocked=>{
    await tap('Gate map')
    assert.equal(await page.locator('[data-gate]').count(),names.length+deep.length)
    assert.equal(await page.locator('.atlas-route h3').count(),3)
    for(let i=0;i<deep.length;i++){
      const gateButton=gate(16+i)
      const status=12+i<=unlocked?'Open':'Locked'
      assert.equal(await gateButton.getAttribute('aria-label'),deep[i]+', '+status)
      assert.equal(await gateButton.isDisabled(),status==='Locked')
    }
    for(let n=1;n<=names.length;n++){
      // Historical expansion rank alone is insufficient evidence for a clear.
      const state=n>unlocked?'Locked':n<unlocked && n<=11?'Completed':'Open'
      const label=await gate(n).getAttribute('aria-label')
      assert.ok(label?.startsWith(names[n-1]+', '+state),label)
      assert.equal(await gate(n).isDisabled(),n>unlocked)
    }
  }
  return {page,tick,tap,start,map,button,gate}
}
try{
  const fresh=await profile()
  await fresh.start()
  await fresh.map(1)
  await fresh.page.keyboard.press('Escape')
  assert.equal(await fresh.page.locator('dialog').isVisible(),false)
  assert.equal(await fresh.button('Pause').isVisible(),true)
  await fresh.page.close()
  console.log('A new game exposes only the first gate.')

  const {page,tick,tap,start,map,button,gate}=await profile(true)
  await start()
  await map(4)
  assert.match(await gate(1).getAttribute('aria-label'),/flower found/)
  await tap('Close map')
  await page.waitForFunction(()=>!('pendingLegacy' in JSON.parse(localStorage.getItem('elowisp.v2'))),null,{polling:100})
  console.log('The old three-level completion opens Glowing Forest and retains its flower.')

  // Another device has completed three more levels and reached the last safe stone.
  remote={revision:4,data:{...legacy,unlockedLevel:7,checkpoint:{level:'meadow-7',stone:3},
    flowers:names.slice(0,7).map((_,i)=>'meadow-'+(i+1)),awakened:['mushroom-a','lantern-a'],
    planted:[...legacy.planted,{flower:'meadow-5',spot:'lantern-a'}],plantedAt:70}}
  await start()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('elowisp.v2')).revision===4,null,{polling:100})
  await tick()
  for(let n=1;n<=7;n++){
    await map(7)
    await tap(gate(n))
    const next=await tick(2)
    assert.equal(next.level,'meadow-'+n)
    if(n===7){
      assert.ok(Math.abs(JSON.parse(next.player)[0]-49.3)<.1)
      break
    }
    await tap('Pause')
    await tap('Return to Forest')
    assert.equal((await tick(2)).level,'home')
  }
  assert.equal(writes,0,'Entering and leaving earlier gates must not overwrite a later checkpoint')
  console.log('All seven gate selections, pause returns and final checkpoint passed.')

  // Complete the heart with actual gameplay inputs. No development scene overrides.
  await page.keyboard.down('d')
  await tick(5)
  await page.keyboard.up('d')
  await page.keyboard.down('e')
  assert.equal((await tick(4)).aim,'locked')
  await page.keyboard.up('e')
  assert.equal((await tick()).light,'flight')
  await tick(26)
  assert.ok(await button('Skip').isVisible())
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('elowisp.v2')).revision===5,null,{polling:100})
  assert.equal(writes,1)
  assert.equal(remote.data.unlockedLevel,8)
  assert.equal(remote.data.checkpoint,null)
  assert.equal(remote.data.flowers.length,7)
  assert.equal(remote.data.planted.length,2)
  await tap('Skip')
  assert.equal((await tick(2)).level,'home')
  await map(8)
  await tap('Close map')
  await start()
  await map(8)
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('elowisp.v1')).data),legacy)
  await tap(gate(8))
  assert.equal((await tick(3)).level,'meadow-8')
  assert.ok(await button('Stay').isVisible())
  await tap('Pause')
  await tap('Return to Forest')
  await tick(2)
  assert.equal(writes,1)

  // Load a checkpoint written by another device. Complete the paired roots
  // with real controls and verify the durable unlock before skipping.
  remote={revision:6,data:{...remote.data,unlockedLevel:11,checkpoint:{level:'meadow-11',stone:2}}}
  await start()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('elowisp.v2')).revision===6,null,{polling:100})
  await tick()
  await map(11)
  await tap(gate(11))
  assert.equal((await tick(3)).level,'meadow-11')
  await tap('Stay')
  await tick(10)
  await page.keyboard.down('d')
  await tick(20)
  await page.keyboard.up('d')
  await tick(25)
  await page.keyboard.down('d')
  // Yield to the network between the approach and completion frames.
  await tick(18)
  await tick()
  await tick()
  await page.keyboard.up('d')
  assert.ok(await button('Skip').isVisible())
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('elowisp.v2')).revision===7,null,{polling:100})
  assert.equal(remote.data.unlockedLevel,12)
  assert.equal(remote.data.checkpoint,null)
  assert.equal(writes,2)
  await tap('Skip')
  assert.equal((await tick(3)).level,'home')
  await start()
  await map(12)
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('elowisp.v1')).data),legacy)
  console.log('Still Marsh unlock, final stone, Dawn Summit clear and eleven completed gates after reload passed.')
  await tap(gate(12))
  assert.equal((await tick(3)).level,'meadow-12')
  await tap('Pause')
  await tap('Return to Forest')
  assert.equal((await tick(2)).level,'home')

  // Another device has completed the new routes. Replaying a previous gate
  // must preserve the flower collection and the old planting assignments.
  remote={revision:8,data:{...remote.data,unlockedLevel:names.length+1,flowers:names.map((_,i)=>'meadow-'+(i+1)).sort()}}
  await start()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('elowisp.v2')).revision===8,null,{polling:100})
  await tick()
  for(let n=12;n<=names.length;n++){
    await map(names.length+1)
    assert.match(await gate(n).getAttribute('aria-label'),/flower found/)
    await tap(gate(n))
    assert.equal((await tick(3)).level,'meadow-'+n)
    await tap('Pause')
    await tap('Return to Forest')
    assert.equal((await tick(2)).level,'home')
  }
  assert.equal(writes,2)
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('elowisp.v2')).data),remote.data)
  console.log('Rain Gardens follows Dawn Summit. All four new gates replay from a completed save.')
  await page.close()
  console.log('Final light, save before skip, all seven completions after reload and legacy cache retention passed.')

  // The dev-only midpoint preview is isolated from the normal local profile.
  const preview=await profile()
  await preview.page.goto(new URL('?level=7&stone=3&finish=8',url).href)
  assert.equal((await preview.tick(3)).level,'meadow-7')
  await preview.tap('Skip')
  assert.equal((await preview.tick(2)).level,'home')
  assert.deepEqual(errors,[])
  console.log('Mid-awakening skip and restoration passed.')
}finally{await browser.close()}
