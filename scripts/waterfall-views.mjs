// Paired shots in local Vite only. Expose the existing game loop in this
// Playwright context to sample real camera positions without shipping hooks.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const [url, dir, reference] = process.argv.slice(2)
const base = new URL(url)
assert.ok(['localhost','127.0.0.1'].includes(base.hostname))
mkdirSync(dir,{recursive:true})
const measure = !!process.env.BENCH
const quick = measure || !!process.env.QUICK
const film = !!process.env.FILM
const sizes = [[390,705,2],[844,390,2],[320,480,2],[360,640,2],[390,844,3],[412,915,3]]
const results = {}
const baseline = reference && JSON.parse(readFileSync(reference+'/stats.json','utf8'))
const errors = []
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  for(const [width,height,dpr] of (quick || film?sizes.slice(0,1):sizes)){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,
      isMobile:true,hasTouch:true,serviceWorkers:'block'})
    page.setDefaultTimeout(90000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
    await page.route('**/api/**',r=>r.abort())
    await page.route(u=>u.pathname==='/src/main.ts',async r=>{
      const response=await r.fetch()
      await r.fulfill({response,body:await response.text()+
        '\nwindow.sampleFall=()=>({settings,quality,renderer,run,meadow,breeze,camera,setTime:v=>{t=v}})'})
    })
    await page.addInitScript(()=>{
      localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:'high',muted:true}))
      let ms=100
      window.requestAnimationFrame=fn=>{window.draw=fn;return 1}
      window.step=()=>window.draw(ms+=1000/60)
    })
    await page.goto(new URL('?level=5',base).href)
    const save=(key,src)=>writeFileSync(dir+'/'+key+'.png',Buffer.from(src,'base64'))
    const poses=[['cave',5,1],['echo',10,0,3.85]]
    if(width===390 && height===705 && !film && !measure)poses.push(['mouth',5,0],['shelf',5,2,42.86],
      ['last',5,3,59.86],['hollow',10,2,28.86],['ice',6,1],['river',1,0])
    for(const [tag,level,stone,x] of poses){
      const options=['high','low','medium','motion','effects']
      if((quick||poses.findIndex(p=>p[0]===tag)>1)&&!film)options.length=1
      if(film)options.splice(1,2)
      for(const mode of options){
        const key=tag+'-'+width+'x'+height+'-'+mode
        const shot=await page.evaluate(({mode,level,stone,x})=>{
          const {settings,quality,setTime}=window.sampleFall()
          const detail=['low','medium'].includes(mode)?mode:'high'
          Object.assign(settings,{quality:detail,reducedMotion:mode==='motion',reducedEffects:mode==='effects'})
          quality.sample(performance.now(),detail)
          window.tour(level,stone)
          const {run,camera,renderer,breeze}=window.sampleFall()
          if(x!==undefined)run.player.reset({x,z:0},0)
          setTime(4.2-1/60)
          window.step()
          const {calls,triangles}=renderer.info.render
          const {geometries,textures}=renderer.info.memory
          const canvas=renderer.domElement
          return {image:canvas.toDataURL().split(',')[1],calls,triangles,geometries,textures,
            clock:breeze.time.value,decorations:breeze.decorations.value,
            pose:[...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov,
              canvas.width,canvas.height,run.player.x,run.player.z,run.stone,quality.detail]}
        },{mode,level,stone,x})
        const {image,...metrics}=shot
        results[key]=metrics
        assert.deepEqual(errors,[])
        assert.ok(shot.calls<=100 && shot.triangles<=150000,key)
        assert.equal(shot.pose.at(-1),mode==='low'?0:mode==='medium'?1:2)
        const reduced=mode==='motion'||mode==='effects'
        assert.equal(shot.decorations,reduced?0:1,key)
        if(reduced)assert.equal(shot.clock,4.2,key)
        if(reference){
          const other=baseline[key]
          assert.deepEqual(metrics.pose,other.pose,key)
          if(tag==='ice'||tag==='river')assert.ok(readFileSync(reference+'/'+key+'.png').equals(Buffer.from(image,'base64')),key)
        }
        save(key,image)
        console.log(key,shot.calls,shot.triangles,shot.geometries,shot.textures)
        if(mode==='high' && (tag==='cave'||tag==='echo') && !film && !quick)
          await page.screenshot({path:dir+'/'+key+'-hud.png',scale:'css',animations:'disabled'})
        if(measure){
          // Force completion of a short batch, including the waterfall in
          // frame. Exclude loading, simulation and the screenshot encoder.
          const ms=await page.evaluate(()=>{
            const {renderer,meadow,camera,breeze}=window.sampleFall()
            const gl=renderer.getContext()
            const rgba=new Uint8Array(4)
            const drain=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
            for(let i=0;i<4;i++)renderer.render(meadow.scene,camera)
            drain()
            const start=performance.now()
            for(let i=0;i<16;i++){
              breeze.time.value=4.2+i/24
              renderer.render(meadow.scene,camera)
            }
            drain()
            return (performance.now()-start)/16
          })
          console.log(tag,'ms/frame',ms.toFixed(1))
          metrics.frameMs=ms
        }
        if(film){
          // Vary only the shared ornamental clock. The camera and the
          // simulation stay at the same point in the encounter.
          const frames=mode==='high'?36:2
          for(let i=0;i<frames;i++){
            const src=await page.evaluate(i=>{
              const {renderer,meadow,camera,breeze}=window.sampleFall()
              if(breeze.decorations.value)breeze.time.value=4.2+i/12
              renderer.render(meadow.scene,camera)
              return renderer.domElement.toDataURL().split(',')[1]
            },i)
            if(i===1)assert.equal(src===image,mode!=='high')
            save(key+'-'+i,src)
          }
          // Compare the same frame with and without the spray draw. This
          // detects a leaked decorative pixel even if the clock is frozen.
          if(reference){
            const visible=await page.evaluate(()=>{
              const {renderer,meadow,camera}=window.sampleFall()
              const layer=meadow.scene.getObjectByName('cave-spray')
              const frame=()=>{
                renderer.render(meadow.scene,camera)
                return renderer.domElement.toDataURL()
              }
              const withSpray=frame()
              layer.visible=false
              const withoutSpray=frame()
              layer.visible=true
              return withSpray!==withoutSpray
            })
            assert.equal(visible,!reduced,key)
          }
        }
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  writeFileSync(dir+'/stats.json',JSON.stringify(results,null,2)+'\n')
}finally{await browser.close()}
