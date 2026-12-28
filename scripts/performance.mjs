// Start the development build with Vite before running this diagnostic.
// node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md
import assert from 'node:assert/strict'
import { existsSync,writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const base=new URL(process.argv[2] || 'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(base.hostname))
const out=process.argv[3] || 'docs/performance.md'
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']
})
const errors=[]
const checks=[]
const check=(condition,label)=>{
  if(!condition)errors.push(label)
  checks.push([label,condition?'Pass':'Check'])
}
const table=(head,rows)=>[head,head.map(()=>'---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')
const mb=n=>(n/1048576).toFixed(2)
try{
  const page=await browser.newPage({
    viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'
  })
  const client=await page.context().newCDPSession(page)
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/api/**',route=>route.abort())
  // Keep the browser's native clock for the performance window. Only the
  // functional checks then switch to explicit simulation steps, allowing
  // reproducible failures and exact snapshots even on a slow software GPU.
  await page.addInitScript(()=>{
    const native=requestAnimationFrame.bind(window)
    const queue=[]
    let manual=false,time=0
    window.requestAnimationFrame=fn=>{
      if(manual)return queue.push(fn)
      return native(now=>{
        if(manual)queue.push(fn)
        else fn(now)
      })
    }
    const timings=[]
    const frames=[]
    const qa=window.__qa={timings,frames,manual:false}
    const watch=new MutationObserver(records=>{
      const canvas=document.querySelector('canvas')
      if(manual || !records.some(r=>r.attributeName==='data-stats' && r.target===canvas))return
      timings.push(performance.now())
      frames.push(canvas.dataset.detail)
      if(timings.length===1){
        const gl=canvas.getContext('webgl2')
        const ext=gl.getExtension('WEBGL_debug_renderer_info')
        qa.gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        qa.ready=performance.now()
      }
      // Keep both revisions on an equal sample size even under SwiftShader.
      if(timings.length>=34){
        manual=true
        watch.disconnect()
        native(now=>{time=now;qa.manual=true})
      }
    })
    watch.observe(document,{subtree:true,attributes:true,attributeFilter:['data-stats']})
    qa.step=()=>{
      if(!qa.manual)throw Error('Native measurement still active')
      time+=100
      for(const fn of queue.splice(0))fn(time)
      const canvas=document.querySelector('canvas')
      return {...canvas.dataset,width:canvas.width,height:canvas.height}
    }
  })
  base.search='?forest=1'
  await page.goto(base.href)
  await page.waitForFunction(()=>window.__qa.manual,null,{polling:100})
  const profile=await page.evaluate(()=>{
    const {timings,frames,ready,gpu}=window.__qa
    const [nav]=performance.getEntriesByType('navigation')
    return {timings,frames,ready,gpu,load:nav.loadEventEnd,cores:navigator.hardwareConcurrency,
      tour:typeof window.tour==='function'}
  })
  console.log('Native frame submissions',profile)
  assert.ok(profile.tour,'Vite DEV tour hook required')
  const samples=profile.timings.slice(3).map((t,i)=>t-profile.timings[i+2]).sort((a,b)=>a-b)
  const mean=samples.reduce((a,b)=>a+b)/samples.length
  const percentile=p=>samples[Math.ceil(p*samples.length)-1].toFixed(1)
  const tick=()=>page.evaluate(()=>window.__qa.step())
  const visit=(level,stone=0,deep=false)=>page.evaluate(([level,stone,deep])=>{
    // Drain the preceding scene's commands outside the measured interval.
    // Otherwise the orbit warm-up gets billed to the next River submission.
    const gl=document.querySelector('canvas').getContext('webgl2')
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    const start=performance.now()
    window.tour(level,stone,deep)
    const created=performance.now()
    const result=window.__qa.step()
    return {...result,construct:created-start,first:performance.now()-start}
  },[level,stone,deep])
  const counts=state=>state.stats.match(/\d+/g).map(Number)
  const heap=async()=>{
    await client.send('HeapProfiler.collectGarbage')
    return (await client.send('Runtime.getHeapUsage')).usedSize
  }
  const pause=()=>page.locator('[aria-label="Pause"]').evaluate(el=>el.click())
  const resume=()=>page.locator('[data-action=resume]').evaluate(el=>el.click())
  async function display(selector){
    await pause()
    await page.evaluate(selector=>{
      const press=sel=>{
        const el=document.querySelector(sel)
        if(!el)throw Error('Missing menu action '+sel)
        el.click()
      }
      press('[data-action=settings]')
      press('[data-tab=Display]')
      press(selector)
      press('[data-action=done]')
    },selector)
    await resume()
    await tick()
    return tick()
  }

  const tiers=[]
  for(const [name,detail] of [['low',0],['medium',1],['auto',2],['ultra',2],['high',2]]){
    const state=await display('[data-quality='+name+']')
    tiers.push([name,state.detail,...counts(state)])
    check(+state.detail===detail,'Graphics preference '+name)
    const [draws,tris]=counts(state)
    check(draws<=100 && tris<=150000,name+' home scene stays within the draw and triangle budgets')
  }
  check(tiers[0][3]<tiers.at(-1)[3],'Low detail reduces rendered triangles')
  const adaptation=await page.evaluate(async()=>{
    const {Quality}=await import('/src/render/quality.ts')
    const q=new Quality('auto'),steps=[q.detail]
    let now=100
    for(const [n,dt] of [[80,500],[210,40],[2550,16]]){
      for(let i=0;i<n;i++)q.sample(now+=dt,'auto')
      steps.push(q.detail)
    }
    return steps
  })
  check(adaptation.join()==='2,2,0,2','Automatic detail ignores interruptions, scales down and recovers')
  console.log('Quality',tiers,adaptation)

  const sizes=[]
  async function resize(width,height,dpr,mobile=true){
    await client.send('Emulation.setDeviceMetricsOverride',{
      width,height,deviceScaleFactor:dpr,mobile,screenWidth:width,screenHeight:height
    })
    await page.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h,[width,height],{polling:50})
    await page.evaluate(()=>window.dispatchEvent(new Event('resize')))
    const state=await tick()
    const layout=await page.evaluate(()=>{
      const box=selector=>document.querySelector(selector).getBoundingClientRect()
      const jump=box('.Jump'), light=box('.Light'), canvas=box('canvas')
      const controls=[jump,light,box('[aria-label="Pause"]')]
      return {
        overlay:!!document.querySelector('aside'),
        viewport:Math.abs(canvas.width-innerWidth)<1&&Math.abs(canvas.height-innerHeight)<1,
        controls:controls.every(r=>r.width>=56&&r.height>=56&&r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight),
        separate:jump.top>=light.bottom || jump.right<=light.left || light.right<=jump.left
      }
    })
    const scale=Math.max(1,Math.round(Math.min(width,height)*dpr/360))
    const pass=state.width===Math.ceil(width*dpr/scale) && state.height===Math.ceil(height*dpr/scale)
      && layout.viewport && !layout.overlay && layout.controls && layout.separate
    sizes.push([mobile?'Touch':'Desktop',width+'×'+height,dpr,state.width+'×'+state.height,layout.overlay?'Rotate':'Play',pass?'Pass':'Check'])
    if(!pass)errors.push('Layout '+width+' '+JSON.stringify(layout))
  }
  // The original 360 layout assertions still hold in Low. Verify HD profiles
  // independently using physical dimensions and exact integer examples.
  await display('[data-quality=low]')
  for(const dimensions of [[320,480,2],[390,705,2],[360,640,2],[390,844,3],[412,915,3],[430,932,3],[768,1024,2],[900,1200,1,false],[844,390,2]]){
    await resize(...dimensions)
  }
  console.log('Layouts',sizes)
  const still=await tick()
  await page.keyboard.down('d')
  await tick()
  check((await tick()).player!==still.player,'Landscape allows movement')
  await page.keyboard.up('d')
  await resize(360,640,2)
  for(const [name,w,h] of [['medium',480,854],['high',720,1280],['ultra',720,1280],['auto',720,1280],['high',720,1280]]){
    const state=await display('[data-quality='+name+']')
    assert.deepEqual([state.width,state.height],[w,h],name+' HD target')
  }
  const before=await visit(1,2)
  await pause()
  await page.keyboard.down('w')
  check((await tick()).player===before.player,'Pause blocks movement')
  await page.keyboard.up('w')
  await resume()
  await client.send('Page.setWebLifecycleState',{state:'frozen'})
  await client.send('Page.setWebLifecycleState',{state:'active'})
  const awake=await tick()
  check(awake.level===before.level && awake.player===before.player,'Freeze and restore retain the level and position')
  await page.keyboard.down('w')
  const cues=await page.evaluate(()=>{
    const seen=new Set()
    for(let i=0;i<47;i++){
      window.__qa.step()
      const label=document.querySelector('.guide [role=status]').textContent
      if(label)seen.add(label)
      if(!document.querySelector('.guide button').hidden)break
    }
    const help=document.querySelector('.guide button')
    const visible=!help.hidden
    if(visible)help.click()
    window.__qa.step()
    return {seen:[...seen],visible,help:document.querySelector('.guide [role=status]').textContent}
  })
  await page.keyboard.up('w')
  check(cues.seen.includes('✦') && cues.seen.some(text=>text.includes('Follow')) && cues.visible && /aim|gold/i.test(cues.help),
    'Repeated river falls reveal the star, short cue and optional explanation')
  await display('[data-toggle=hints]')
  check(await page.evaluate(()=>document.querySelector('.guide button').hidden &&
    !document.querySelector('.guide [role=status]').textContent),'Hints switch suppresses guidance')
  await display('[data-toggle=hints]')
  console.log('Hints',cues)

  const names=['Home','River','Wind','Moth','Glowing Forest','Crystal Cave','Frozen Forest','Tree of Life','Still Marsh','Wind Cliffs','Echo Cavern','Dawn Summit','Rain Gardens','Amber Conservatory','Moonshadow Observatory','Sea of Memories']
  const checkpoints=[0,2,4,4,2,2,4,2,1,1,1,2,2,3,4,5]
  const routesInBuild=await page.evaluate(async()=>{
    const {catalog}=await import('/src/levels/catalog.ts')
    return catalog.map(({level,name})=>({name,id:level.id,stones:level.stones.length}))
  })
  assert.deepEqual(routesInBuild.map(r=>r.name),names.slice(1))
  assert.deepEqual(routesInBuild.slice(11).map(r=>r.stones),[4,5,6,7])
  const order=routesInBuild.map(({id,stones},i)=>{
    assert.equal(id,'meadow-'+(i+1))
    assert.ok(checkpoints[i+1]<stones,'Missing benchmark checkpoint in '+id)
    return i+1
  })
  names.push('Luminous Caverns','Crimson Silk','Astral Ocean','Ember Depths')
  checkpoints.push(2,2,2,2)
  order.push(16,17,18,19,0)
  // The home camera orbits while visiting other scenes. Bringing an extra
  // mesh into view also uploads a geometry, so match the camera phase across
  // laps. Each visit takes one 100 ms step. Fill the rest of the orbit at
  // home with the game still running, before building the next River.
  const orbitSteps=await page.evaluate(async()=>10*(await import('/src/game/tuning.ts')).tuning.orbit)
  const tours=[],usage=[]
  for(let lap=0;lap<2;lap++){
    if(lap)await page.evaluate(n=>{
      for(let i=0;i<n;i++)window.__qa.step()
    },orbitSteps-names.length)
    const snapshots=[]
    for(const n of order){
      const level=n>15?n-4:n
      const state=await visit(level,checkpoints[n],n>15)
      const memory=JSON.parse(state.memory)
      const [calls,triangles]=counts(state)
      const scene={name:names[n],stone:checkpoints[n],calls,triangles,geometries:memory.geometries,textures:memory.textures,
        construct:state.construct,first:state.first}
      snapshots.push(scene)
      if(state.level!==(n===0?'home':'meadow-'+level))errors.push('Wrong level at '+scene.name)
      if(calls>100 || triangles>150000)errors.push('Draw budget exceeded at '+scene.name)
      console.log('Tour',lap+1,scene)
    }
    tours.push(snapshots)
    usage.push(await heap())
  }
  check(tours[1].at(-1).triangles===tours[0].at(-1).triangles,'Matching home camera geometry on both laps')
  const stable=tours[1].every((row,i)=>row.geometries<=tours[0][i].geometries && row.textures<=tours[0][i].textures)
  check(stable,'No growth in live geometry and texture counts on repeat visits')
  const memoryRows=tours[1].map((r,i)=>[
    r.name,r.stone,r.calls,r.triangles,tours[0][i].geometries+' / '+r.geometries,
    tours[0][i].textures+' / '+r.textures,r.construct.toFixed(1),r.first.toFixed(1)
  ])
  // A separate page keeps the native clock and fixed High detail for each
  // route. Sampling while idle avoids collisions, hazards and adaptive LOD.
  const routes=await browser.newPage({
    viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'
  })
  routes.on('pageerror',e=>errors.push(e.message))
  routes.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await routes.route('**/api/**',route=>route.abort())
  await routes.addInitScript(()=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
  })
  await routes.goto(new URL('?level=1',base).href)
  const intervals=[]
  for(let index=1;index<names.length;index++){
    const level=index>15?index-4:index
    const result=await routes.evaluate(([level,stone,deep])=>new Promise((resolve,reject)=>{
      const canvas=document.querySelector('canvas')
      const frames=[]
      const timeout=setTimeout(()=>reject(Error('No frames in stage '+level)),60000)
      const observer=new MutationObserver(()=>{
        if(canvas.dataset.level!=='meadow-'+level)return
        frames.push(performance.now())
        if(frames.length===16){
          observer.disconnect()
          clearTimeout(timeout)
          const ms=(frames.at(-1)-frames[2])/13
          const deltas=frames.slice(3).map((end,i)=>end-frames[i+2]).sort((a,b)=>a-b)
          resolve({ms,detail:canvas.dataset.detail,median:deltas[6],p95:deltas[12]})
        }
      })
      observer.observe(canvas,{attributes:true,attributeFilter:['data-stats']})
      window.tour(level,stone,deep)
    }),[level,checkpoints[index],index>15])
    assert.equal(result.detail,'2')
    intervals.push([names[index],checkpoints[index],result.ms.toFixed(1),result.median.toFixed(1),result.p95.toFixed(1),(1000/result.ms).toFixed(2)])
    console.log('Native stage',intervals.at(-1))
  }
  await routes.close()
  const report=[
    '# Elowisp browser diagnostics',
    'Run `node scripts/performance.mjs http://127.0.0.1:5173/ docs/performance.md` against the Vite development server. The script uses a single Playwright browser, intercepts save requests and starts at the awakened home.',
    '## Native frame sample',
    'Headless Chromium '+browser.version()+' exposed '+profile.cores+' logical cores. WebGL reported '+profile.gpu+'. The browser emulated a 360×640 touch viewport at DPR 2. These measurements describe the cloud machine with software rendering and Vite development modules. A physical phone is still needed to establish mobile GPU speed.',
    table(['Metric','Measurement'],[
      ['Window load event',profile.load.toFixed(1)+' ms'],
      ['First scene render submission',profile.timings[0].toFixed(1)+' ms'],
      ['First pixel readback',profile.ready.toFixed(1)+' ms'],
      ['Sample intervals',samples.length],
      ['Mean frame interval',mean.toFixed(1)+' ms'],
      ['Median / p95 frame interval',percentile(.5)+' / '+percentile(.95)+' ms'],
      ['Observed submission rate',(1000/mean).toFixed(2)+' FPS'],
      ['Automatic detail during window',[...new Set(profile.frames)].join(', ')]
    ]),
    'Times start at navigation. One WebGL pixel readback confirms the first render. Frame intervals use native canvas updates after three warm-up submissions. No synthetic time steps are included in the FPS sample.',
    '## Stage samples',
    'For each route a separate native measurement on the same software renderer uses high detail at 360 × 640, DPR 2. Each rate covers 13 consecutive frame intervals after three warm-up submissions. These short idle samples measure browser submissions and can vary with host load.',
    table(['Stage','Stone','Mean interval (ms)','Median ms','P95 ms','Submissions/s'],intervals),
    '## Viewports and controls',
    table(['Input','CSS pixels','DPR','Render pixels','Overlay','Result'],sizes),
    'Low retains the original 360 targets. Both orientations check canvas coverage and separate on-screen jump and light buttons. The landscape check also verifies movement.',
    '## Quality and lifecycle',
    table(['Setting','Detail','Draws','Triangles'],tiers),
    'The automatic quality controller received deterministic samples of 500 ms, 40 ms and 16 ms in sequence. Detail changed from '+adaptation.join(' → ')+'. Functional checks after the native sample use controlled frame steps. The river test drives the character off checkpoint 2 repeatedly using the W key.',
    table(['Check','Result'],checks),
    '## Two scene tours',
    'The development tour loads the fifteen main stages and four Depths routes and returns home twice at high detail, one complete camera orbit apart. Counts show single views on the second pass. Geometry and texture columns show live Three.js counts for the first and second passes. A one-pixel read before timing drains the previous frame. Build time measures synchronous scene replacement. First submit includes that work and the next frame. GPU presentation is asynchronous.',
    table(['Scene','Stone','Draws','Triangles','Geometries','Textures','Build ms','First submit ms'],memoryRows),
    'Chromium reported '+mb(usage[0])+' MiB and '+mb(usage[1])+' MiB of JS heap after forced collection at the end of each tour. Two snapshots can indicate retention but cannot establish long-term memory stability or physical GPU memory use.',
    errors.length?'Open findings\n\n'+errors.map(e=>'- '+e).join('\n'):'All scripted checks passed.'
  ].join('\n\n')
  writeFileSync(out,report+'\n')
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
