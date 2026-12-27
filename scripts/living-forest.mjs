// Run against local Vite. Starting stones are the only scene overrides.
// At the third root, drive the actual controller, including picking up the light.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'

const dest=process.argv[2] || 'docs/living-forest/after'
const before=process.env.BASELINE==='1'
const base='http://127.0.0.1:'+(Number(process.env.PORT)||5173)
mkdirSync(dest,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const page=await browser.newPage({viewport:{width:390,height:705},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  // Reading a shot or leaving the level drains a queue of software-rendered
  // frames on CI. Allow for that wait without changing the fixed-step replay.
  const renderTimeout=120_000
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/api/**',route=>route.abort())
  await page.addInitScript(()=>{
    let frame,t=100
    window.requestAnimationFrame=fn=>{frame=fn;return 1}
    window.tick=n=>{
      while(n-->0)frame(t+=100)
      return {...document.querySelector('canvas').dataset}
    }
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
  })
  const tick=n=>page.evaluate(n=>window.tick(n),n)
  const hold=async(key,n)=>{
    await page.keyboard.down(key)
    const state=await tick(n)
    await page.keyboard.up(key)
    return state
  }
  const shot=async name=>{
    const {stats,player}=await tick(0)
    console.log(name,stats,player)
    const [draws,tris]=stats.match(/\d+/g).map(Number)
    assert.ok(draws<=100 && tris<=150000,stats)
    assert.deepEqual(errors,[])
    await page.screenshot({path:dest+'/'+name+'.png',scale:'css',animations:'disabled',timeout:renderTimeout})
  }
  await page.goto(base+'/?forest&wing=12')
  await tick(9)
  await shot('friends')
  const tour=(level,stone)=>page.evaluate(([level,stone])=>{window.tour(level,stone);window.tick(3)},[level,stone])
  for(const [i,j] of [[1,1],[2,2],[3,3],[4,2],[5,2],[6,4],[7,2]]){
    await tour(i,j)
    await shot('route-'+i)
  }
  await hold('d',12)
  await tick(5)
  await shot('closed')
  await page.keyboard.press('e')
  assert.equal((await tick(8)).light,'ground')
  await shot('activation')
  await tick(6)
  await shot('opening')
  await tick(5)
  await shot('open')
  await page.keyboard.press('e')
  assert.equal((await tick(19)).light,'held')
  await shot('warning')
  await tick(13)
  await shot('closing')
  if(!before){
    await tick(13)
    // Walk against the still-closed wall, then keep walking as the bridge grows.
    const approaching=await hold('d',4)
    assert.ok(JSON.parse(approaching.player)[0]<41)
    await hold('a',2)
    await page.keyboard.press('e')
    const crossing=await hold('d',28)
    const [x,y]=JSON.parse(crossing.player)
    assert.ok(x>43 && x<47 && y===2.4,crossing.player)
    // Check the loaded deck as well as its empty poses. Recording between
    // long manual frame bursts also lets SwiftShader finish the queued work
    // before the next navigation destroys the current WebGL context.
    await shot('on-bridge')
    await hold('e',8)
    const safe=await tick(40)
    assert.equal(safe.light,'held')
    assert.equal(safe.player,crossing.player)
    await shot('recalled')
    assert.ok(JSON.parse((await hold('d',15)).player)[0]>49)
    await shot('across')

    // The completed-garden fixture starts outside the east lantern's radius.
    // Approach, lift its flower, leave, and check that the awakened site answers again.
    await page.goto(base+'/?forest&wing=11.26',{timeout:renderTimeout})
    assert.equal((await tick(3)).bloom,'')
    assert.equal((await hold('w',2)).bloom,'lantern-b')
    await tick(5)
    await shot('welcome')
    await page.keyboard.press('e')
    assert.equal((await tick(2)).bloom,'lantern-b')
    assert.equal((await hold('s',4)).bloom,'')
    assert.equal((await hold('w',4)).bloom,'lantern-b')
    await tick(5)
    await shot('return')

    // Critical silhouettes survive minimum detail with optional motion disabled.
    await page.evaluate(()=>{
      const tap=sel=>document.querySelector(sel).click()
      tap('[aria-label="Pause"]')
      tap('[data-action=settings]')
      tap('[data-tab=Display]')
      tap('[data-quality=low]')
      tap('[data-toggle=reducedMotion]')
      tap('[data-toggle=reducedEffects]')
      tap('[data-action=done]')
      tap('[data-action=resume]')
    })
    assert.equal((await tick(3)).detail,'0')
    await tour(7,2)
    await hold('d',12)
    await shot('low-roots')
    await tour(4,2)
    await shot('low-dark')
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
