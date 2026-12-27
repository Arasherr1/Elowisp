// Deterministic local gallery. Only the initial stone and forest fixtures are set.
// Run this script against either revision. No Worker or game state edits.
import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const origin=new URL(process.argv[2]||'http://127.0.0.1:5173/')
assert.ok(['127.0.0.1','localhost'].includes(origin.hostname))
const dir=process.argv[3]||'docs/enchanted-nature/after'
const only=process.argv.slice(4)
const want=k=>!only.length || only.includes(k)
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:390,height:705},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  page.setDefaultTimeout(90000)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  await page.route('**/api/**',route=>route.fulfill({status:503,body:''}))
  await page.addInitScript(()=>{
    const params=new URL(location.href).searchParams
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({
      muted:true,quality:params.has('low')?'low':'high',reducedMotion:params.has('still'),reducedEffects:params.has('simple')
    }))
    let frame,t=100
    window.requestAnimationFrame=fn=>{frame=fn;return 1}
    window.tick=n=>{
      while(n-->0)frame(t+=100)
      return {...document.querySelector('canvas').dataset}
    }
  })
  const tick=(n=1)=>page.evaluate(n=>window.tick(n),n)
  const hold=async(key,n)=>{
    await page.keyboard.down(key)
    const state=await tick(n)
    await page.keyboard.up(key)
    return state
  }
  const load=async(query,n=3)=>{
    await page.goto(new URL('?'+query,origin).href)
    return tick(n)
  }
  const shot=async name=>{
    const {stats,player,light,companion,memory}=await tick(0)
    console.log(name,stats,player,light,companion,memory)
    const [draws,tris]=stats.match(/\d+/g).map(Number)
    assert.ok(draws<=100 && tris<=150000,stats)
    assert.deepEqual(errors,[])
    await page.screenshot({path:dir+'/'+name+'.png',scale:'css',animations:'disabled'})
  }
  // Owner's four phone views. Only controls after entering each stone.
  if(want('moon')){
    await load('level=4&stone=2')
    await shot('moon-bank')
    await page.keyboard.down('w')
    await hold('d',7)
    await page.keyboard.up('w')
    await page.keyboard.press('e')
    await tick()
    await hold('w',9)
    const state=await tick(8)
    assert.equal(JSON.parse(state.player)[1],4.7)
    assert.ok(await page.locator('.flowers').isVisible())
    await shot('moon')
  }
  if(want('amber')){
    await load('level=7')
    await page.keyboard.press('e')
    await hold('d',13)
    await page.keyboard.press('e')
    await hold('d',12)
    await tick(6)
    await page.touchscreen.tap(192,425)
    const state=await tick(8)
    assert.equal(state.light,'ground')
    assert.deepEqual(JSON.parse(state.orb),[10.8,0])
    await shot('amber')
  }
  if(want('cypress')){
    await load('level=8&stone=1')
    await hold('d',4)
    await page.keyboard.press('c')
    assert.equal((await tick(15)).companion,'stay')
    await page.keyboard.press('e')
    assert.equal((await tick(33)).light,'held')
    await shot('cypress')
  }
  if(want('gust')){
    await load('level=9&stone=1')
    await hold('d',3)
    await tick(29)
    await page.keyboard.press('c')
    assert.equal((await tick(2)).companion,'going')
    assert.match(await page.locator('.guide .gust').textContent(),/Gust/)
    await shot('gust')
  }
  if(want('flower')){
    await load('level=1&stone=4',1)
    await shot('hidden')
    await page.touchscreen.tap(56,365)
    assert.equal((await tick()).light,'flight')
    assert.deepEqual(JSON.parse((await tick(7)).orb),[20,-4])
    await shot('reveal')
    await tick(7)
    await shot('pink')
    await hold('a',5)
    await tick(3)
    await shot('blossom')
    await hold('w',3)
    await tick(2)
    assert.ok(await page.locator('.flowers').isVisible())
    await shot('collection')
  }
  if(want('river')){
    await load('level=1')
    await shot('river')
    await load('level=1&stone=1',1)
    await page.touchscreen.tap(334,429)
    assert.equal((await tick()).light,'flight')
    await tick(12)
    await shot('lilies')
    await page.keyboard.press('Space')
    assert.ok(JSON.parse((await hold('d',16)).player)[0]>10)
    await shot('shore')
    await load('level=1&stone=4')
    await shot('ferry')
  }
  if(want('crossing')){
    await load('level=1&stone=4')
    await hold('d',3)
    await hold('e',4)
    assert.equal((await tick()).light,'flight')
    await tick(14)
    for(const n of [7,8,7,7]){
      await page.keyboard.press('Space')
      const state=await hold('d',n)
      console.log('River hop',state.player,state.orb)
      if(n===8)await shot('wake')
    }
    const end=JSON.parse((await tick(4)).player)
    assert.ok(end[0]>=32.4 && end[1]===0,'Reach the last bank on the lit lilies')
  }
  if(want('marsh')){
    await load('level=8&stone=1')
    await hold('w',4)
    await page.keyboard.press('c')
    assert.equal((await tick(14)).companion,'stay')
    await shot('marsh')
    for(const frames of [7,8]){
      await page.keyboard.press('Space')
      await hold('w',frames)
    }
    await tick()
    await shot('perch')
    assert.ok(await page.locator('.flowers').isVisible())
  }
  if(want('home')){
    for(const [name,query] of [['opening','frame=0'],['forest','forest&wing=1'],['green','forest&wing=-18'],['gold','forest&wing=-4'],['garden','forest&wing=11.26']]){
      await load(query,9)
      await shot(name)
    }
    await load('level=1')
    await hold('a',2)
    await hold('w',3)
    assert.equal((await tick(7)).level,'home')
    await shot('locks')
  }
  if(want('stages')){
    await load('level=1')
    for(const [n,stone] of [[2,2],[3,3],[4,2],[5,2],[6,4],[7,2],[8,0],[9,1],[10,1],[11,2]]){
      await page.evaluate(([n,s])=>window.tour(n,s),[n,stone])
      assert.equal((await tick(3)).level,'meadow-'+n)
      await shot('stage-'+n)
    }
  }
  if(want('options')){
    for(const name of ['low','still','simple']){
      const state=await load('level=1&'+name)
      assert.equal(state.detail,name==='low'?'0':'2')
      await shot(name)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
