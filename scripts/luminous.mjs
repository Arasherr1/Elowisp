// Capture only a local, isolated Vite run. Use the same script at both revisions.
// Usage: node scripts/luminous.mjs http://127.0.0.1:5173/ directory git-revision
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'

const [url,dir,revision]=process.argv.slice(2)
const base=new URL(url)
assert.ok(['127.0.0.1','localhost'].includes(base.hostname) && dir && revision)
mkdirSync(dir,{recursive:true})
const quality=process.env.QUALITY??'high', dpr=Number(process.env.DPR??2)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||
  (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:dpr})
  page.setDefaultTimeout(90000)
  const errors=[],data=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',async r=>{
    const u=new URL(r.request().url())
    if(u.origin!==base.origin || u.pathname.startsWith('/api/') || r.request().method()!=='GET')return r.abort()
    if(u.pathname==='/src/main.ts'){
      // Observe the actual camera, program cache and timing without changing the game.
      const response=await r.fetch()
      return r.fulfill({response,body:await response.text()+
        '\nwindow.inspectShot=()=>({time:run?.time,ambient:t,camera:camera.matrixWorld.toArray(),programs:renderer.info.programs.length})\n'})
    }
    await r.continue()
  })
  await page.addInitScript(q=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:q,muted:true}))
    let raf,t=100
    window.requestAnimationFrame=f=>(raf=f,1)
    window.advance=(n=1)=>{
      const canvas=document.querySelector('canvas')
      while(n--)raf(t+=100)
      return {...canvas.dataset,buffer:[canvas.width,canvas.height],...window.inspectShot()}
    }
  },quality)
  // Supplemental animated details. The paired captures below retain the DOM.
  if(process.env.MOTION==='1'){
    await page.goto(new URL('?level=12&depths',base).href)
    for(let gate=12;gate<=15;gate++){
      await page.evaluate(n=>window.tour(n,0,true),gate)
      for(let i=0;i<18;i++){
        if(i===4)await page.keyboard.press('c')
        const png=await page.evaluate(()=>{
          window.advance()
          return document.querySelector('canvas').toDataURL().split(',')[1]
        })
        writeFileSync(dir+'/'+gate+'-'+i+'.png',Buffer.from(png,'base64'))
      }
      console.log('Sequence',gate)
      assert.deepEqual(errors,[])
    }
  }else{
    await captures()
  }
  async function captures(){
    const scenes=process.env.SCENES?.split(',')
    const quick=process.env.PILOT==='1'
    const endings=process.env.ENDINGS==='1'
    const advance=n=>page.evaluate(n=>window.advance(n),n)
    for(const [width,height] of [[360,800],[800,360]]){
      if(quick && width>height)continue
      const axis=width>height?'wide':'tall'
      await page.setViewportSize({width,height})
      await page.goto(new URL('?level=12&depths',base).href)
      await page.evaluate(()=>document.fonts.ready)
      await advance(3)
      for(const deep of [true,false])for(let gate=12;gate<=15;gate++){
        if(quick && !deep && gate>12)continue
        const id=(deep?'depths-':'dawn-')+gate
        if(scenes && !scenes.includes(id))continue
        const last=deep?2:gate-9
        const capture=async(label,ticks)=>{
          const state=await advance(ticks)
          const [calls,triangles]=state.stats.match(/\d+/g).map(Number)
          const file=id+'-'+axis+'-'+label
          assert.equal(state.level,'meadow-'+gate)
          assert.equal(state.route==='depths',deep)
          assert.deepEqual(errors,[])
          data.push({file,revision,width,height,dpr,quality,calls,triangles,...state})
          writeFileSync(dir+'/frames.json',JSON.stringify(data,null,2))
          console.log(file,state.stats)
          await page.screenshot({path:dir+'/'+file+'.png',animations:'disabled'})
        }
        if(endings){
          // Dev-only far-end framing. Real route tests verify completion separately.
          await page.goto(new URL('?level='+gate+'&stone='+last+'&finish=1'+(deep?'&depths':''),base).href)
          await page.evaluate(()=>document.fonts.ready)
          await capture('exit',2)
          continue
        }
        for(const stone of [0,Math.floor(last/2),last]){
          await page.evaluate(args=>window.tour(...args),[gate,stone,deep])
          await capture('stone-'+stone,3)
          if(quick)break
          if(stone===0){
            if(deep || gate===14)await page.keyboard.press('c')
            else{
              await page.keyboard.down('d')
              await advance(gate===12?6:gate===13?10:5)
              await page.keyboard.up('d')
              if(gate===12){await page.keyboard.down('w');await advance(2);await page.keyboard.up('w')}
              await page.keyboard.press('e')
            }
            await capture('action',13)
          }
          if(stone===last){
            await page.keyboard.down('d')
            await capture('step',4)
            await page.keyboard.up('d')
            await capture('settle',5)
          }
        }
      }
    }
    assert.ok(data.length && data.every(f=>f.calls<=100 && f.triangles<=150000))
  }
}finally{await browser.close()}
