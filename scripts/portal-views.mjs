// Controlled camera and save states for paired comparisons on two local Vite builds.
// No game hooks or save traffic leave this Playwright context.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const base=new URL(process.argv[2] || 'http://127.0.0.1:5173/')
assert.ok(['localhost','127.0.0.1'].includes(base.hostname))
const dest=process.argv[3]||'portal-views'
const detail=process.env.DETAIL||'high', still=!!process.env.STILL
const match=process.argv[4] && JSON.parse(readFileSync(process.argv[4]+'/bounds.json','utf8'))
const quick=!!process.env.QUICK, film=!!process.env.FILM
const [width,height,dpr]=(process.env.SIZE||'360x640x2').split('x').map(Number)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||
  (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
mkdirSync(dest,{recursive:true})
const errors=[], bounds={}, mismatches=[]
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,
    isMobile:width<1100,hasTouch:width<1100,serviceWorkers:'block'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/api/**',r=>r.abort())
  await page.route(u=>u.pathname==='/src/main.ts',async r=>{
    const response=await r.fetch()
    await r.fulfill({response,body:await response.text()+
      '\nwindow.viewPortal=()=>({stage,meadow,camera,renderer,player,settings,run,catalog:destinations.slice(0,15),breeze,data,updateForest,'+
      'clock:value=>{t=value},forest:explore=>{dispose(stage.scene);stage=home(data,quality.detail,explore)}});'})
  })
  await page.addInitScript(({detail,still})=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality:detail,muted:true,
      reducedMotion:still,reducedEffects:still}))
    window.requestAnimationFrame=()=>1
  },{detail,still})
  await page.goto(new URL('?forest',base).href)
  assert.deepEqual(errors,[])
  await page.evaluate(()=>{window.restored=structuredClone(window.viewPortal().data)})
  const poses=[
    ['trio',1],['gold',2],['tide',1],['rose',3],['lock',3],['unmarked',1],
    ['near',1],['entry1',1],['exit1',1]
  ]
  if(!quick && !film){
    for(let n=4;n<=11;n++)poses.push(['forest'+n,n])
    for(let n=2;n<=11;n++){
      poses.push(['entry'+n,n])
      if(n!==7 && n!==11)poses.push(['exit'+n,n])
    }
    for(const time of [0,2,4,6,8,10])poses.push(['orbit'+time,1,time])
  }
  if(film){
    poses.length=0
    for(let i=0;i<=60;i++)poses.push(['idle'+String(i).padStart(2,'0'),1,i/10])
    for(let i=0;i<=8;i++)poses.push(['arrival'+i,1,i*.08])
  }
  for(const [name,index,at=4.2] of poses){
    const shot=await page.evaluate(({name,index,at,film})=>{
      const entry=name.startsWith('entry'),exit=name.startsWith('exit'),level=entry||exit
      const plain=name==='unmarked'||name.startsWith('orbit')
      const first=window.viewPortal()
      if(level)window.tour(index)
      else if(first.run)window.tour(0)
      const {catalog,renderer,clock,breeze,settings,camera,run,meadow,data,player,updateForest,forest}=window.viewPortal()
      const {gate}=catalog[index-1]
      const time=settings.reducedMotion?4.2:at
      clock(film?4.2:time)
      breeze.time.value=time
      breeze.decorations.value=settings.reducedMotion||settings.reducedEffects?0:1
      if(level){
        const pos=exit?run.exit:{x:0,y:0,z:0}
        run.time=time
        run.player.reset({x:pos.x-(exit?2.02:0),z:pos.z},pos.y)
        camera.track(run.player.x,run.player.y,run.player.z,0,true)
        meadow.update(false,settings)
      }else{
        const unlocked=plain?1:name==='lock'?2:12
        if(data.unlockedLevel!==unlocked){
          data.unlockedLevel=unlocked
          if(unlocked<12){data.flowers=[];data.planted=[];data.awakened=[]}
          else{
            data.flowers=catalog.map(c=>c.level.id)
            data.planted=window.restored.planted
            data.awakened=window.restored.awakened
          }
          forest(!plain)
        }
        const x=plain?.883:name==='trio'||film?1.5:gate.x+.86
        const z=plain?1.24:name==='near'?.83:name==='trio'||film?2:gate.z+1.48
        player.reset({x:name==='near'?gate.x:x,z},0)
        camera.resetFollow(x-.883,z-1.24)
        updateForest(0,false)
      }
      const scene=level?meadow.scene:window.viewPortal().stage.scene
      const subject=scene.children.find(c=>c.children[0]?.geometry?.attributes?.surface &&
        Math.abs(c.position.x-(entry?-1:exit?run.exit.x:gate.x))<.0001)
      if(!subject)throw Error('No portal '+name)
      if(name.startsWith('arrival')){
        breeze.time.value=0
        subject.flash()
        breeze.time.value=time
      }
      renderer.render(scene,camera)
      const {calls,triangles}=renderer.info.render
      const canvas=renderer.domElement
      const snap=()=>canvas.toDataURL().split(',')[1]
      const normal=snap()
      if(film && name.startsWith('idle') && !['idle00','idle15','idle30','idle45','idle60'].includes(name))
        return {normal,calls,triangles}
      // Isolate the same object at the same perspective. Exclude the spill
      // plane, which is light on the ground rather than solid architecture.
      const isolated=new scene.constructor(),clone=subject.clone()
      clone.children[1].visible=false
      isolated.add(clone)
      const color=renderer.getClearColor({copy:c=>c.clone()})
      renderer.setClearColor(0)
      renderer.render(isolated,camera)
      const gl=renderer.getContext(),{width:w,height:h}=canvas
      const pixels=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      let l=w,t=h,r=0,b=0
      for(let i=0;i<w*h;i++){
        if(!(pixels[i*4]||pixels[i*4+1]||pixels[i*4+2]))continue
        const x=i%w,y=h-1-Math.floor(i/w)
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
      }
      const mask=snap()
      renderer.setClearColor(color)
      return {normal,calls,triangles,mask,box:[l,t,r,b],origin:subject.position.toArray(),yaw:subject.rotation.y}
    },{name,index,at,film})
    assert.deepEqual(errors,[])
    assert.ok(shot.calls<=100 && shot.triangles<=150000,name)
    const write=(stem,image)=>writeFileSync(dest+'/'+stem+'.png',Buffer.from(image,'base64'))
    write(name,shot.normal)
    if(shot.mask){
      write(name+'-solo',shot.mask)
      assert.ok(shot.box[2]>shot.box[0]&&shot.box[3]>shot.box[1],name)
      bounds[name]={box:shot.box,origin:shot.origin,yaw:shot.yaw}
      if(!film && match && JSON.stringify(match[name])!==JSON.stringify(bounds[name]))mismatches.push([name,match[name],bounds[name]])
      console.log(name,shot.calls,shot.triangles,shot.box.join(','))
    }
  }
  if(film){
    for(const shot of Object.values(bounds))assert.deepEqual(shot,bounds.idle00)
    const solo=name=>readFileSync(dest+'/'+name+'-solo.png')
    assert.ok(solo('idle00').equals(solo('idle60')),'Expected a seamless six second cycle')
    assert.equal(solo('idle00').equals(solo('idle30')),still)
    assert.equal(solo('idle00').equals(solo('arrival3')),still)
  }
  writeFileSync(dest+'/bounds.json',JSON.stringify(bounds,null,2)+'\n')
  assert.deepEqual(mismatches,[])
}finally{await browser.close()}
