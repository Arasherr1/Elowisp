import * as T from 'three'
import type { Run } from '../game/run'
import type { Position } from '../game/player'
import { Echo } from '../game/echo'
import { Dawn } from '../game/dawn'
import type { Detail } from './quality'
import { random } from './art'

// Pool a small number of world-space sparks, petal motes and droplets. Only
// emission updates vertex buffers. The GPU advances each short-lived arc.
export function traces(run:Run,detail:Detail=2) {
  const root=new T.Group()
  const count=[36,64,96][detail]
  const geometry=new T.BufferGeometry()
  const make=(name:string,n:number)=>{
    const attr=new T.BufferAttribute(new Float32Array(n*count),n).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name,attr)
    return attr
  }
  const pos=make('position',3),motion=make('motion',4),ink=make('ink',4)
  const time={value:0}
  const motes=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time},
    vertexShader:`
      attribute vec4 motion, ink;
      uniform float time;
      varying vec3 color;
      varying float life;
      void main(){
        float age=time-motion.w;
        life=ink.w-age;
        if(life<=0. || age<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 p=position+age*motion.xyz;
        p.y-=age*age*(ink.b>.8?3.2:1.25);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=1.+floor(5.*clamp(life,0.,1.));
        color=ink.rgb;
      }`,
    fragmentShader:`
      varying vec3 color;
      varying float life;
      void main(){
        vec2 q=abs(gl_PointCoord-.5);
        if(life<0. || (q.x>.18 && q.y>.18))discard;
        gl_FragColor=vec4(color,1.);
      }`
  }))
  motes.renderOrder=6
  motes.frustumCulled=false
  root.add(motes)
  const waves=Array.from({length:3},()=>{
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xc0fffa})
    const ring=new T.Mesh(new T.RingGeometry(.94,1,28),mat)
    ring.rotation.x=-Math.PI/2
    ring.visible=false
    root.add(ring)
    return {ring,born:-2}
  })
  const rng=random(188+run.level.number)
  let head=0, ripple=0, visibleUntil=0
  function emit(p:Position,n:number,h:number,water=false){
    n=Math.ceil(n*(.45+.275*detail))
    for(let i=0;i<n;i++){
      const a=rng()*Math.PI*2,r=.26+rng()*(water?1.64:1.1)
      pos.setXYZ(head,p.x,p.y+h,p.z)
      motion.setXYZW(head,Math.cos(a)*r,.23+rng()*(water?2.5:1.8),Math.sin(a)*r,run.time)
      ink.setXYZW(head,water?.52+rng()*.47:1,water?1:.72+rng()*.27,water?1:.28+rng()*.48,.29+rng()*.55)
      head=(head+1)%count
    }
    pos.needsUpdate=motion.needsUpdate=ink.needsUpdate=true
    visibleUntil=run.time+1
  }
  function splash(p:Position,height:number){
    const wave=waves[ripple++%waves.length]
    wave.born=run.time
    wave.ring.position.set(p.x,height,p.z)
    emit(wave.ring.position,12,.015,true)
  }
  let previous=run.light.mode, grounded=true, stone=run.stone, flower=run.flower
  const buds=run.buds.map(b=>b.active)
  // Sample already-resolved changes. Never replay a pulse on a scene rebuild,
  // missed step, preference change or checkpoint restore.
  const changes:((enabled:boolean)=>void)[]=[]
  function watch(read:()=>boolean,on:()=>void){
    let was=read()
    changes.push(enabled=>{
      const now=read()
      if(enabled && now && !was)on()
      was=now
    })
  }
  for(const r of run.puzzle?.relays??[]){
    const {wall,socket,circuit,bridge}=r.spec
    watch(()=>r.lit,()=>emit(socket,6,.21))
    if(bridge)watch(()=>r.growth===1,()=>emit(bridge.from,9,.1))
    if(circuit)watch(()=>r.solved,()=>emit(circuit.receiver,12,.82))
    if(wall)watch(()=>r.passable,()=>emit(wall,13,.25,r.spec.wallKind!=='roots'))
  }
  const j=run.journey
  if(j){
    for(const q of j.posts)watch(()=>j.friend.powers(q),()=>emit(q,6,.33))
    if(j instanceof Echo)watch(()=>j.aligned,()=>emit(j.heavy,10,.59))
    if(j instanceof Dawn)watch(()=>j.twin,()=>emit(j.root,15,.16))
  }
  const peak=run.summit
  if(peak){
    watch(()=>peak.ram.broken,()=>emit({x:7.5,y:0,z:0},21,.51))
    watch(()=>peak.ram.secret,()=>emit(run.level.secret,13,.36))
    watch(()=>peak.boss.phase==='stuck',()=>emit(peak.boss,10,.12))
  }
  let attempt=run.eclipse
  let muted=false
  function update(reduced:boolean){
    const {player,light,time:t}=run
    time.value=t
    const reset=attempt!==run.eclipse || reduced!==muted
    if(reset){
      head=visibleUntil=0
      for(const wave of waves)wave.born=-2
      ink.array.fill(0)
      ink.needsUpdate=true
      attempt=run.eclipse
      muted=reduced
    }
    const enabled=!reset && !reduced
    for(const change of changes)change(enabled)
    if(enabled){
      if(previous!==light.mode){
        if(light.mode==='lost')splash(light.pos,-.54)
        if(light.mode==='ground' || light.mode==='held')emit(light.pos,13,.17)
      }
      if(light.mode==='flight')emit(light.pos,1,0)
      if(stone!==run.stone || flower!==run.flower)emit(player,25,.42)
      if(player.grounded && !grounded){
        if(run.buds.some(b=>Math.hypot(b.x-player.x,b.z-player.z)<.9))splash(player,.038)
        else emit(player,5,.04)
      }
    }
    for(let i=0;i<buds.length;i++){
      const b=run.buds[i]
      if(enabled && !buds[i] && b.active)splash(b,.02)
      buds[i]=b.active
    }
    previous=light.mode
    grounded=player.grounded
    stone=run.stone
    flower=run.flower
    motes.visible=!reduced && visibleUntil>t
    for(const wave of waves){
      const age=t-wave.born
      wave.ring.visible=!reduced && age<.78
      if(wave.ring.visible){
        wave.ring.scale.setScalar(.18+age*1.7)
        wave.ring.material.opacity=.85-age
      }
    }
  }
  return {root,update}
}
