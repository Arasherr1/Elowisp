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
    const left=new URL(location.href).searchParams.has('left')
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true,
      ...(left && {mirrored:true,size:84,opacity:55,hints:false})}))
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
    if(gate===11 && stone===2){
      await tap('Stay')
      await tick(10)
      await page.keyboard.down('d')
      await tick(20)
      await page.keyboard.up('d')
      await shot('roots')
      const morning=await tick(25)
      assert.equal(morning.companion,'follow')
      assert.equal(morning.light,'held')
      await shot('sunrise')
      await page.keyboard.down('d')
      await tick(20)
      await page.keyboard.up('d')
      await tick(28)
      await shot('bloom')
      assert.ok(await page.getByText('Now we each carry the dawn.').isVisible())
      assert.equal((await tick(25)).level,'home')
      await shot('arrival')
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
  assert.equal(await page.locator('[data-gate]').count(),11)
  const selected=page.locator('[data-gate="'+gate+'"]')
  assert.equal(await selected.isEnabled(),true)
  const box=await selected.boundingBox()
  assert.ok(box && box.y+box.height<=844 && box.height>=44)
  await shot('map')
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  assert.equal((await tick(3)).level,'meadow-'+gate)
  if(gate===11){
    await page.evaluate(()=>window.tour(0))
    await page.setViewportSize({width:360,height:640})
    await tick(3)
    await tap('Gate map')
    const rows=await page.locator('[data-gate]').evaluateAll(nodes=>nodes.map(n=>{
      const r=n.getBoundingClientRect(),area=n.parentElement.getBoundingClientRect()
      return r.top>=area.top-.5 && r.bottom<=area.bottom+.5 && r.height>=44
    }))
    assert.deepEqual(rows,Array(11).fill(true))
    await shot('compact')
    await tap('Close map')
  }
  if(gate===8){
    await page.goto(new URL('?level=8&left',base).href)
    await tick(3)
    const buttonStyle=await button('Stay').evaluate(el=>{
      const rect=el.getBoundingClientRect()
      return [rect.width,getComputedStyle(el).opacity,rect.x<innerWidth/2]
    })
    assert.deepEqual(buttonStyle,[84,'0.55',true])
    await tap('Stay')
    assert.equal((await tick(14)).companion,'stay')
    await tap('Light')
    assert.equal((await tick(2)).light,'held')
    await tap('Light')
    assert.equal((await tick(2)).light,'ground')
    await shot('mirrored')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
