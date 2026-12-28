// Run with local Vite. No saves, cloud connection or artificial FPS estimates.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright'

const out=process.argv[2]??'/tmp/hd-matrix.json'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const errors=[],runs=[]
try{
  const page=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,deviceScaleFactor:3})
  await page.route('**/api/**',r=>r.abort())
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(()=>{
    let frame,ms=100
    window.requestAnimationFrame=fn=>{frame=fn;return 1}
    window.tick=()=>{
      frame(ms+=100)
      return {...document.querySelector('canvas').dataset}
    }
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'low',muted:true}))
  })
  await page.goto('http://127.0.0.1:5173/?forest')
  await page.evaluate(()=>window.tick())
  for(const [width,height] of [[360,640],[640,360]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>window.dispatchEvent(new Event('resize')))
    for(const profile of ['low','medium','high','ultra','auto','reducedMotion','reducedEffects']){
      const start=await page.evaluate(async key=>{
        const {setSettings}=await import('/src/game/settings.ts')
        const before=window.tick()
        setSettings({quality:key.startsWith('reduced')?'high':key,reducedMotion:key==='reducedMotion',
          reducedEffects:key==='reducedEffects'})
        const after=window.tick()
        return [before.player,after.player]
      },profile)
      assert.equal(start[0],start[1])
      let calls=0,tris=0
      for(let i=0;i<20;i++){
        const item=await page.evaluate(n=>{
          const level=n>15?n-4:n
          const stone=level===0?0:level<12?1:2
          window.tour(level,stone,n>15)
          const state=window.tick()
          const canvas=document.querySelector('canvas')
          return {level,stone,actual:state.level,route:state.route,res:state.resolution,
            width:canvas.width,height:canvas.height,stats:state.stats,...JSON.parse(state.memory)}
        },i)
        assert.equal(item.actual,i===0?'home':'meadow-'+item.level)
        if(i>15)assert.equal(item.route,'depths')
        const [draws,triangles]=item.stats.match(/\d+/g).map(Number)
        assert.ok(draws<=100 && triangles<=150000,profile+' '+i+' '+item.stats)
        calls=Math.max(calls,draws)
        tris=Math.max(tris,triangles)
        assert.deepEqual(errors,[])
        runs.push({...item,profile,wide:width>height})
      }
      console.log(width,profile,runs.at(-1).res,calls,tris)
      writeFileSync(out,JSON.stringify(runs))
    }
  }
  const before=await page.evaluate(()=>window.tick())
  await page.evaluate(()=>{window.lose=document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');window.lose?.loseContext()})
  await page.waitForTimeout(180)
  const lost=await page.evaluate(()=>document.querySelector('canvas').getContext('webgl2').isContextLost())
  if(lost){
    await page.evaluate(()=>window.lose.restoreContext())
    await page.waitForFunction(()=>!document.querySelector('canvas').getContext('webgl2').isContextLost(),null,{polling:100})
    const after=await page.evaluate(()=>window.tick())
    assert.equal(after.player,before.player)
    assert.equal(after.light,before.light)
    assert.equal(after.stone,before.stone)
    assert.ok(parseInt(after.stats)>0)
  }
  assert.deepEqual(errors,[])
  console.log(runs.length,'views, context restoration',lost)
}finally{await browser.close()}
