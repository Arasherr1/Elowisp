// Run against the local Vite development stack. No player or Worker is used.
import { chromium } from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const gate=Number(process.argv[2]??8)
const base=new URL(process.argv[3]??'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(base.hostname))
const dir=process.env.CAPTURES
if(dir)mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH ||
  (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(()=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
    let frame,t=100
    window.requestAnimationFrame=fn=>{frame=fn;return 1}
    window.advance=n=>{while(n--)frame(t+=100)}
  })
  const tick=(count=1)=>page.evaluate(n=>{
    window.advance(n)
    return {...document.querySelector('canvas').dataset}
  },count)
  const shot=async id=>{
    const state=await tick()
    console.log(id,state.level,state.player,state.companion,state.stats)
    if(dir)await page.screenshot({path:dir+'/'+gate+'-'+id+'.png',scale:'css'})
  }
  const button=name=>page.getByRole('button',{name,exact:true})
  async function tap(name){
    const rect=await button(name).boundingBox()
    assert.ok(rect && rect.width>=44 && rect.height>=44,name)
    await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
  }
  for(let stone=0;stone<3;stone++){
    await page.goto(new URL('?level='+gate+'&stone='+stone,base).href)
    const state=await tick(3)
    assert.equal(state.level,'meadow-'+gate)
    assert.equal(state.light,'held')
    assert.equal(state.companion,'follow')
    await shot('stone'+stone)
    if(gate===10 && stone===1){
      await tap('Stay')
      await tick(5)
      await page.touchscreen.tap(195,518)
      await tick(2)
      await page.touchscreen.tap(286,461)
      await shot('split')
    }
    if(stone)continue
    await tap('Stay')
    const away=await tick(14)
    assert.equal(away.companion,'stay')
    assert.equal(away.light,'ground')
    await shot('stay')
    await tap('Come')
    assert.equal((await tick(16)).companion,'follow')
    await page.keyboard.press('c')
    assert.equal((await tick(14)).companion,'stay')
  }
  await page.evaluate(()=>window.tour(7))
  await tick(2)
  assert.equal(await button('Stay').isVisible(),false)
  await page.goto(new URL('?forest',base).href)
  await tick(2)
  await tap('Gate map')
  assert.equal(await page.locator('[data-gate]').count(),gate)
  const selected=page.locator('[data-gate="'+gate+'"]')
  assert.equal(await selected.isEnabled(),true)
  const box=await selected.boundingBox()
  assert.ok(box && box.y+box.height<=844 && box.height>=44)
  await shot('map')
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  assert.equal((await tick(3)).level,'meadow-'+gate)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
