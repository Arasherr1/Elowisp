// Run against an isolated Vite server. Inject fixtures only in the test browser.
// node scripts/cinematic-views.mjs http://localhost:5174 ../captures revision
import { chromium } from 'playwright'
import { mkdirSync,writeFileSync,existsSync,readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [server,out,revision]=process.argv.slice(2),base=new URL(server)
assert.ok(['localhost','127.0.0.1'].includes(base.hostname) && out && revision)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||
  (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const errors=[]
const fixture=`
window.pose=(n,depth,stone,label,at)=>{
  if(closing)leave()
  t=4.2
  if(!n){window.tick();return}
  window.tour(n,stone,depth)
  run.time=2.8
  const {player:p,light,journey:d,level}=run
  if(label==='secret'){
    if(depth)d.spans[4].reset(true)
    p.reset(level.secret,level.secret.y)
    light.take(p)
    run.revealed=true
  }
  if(label==='late' && depth){
    d.reset(3)
    p.reset({x:36,z:0},level.lands[3].y)
    light.take(p)
  }
  // These two final checkpoints precede their last interaction. The dev
  // finish flag positions the actor at the gate but does not grow the plants.
  if(!depth && (label==='landmark' || label==='ending')){
    if(n===12){d.reset(4);d.roots=d.bloom=d.growth[4]=1}
    if(n===13){d.reset(5);d.awakening=label==='ending'?8:5.98}
  }
  if(label==='landmark'){
    if(depth){
      d.reset(4)
      p.reset({x:run.exit.x-2,z:0},run.exit.y)
    }else if(n===12){
      p.reset({x:41.38,z:0},1.95)
    }else if(n===13){
      p.reset({x:50.2,z:0},5.4)
    }else if(n===14)p.reset({x:51.4,z:0},1.1)
    else {
      d.reset(5)
      d.active=d.desks[2]
      d.active.start()
      for(const k of [1,2,3])d.active.visit(k)
      d.active.confirm()
      d.active.advance(.56)
      p.reset({x:48.21,z:0},0)
    }
    light.take(p)
  }
  if(label==='ending'){
    if(depth)d.reset(4)
    params.set('finish',String(at))
  }
  window.tick()
  if(label==='ending')window.tick()
}
window.record=()=>{
  const {render:r,memory,programs}=renderer.info
  const gl=renderer.getContext()
  return {pixels:canvas.toDataURL('image/webp',.96).split(',')[1],error:gl.getError(),
    buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],calls:r.calls,triangles:r.triangles,
    points:r.points,...memory,programs:programs.length,camera:camera.matrixWorld.toArray(),
    player:canvas.dataset.player,route:canvas.dataset.route,id:canvas.dataset.level,detail:quality.detail,
    at:closing?seconds:null,time:run?.time}
}`
try{
 for(const quality of (process.env.TIERS||'high,ultra,medium,low').split(',')){
  const path=out+'/'+quality+'.json',rows=existsSync(path)?JSON.parse(readFileSync(path)): []
  for(const wide of [false,true]){
   const viewport=wide?{width:640,height:360}:{width:360,height:640}
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:3,serviceWorkers:'block'})
   page.setDefaultTimeout(180000)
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
   await page.addInitScript(q=>{
     localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:q,muted:true}))
     let raf,t=100
     window.requestAnimationFrame=f=>(raf=f,1)
     window.tick=()=>raf(t+=1000/60)
   },quality)
   await page.goto(new URL('?forest',base).href)
   for(const i of [0,16,17,18,19,12,13,14,15,1,2,3,4,5,6,7,8,9,10,11]){
     const depth=i>15,n=depth?i-4:i,name=depth?'depths'+n:n>=12?'dawn'+n:n?'original'+n:'home'
     if(process.env.SCENES && !process.env.SCENES.split(',').includes(name))continue
     const last=depth?2:n-9
     const poses=n<12?[['route',n?1:0]]:quality==='low'||quality==='medium'?[['early',1]]:
       [['entry',0],['early',1],['middle',depth?2:Math.ceil(last/2)],['late',last],['secret',1],['landmark',last],['ending',last]]
     for(const [label,stone] of poses){
       if(process.env.POSES && !process.env.POSES.split(',').includes(label))continue
       const file=[quality,wide?'wide':'tall',name,label].join('-')+'.webp'
       if(rows.some(r=>r.file===file))continue
       const {pixels,...row}=await page.evaluate(args=>{window.pose(...args);return window.record()},
         [n,depth,stone,label,depth&&n===15?24:1.6])
       assert.deepEqual(errors,[])
       assert.equal(row.id,n?'meadow-'+n:'home')
       assert.equal(row.route==='depths',depth)
       assert.equal(row.error,0)
       assert.ok(row.calls<=100&&row.triangles<=150000,file+' '+row.calls+' '+row.triangles)
       writeFileSync(out+'/'+file,Buffer.from(pixels,'base64'))
       rows.push({file,revision,quality,wide,name,stone,label,...row})
       writeFileSync(path,JSON.stringify(rows,null,1))
       console.log(file,row.calls,row.triangles,row.buffer.join('x'))
     }
   }
   await page.close()
  }
 }
}finally{await browser.close()}
