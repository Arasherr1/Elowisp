// Controlled visual fixtures, not a route test. Run this file against either local
// Vite revision. Bind the existing scene only in the intercepted dev module.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const base=new URL(process.argv[2]||'http://127.0.0.1:5173/')
assert.ok(['127.0.0.1','localhost','[::1]'].includes(base.hostname))
const dest=process.argv[3]||'obstacle-views'
const filter=process.argv.slice(4).map(Number)
const quality=process.env.DETAIL||'high', wide=!!process.env.WIDE
const reduced=!!process.env.STILL
mkdirSync(dest,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||
  (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const errors=[]
try{
  const page=await browser.newPage({viewport:wide?{width:844,height:390}:{width:360,height:640},
    isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/api/**',r=>r.abort())
  await page.route(url=>url.pathname==='/src/main.ts',async r=>{
    const response=await r.fetch()
    await r.fulfill({response,body:await response.text()+
      '\nwindow.inspectWorld=()=>({run,meadow,camera,renderer,settings,breeze,stage,player,updateForest,trackRun});'})
  })
  await page.addInitScript(([quality,reduced])=>{
    localStorage.setItem('elowisp.settings.v1',JSON.stringify({quality,muted:true,reducedMotion:reduced,reducedEffects:reduced}))
    window.requestAnimationFrame=()=>1
  },[quality,reduced])
  await page.goto(new URL('?forest',base).href)
  assert.deepEqual(errors,[])
  // name, level, checkpoint, player x, z, elevation. Coordinates remain fixed
  // across builds. Focus on the next object at the normal camera pitch.
  const scenes=[
    ['garden',0,0,1.5,2],['lantern',0,0,11,1.45],['leaves',0,0,-5.4,3.55],
    ['entry',1,0,0],['stones',1,1,4.8],['flower',1,3,18.3,-.45],
    ['lilies',1,1,5.25],['fold',1,1,5.25],['ferry',1,4,22.8],['eclipse',1,5,36.3],
    ['wind',2,1,5.72],['dial',2,5,31.8],['thief',2,6,45.5],
    ['wall',3,0,3.35],['charge',3,0,3.35],['debris',3,0,3.35],['ramp',3,1,11.27],
    ['dive',3,3,24,0,1.8],['rest',3,3,24,0,1.8],
    ['spring',4,0,2.67],['vine',4,1,11.2,0,2.4],['warning',4,1,11.2,0,2.4],
    ['spirit',4,2,25.1,0,2.4],
    ['mirror',5,0,2],['prism',5,0,2],['crossing',5,0,8.46],
    ['vault',5,1,17.6,-1.5],['frost',6,0,4.31],['melt',6,0,4.31],
    ['falls',6,1,14.36,-1.12],['slide',6,1,10.35],['knot',7,1,16.99,0,2.4],
    ['roots',7,2,38.82,0,2.4],['heart',7,3,54.33,0,2.4],
    ['marsh',8,0,3.55],['relay',8,1,15.86],['boat',8,2,27.32],
    ['cliffs',9,0,2.36],['bridge',9,0,3.48],['bait',9,1,15.49],['cap',9,2,23.5],
    ['door',10,0,3.8],['open',10,0,3.8],['split',10,1,10.45],['echo',10,1,15],
    ['heavy',10,2,26.8],['track',10,2,30.78,.78],['skiff',11,0,3.19],
    ['focus',11,1,14.12],['ice',11,1,17.49],['twins',11,2,32.97,.45],
    ['ascent',11,2,34.2],['bloom',11,2,40.54,0,1.12]
  ]
  // Supplementary transition and secret views. The forest start owns every
  // flower, so explicitly arrange the uncollected state in reveal fixtures.
  const transitions=[
    ['cloud',1,5,36.3],['stun',1,5,36.3],['scatter',1,3,18.3,-.45],
    ['growing',4,1,11.2,0,2.4],['passage',6,0,4.31],['freeze',6,0,4.31],
    ['unbound',7,2,38.82,0,2.4],['reeds',8,1,10.33,-1.49],
    ['reflection',10,1,10.4,1.66],['aligned',10,2,28.68,-.62],
    ['shelf',11,1,17.15],['late',11,1,17.49]
  ]
  const selected=process.env.ONLY?.split(',')
  // Replay the normal pickup, walk, aim and release at 60 Hz. No pose edits
  // or fake contacts. Store every sixth frame for the short art review.
  if(process.env.MOTION){
    const result=await page.evaluate(()=>{
      window.tour(3)
      const {run,meadow,settings,renderer,camera,breeze,trackRun}=window.inspectWorld()
      const keys={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
      const frames=[]
      let tick=0,hit=false
      const move=(n,input={})=>{
        const action={...keys,...input}
        for(let i=0;i<n;i++,tick++){
          run.update(1/60,action)
          if(run.player.shieldTime>0)hit=true
          trackRun(run,1/60,tick===0,action.x,action.light)
          breeze.time.value=run.time
          meadow.update(!!action.x||!!action.z,settings)
          if(tick>=102 && tick%6===0){
            renderer.render(meadow.scene,camera)
            frames.push(renderer.domElement.toDataURL().split(',')[1])
          }
        }
      }
      move(1,{release:true})
      move(72,{x:1})
      move(6,{z:1})
      move(24,{light:true,aimX:1})
      move(1,{release:true,aimX:1})
      move(184)
      return {frames,hit,broken:run.summit.ram.broken}
    })
    assert.ok(result.hit && result.broken,'The lure should draw a charge through the player and break the wall')
    assert.deepEqual(errors,[])
    result.frames.forEach((f,i)=>writeFileSync(dest+'/'+String(i).padStart(2,'0')+'.png',Buffer.from(f,'base64')))
    console.log(result.frames.length,'frames, contact and break confirmed')
  }
  const poses=process.env.EXTRA?[...scenes,...transitions]:scenes
  for(const args of process.env.MOTION?[]:poses){
    const [name,id]=args
    if(selected && !selected.includes(name))continue
    if(filter.length&&!filter.includes(id))continue
    const result=await page.evaluate(({args:[name,n,stone,x,z=0,y=0],close})=>{
      if(n)window.tour(n,stone)
      const {run:r,meadow,camera,renderer,settings,breeze,stage,player,updateForest}=window.inspectWorld()
      const t=1.43
      breeze.time.value=settings.reducedMotion?0:t
      if(n){
        r.time=t
        const {light,player:p,puzzle:q,summit:s,journey:j}=r
        p.reset({x,z},y)
        light.take(p)
        function put(point){light.mode='ground';light.pos={x:point.x,y:point.y||0,z:point.z}}
        function solve(i,dt=1,dir=[]){
          const relay=q.relays[i]
          dir.forEach((d,k)=>relay.mirrors[k].direction=d)
          put(relay.spec.socket)
          relay.update(dt,r)
        }
        function stay(i){
          const f=j.friend
          f.state='stay';f.carries=true;f.post=j.posts[i]
          Object.assign(f.pos,f.post)
          put(f.post)
        }
        switch(name){
          case 'entry':put({x:.95,z:0});break
          case 'flower':case 'scatter':r.flower=false;r.revealed=true;break
          case 'lilies':case 'fold':
            put({x:7.4,z:0});for(const bud of r.buds)bud.update(.31,light)
            if(name==='fold'){light.take(p);for(const bud of r.buds)bud.update(1.28,light)}
            break
          case 'ferry':put(r.ferry);break
          case 'cloud':r.eclipse.update(1.5,p,light,false);break
          case 'stun':
            r.eclipse.update(2.1,p,light,false)
            r.eclipse.crawlers[0].stun=2.4
            break
          case 'eclipse':r.eclipse.update(2.1,p,light,false);break
          case 'wind':case 'dial':r.wind=2;break
          case 'thief':r.thief.state='flee';r.thief.x=47.4;put(r.thief);light.mode='stolen';light.pos.y=.6;break
          case 'charge':put({x:6.85,z:0});s.ram.update(.02,p,light);break
          case 'debris':s.ram.broken=true;break
          case 'ramp':s.ramp.lift=.88;put({x:s.ramp.tip,z:0,y:1.584});break
          case 'dive':case 'rest':
            s.boss.update(.02,p,light);s.boss.update(.66,p,light)
            if(name==='rest'){p.x=22.7;s.boss.update(.55,p,light);s.boss.update(.33,p,light)}
            break
          case 'spring':put(q.map.springs[0]);break
          case 'growing':solve(0,.24);break
          case 'vine':case 'warning':solve(0);light.take(p)
            if(name==='warning')q.relays[0].update(2.82,r);break
          case 'spirit':solve(1);break
          case 'prism':case 'crossing':solve(0,1,[3]);break
          case 'vault':solve(1,1,[3]);break
          case 'melt':solve(0,.68);break
          case 'passage':case 'freeze':
            solve(0,1.14)
            if(name==='freeze'){light.take(p);q.relays[0].update(1.84,r)}
            break
          case 'unbound':solve(2,1.3);break
          case 'heart':put(q.map.heart);q.heart=.74;break
          case 'marsh':stay(0);j.update(.016);break
          case 'reeds':stay(1);r.flower=false;j.update(.016);break
          case 'relay':stay(2);j.update(.016);break
          case 'boat':stay(3);break
          case 'bridge':stay(0);j.clock=3.6;break
          case 'bait':stay(2);j.chase=.47;break
          case 'cap':stay(3);j.clock=3.45;break
          case 'open':stay(1);j.mirrors[0].direction=1;break
          case 'split':case 'echo':stay(2);j.mirrors[1].direction=0;j.mirrors[2].direction=1;break
          case 'reflection':stay(2);j.mirrors[1].direction=1;j.update(.016);break
          case 'aligned':stay(3);j.heavy.x=30;break
          case 'heavy':case 'track':stay(3);j.ram.chargeAt(j.track);break
          case 'skiff':stay(0);j.heat=.37;break
          case 'focus':stay(1);j.mirrors[0].direction=1;j.mirrors[1].direction=0;j.melt=.43;break
          case 'ice':j.melt=1;j.ice=3.68;break
          case 'shelf':j.melt=1;j.ice=4.47;break
          case 'late':j.melt=1;j.ice=.62;break
          case 'twins':stay(3);j.roots=.6;break
          case 'ascent':case 'bloom':j.roots=1;j.sunrise=1;break
        }
        if(['bloom','flower','scatter','reeds'].includes(name)){
          r.complete=name==='bloom'
          meadow.update(false,settings)
          r.time+=2.85
          if(name==='scatter'){
            r.flower=true
            meadow.update(false,settings)
            r.time+=.36
          }
        }
        camera.track(x,y,z,.016,true)
        meadow.update(false,settings)
      }else{
        player.reset({x,z},0)
        camera.resetFollow(x-.883,z-1.24)
        updateForest(.016,false)
      }
      const scene=n?meadow.scene:stage.scene
      function render(){
        renderer.render(scene,camera)
        const {calls,triangles}=renderer.info.render
        return {png:renderer.domElement.toDataURL().split(',')[1],calls,triangles}
      }
      const normal=render()
      if(!close)return [normal]
      camera.zoom=1.8;camera.updateProjectionMatrix()
      const detail=render()
      camera.zoom=1;camera.updateProjectionMatrix()
      return [normal,detail]
    },{args,close:!wide&&!reduced&&quality==='high'})
    for(const [i,{png,calls,triangles}] of result.entries()){
      assert.ok(calls<=100&&triangles<=150000,name+' '+calls+' '+triangles)
      assert.deepEqual(errors,[])
      writeFileSync(dest+'/'+name+(i?'-detail':'')+'.png',Buffer.from(png,'base64'))
      if(!i)console.log(id,name,calls,triangles)
    }
  }
}finally{await browser.close()}
