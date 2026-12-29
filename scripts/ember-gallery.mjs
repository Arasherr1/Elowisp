// Dev server only. Seed fixed poses without adding shortcuts to the game.
// Usage: node scripts/ember-gallery.mjs http://127.0.0.1:5173/ ../views
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const [server,out]=process.argv.slice(2),base=new URL(server)
assert.ok(out && ['localhost','127.0.0.1'].includes(base.hostname))
mkdirSync(out,{recursive:true})
const rows=[],errors=[]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const width=Number(process.env.WIDTH||360),height=Number(process.env.HEIGHT||720)
const fixture=`
window.fixture=(name)=>{
  window.tour(15,0,true)
  const {player:p,light,journey:d}=run
  const [n,x,y,z]={
    entrance:[0,0,0,0],first:[0,3.31,0,.72],second:[1,11,.15,0],
    secret:[1,13,.68,-6.73],third:[2,24,.62,0],fourth:[3,36,1,0],
    lift:[3,38.6,1,0],gate:[4,48.5,3.6,0],end:[4,50.1,3.6,0]
  }[name]
  d.reset(n)
  run.stone=Math.min(n,2)
  p.reset({x,z},y)
  light.take(p)
  run.time=2.8
  if(name==='secret')d.spans[4].reset(true)
  if(name==='first' || name==='lift'){
    const span=d.spans[n]
    span.reset(true)
    span.secured=false
    span.remaining=4
    if(name==='lift'){d.flight=span;d.ride=.5}
  }
}
window.seek=(t)=>{
  if(!closing)throw Error('Missing completion')
  seconds=t-1/60
  run.time=2.8+seconds
}
window.metrics=()=>{
  const c=renderer.getContext(),{render:r,memory,programs}=renderer.info
  const buffers=new Set(),shaders=new Set()
  let bytes=0,texels=0
  const textures=new Set()
  meadow.scene.traverse(o=>{
    for(const entry of Object.values(o.material?.uniforms??{})){
      const t=entry.value
      if(t?.isDataTexture && !textures.has(t)){
        texels+=t.image.data.byteLength
        textures.add(t)
      }
    }
    if(o.geometry)for(const a of [...Object.values(o.geometry.attributes),o.geometry.index,o.instanceMatrix,o.instanceColor]){
      if(a?.array&&!buffers.has(a.array)){buffers.add(a.array);bytes+=a.array.byteLength}
    }
  })
  for(const p of programs)for(const s of [p.vertexShader,p.fragmentShader])if(s)shaders.add(s)
  const bird=meadow.scene.getObjectByName('caldera-guardian')
  return {calls:r.calls,triangles:r.triangles,points:r.points,...memory,programs:programs.length,bytes,texels,
    source:[...shaders].reduce((a,s)=>a+(c.getShaderSource(s)?.length||0),0),
    camera:camera.matrixWorld.toArray(),player:canvas.dataset.player,bird:bird?.position.toArray(),
    route:canvas.dataset.route,stone:run.stone,duration:closing?.duration,seconds:closing?seconds:null,
    view:[canvas.width,canvas.height],error:c.getError()}
}
`
try{
 for(const quality of (process.env.TIERS||'medium,high,ultra').split(',')){
  const page=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:3,viewport:{width,height},serviceWorkers:'block'})
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  await page.route('**/*',async r=>{
    const u=new URL(r.request().url())
    if(u.origin!==base.origin||u.pathname.startsWith('/api/')||r.request().method()!=='GET')return r.abort()
    if(u.pathname==='/src/main.ts'){
      const response=await r.fetch()
      return r.fulfill({response,body:await response.text()+fixture})
    }
    return r.continue()
  })
  await page.addInitScript(([quality,reducedMotion])=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality,muted:true,reducedMotion}))
    let t=100,raf
    window.requestAnimationFrame=f=>(raf=f,1)
    window.tick=()=>raf(t+=1000/60)
    window.sample=(pose,at)=>{
      const c=document.querySelector('canvas').getContext('webgl2')
      if(at===null){window.fixture(pose);window.tick()}
      else window.seek(at)
      const start=performance.now()
      window.tick()
      const submit=performance.now()-start
      c.readPixels(0,0,1,1,c.RGBA,c.UNSIGNED_BYTE,new Uint8Array(4))
      const through=performance.now()-start
      return {submit,through,...window.metrics()}
    }
  },[quality,process.env.CALM==='1'])
  for(const orientation of (process.env.ORIENT||'portrait,landscape').split(',')){
    await page.setViewportSize(orientation==='portrait'?{width,height}:{width:height,height:width})
    await page.goto(new URL('?level=15&depths',base).href)
    await page.evaluate(()=>{window.tick();return document.fonts.ready})
    const capture=async(name,at=null)=>{
      const file=[quality,orientation,name].join('-')
      const info=await page.evaluate(args=>window.sample(...args),[name,at])
      const samples=Number(process.env.SAMPLES??0)
      if(at!==null && samples>0){
        // Revisit this exact shot with resident resources and fence each
        // frame. Keep this separate from the live RAF interval report.
        info.warm=await page.evaluate(([name,t,n])=>{
          const frames=[]
          for(let j=0;j<n;j++){
            const f=window.sample(name,t)
            if(f.error)throw Error('GL error '+f.error)
            frames.push([f.submit,f.through])
          }
          return frames
        },[name,at,samples])
      }
      assert.equal(info.route,'depths')
      assert.equal(info.error,0)
      assert.deepEqual(errors,[])
      assert.ok(info.calls<=100 && info.triangles<=150000,JSON.stringify(info))
      console.log(file,info.calls,info.triangles,info.view)
      rows.push({file,quality,orientation,name,...info})
      writeFileSync(out+'/frames.json',JSON.stringify(rows,null,2))
      await page.screenshot({path:out+'/'+file+'.png',animations:'disabled'})
      return info
    }
    for(const pose of (process.env.POSES||'entrance,first,second,secret,third,fourth,lift,gate').split(',').filter(Boolean))
      await capture(pose)
    const end=await capture('end')
    for(const t of (process.env.TIMES|| (end.duration<7?'1.5,3.5':'1.5,3.5,5,6.9,7.7,8.7,10,12.5,14,15.8,17.5,20,23,25,26.5,27,29,31,33')).split(',').map(Number))
      if(t>0&&t<end.duration)await capture('t'+t,t)
  }
  await page.close()
 }
}finally{await browser.close()}
