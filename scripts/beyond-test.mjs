// Local Vite only. A disposable browser profile, no sync, no production saves.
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
  await page.route('**/api/**',r=>r.abort())
  await page.addInitScript(()=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({muted:true,quality:'high'}))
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
  })
  const step=(ticks=1)=>page.evaluate(n=>window.step(n),ticks)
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
    if(process.env.SHEETS==='1'){
      const jpeg=await page.screenshot({scale:'css',type:'jpeg',quality:71})
      console.log('FRAME '+name+' '+jpeg.toString('base64'))
    }
  }
  const tap=async name=>{
    const box=await page.getByRole('button',{name,exact:true}).boundingBox()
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
  await tour(12,0)
  await move(2.17,-.68)
  await tap('Light')
  await step(160)
  await shot('rain-bed')
  await move(4.35)
  await move(11,0,true)
  assert.equal((await step()).stone,'1')

  await tour(13,0)
  await move(3)
  await tap('Light')
  await step(32)
  await move(4.2,0,true)
  await step(30)
  await move(6.2,0,true)
  await step(15)
  assert.equal((await step()).stone,'1')

  await tour(14,0)
  await tap('Stay')
  await step(90)
  await move(7)
  await shot('shadow')
  await move(11.55)
  assert.equal((await step(130)).stone,'1')

  await tour(15,0)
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
  await move(17.42,7.8)
  assert.equal((await step()).secret,'true')
  await tour(15,5)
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
  await page.keyboard.down('d')
  await step(150)
  await page.keyboard.up('d')
  assert.equal((await step(290)).level,'home')
  await page.goto(new URL('?forest&wing=31.1',base).href)
  await step(10)
  await shot('lantern')
  for(const [width,height] of [[390,844],[412,915],[430,932],[768,1024],[844,390],[1920,1080]]){
    await page.setViewportSize({width,height})
    await step()
    for(const n of [12,13,14,15]){
      await tour(n,n===12?3:2)
      if(width===844)await shot('wide-'+n)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
