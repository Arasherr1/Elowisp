import { Fronds } from './beyond/fronds'
import { fernery,raindrops } from './rain/terraces'
import { showers } from './rain/showers'
import * as T from 'three'
import { beds, gardens, outletPoint, rainflower, rootSeal, terraceSeal, valves, type Rain } from '../game/rain'
import type { Position } from '../game/player'
import { pos } from '../levels/types'
import { Shape, polar, tau, type Point, gold, sun } from './obstacles/carving'
import { bud, corolla, platform, terrace } from './rain/botany'
import { ring } from './perch'
import type { Detail } from './quality'

const bronze=0xad764e, edge=0xe7bd72, slate=0x193a40, jade=0x33866d
const xyz=({x,y,z}:Position,h=0):Point=>[x,y+h,z]

function pedestal(s:Shape,q:Position,r:number,foot:number){
  s.shell(q.x,q.z,10,[[foot,r*.78,0],[foot+.09,r,0x43595a],[foot+.18,r*.72,0x82956f],
    [q.y-.38,r*.53,slate],[q.y-.33,r*.66,edge],[q.y-.16,r*.94,jade],
    [q.y-.045,r,0x566258],[q.y,r*.92,edge],[q.y,r*.1,0x26424a]])
  for(let j=0;j<7;j++){
    const a=j*tau/7
    s.blade(polar(q.x,q.y-.24,q.z,a,.7*r),polar(q.x,q.y-.04,q.z,a+.29,r*1.24),r*.21,.04,0x21534d,jade)
  }
}

// A gutter cut into slate, with brass end caps and unlit arrowheads. Water
// is a separate strip. Its longitudinal coordinate follows the bend so
// current always travels from the selected leaf to the actual destination.
class Streams {
  private strip=new Shape()
  private coords:number[]=[]
  private distance=0

  // The curtain is continuous and opaque throughout. Body, edge flutes and
  // foam are part of the same mesh as the stream that feeds them.
  add(a:Point,b:Point,w:number,fall=false){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const angle=Math.atan2(dz,dx)
    const curtain=w>.5
    const pt=(u:number,k:number):Point=>{
      const bow=4*u*(1-u)
      const spread=fall?1+bow*(curtain?.056:-.14)+.19*u**8:1
      return [
        a[0]+dx*u+(fall?spread:-Math.sin(angle))*k*w,a[1]+dy*u,
        a[2]+dz*u+(fall?.2*bow+Math.cos(k*6.8)*.038:Math.cos(angle)*k*w)]
    }
    const n=fall?10:1,columns=curtain?8:fall?2:1
    const len=Math.hypot(dy,dx,dz)
    const uv=(u:number,k:number)=>this.coords.push(this.distance+u*len,k,u,fall?(curtain?2:1):0)
    for(let i=0;i<n;i++)for(let j=0;j<columns;j++){
      const u=i/n,v=(i+1)/n,l=2*j/columns-1,r=2*(j+1)/columns-1
      this.strip.face(0xffffff,pt(u,l),pt(u,r),pt(v,r),pt(v,l))
      uv(u,l);uv(u,r);uv(v,r)
      uv(u,l);uv(v,r);uv(v,l)
    }
    this.distance+=len
    if(fall){
      const radius=curtain?1.43:.29
      const foam=(k:number):Point=>[b[0]+radius*Math.cos(k),b[1]+.016,b[2]+radius*.61*Math.sin(k)]
      const surface=(k:number)=>this.coords.push(Math.cos(k),Math.sin(k),0,3)
      for(let j=0;j<16;j++){
        const k=j*tau/16,t=(j+1)*tau/16
        this.strip.face(0xffffff,[b[0],b[1]+.02,b[2]],foam(k),foam(t))
        this.coords.push(0,0,0,3);surface(k);surface(t)
      }
    }
  }
  mesh(clock:{value:number}){
    const g=this.strip.geometry()
    g.deleteAttribute('color')
    g.setAttribute('channel',new T.Float32BufferAttribute(this.coords,4))
    return new T.Mesh(g,new T.ShaderMaterial({
      uniforms:{clock},side:T.DoubleSide,
      vertexShader:`
        attribute vec4 channel;
        varying vec4 line;
        void main(){
          line=channel;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec4 line;
        uniform float clock;
        void main(){
          vec3 c;
          if(line.w>2.5){
            float d=length(line.xy);
            float wave=fract(d*2.3-.94*clock+.083*sin(9.*line.x-clock));
            if(wave<.74&&d>.49)discard;
            c=wave>.82?vec3(.74,.96,.89):vec3(.27,.64,.71);
          }else{
            float s=line.x-clock*(line.w>.5?1.92:1.15);
            float u=line.y*(line.w>1.5?3.7:1.)+.064*sin(s*3.5);
            float flute=sin(4.1*u+.41*sin(s*2.17+u));
            float crest=sin(9.*u+flute+.64*s);
            float seal=abs(line.y);
            float pressure=.49+.18*flute+.086*crest-.14*seal;
            if(line.w>.5){
              pressure+=.24*smoothstep(.82,1.,line.z)+.14*(1.-smoothstep(.0,.16,line.z));
              pressure+=line.w>1.5?-.112:.133;
            }else{
              pressure+=.12+.16*sin(s*6.-seal);
            }
            c=pressure<.24?vec3(.095,.33,.39):pressure<.41?vec3(.16,.51,.58):
              pressure<.57?vec3(.26,.66,.73):pressure<.71?vec3(.49,.8,.81):vec3(.77,.94,.88);
            if((crest>.88&&sin(s*4.+u)>.03)||seal>.95)c=mix(c,vec3(.79,.95,.89),.63);
          }
          gl_FragColor=vec4(c,1.);
        }`
    }))
  }
}

function channel(s:Shape,a:Position,b:Position,index:number){
  const heading=Math.atan2(b.z-a.z,b.x-a.x)
  const start=polar(a.x,a.y+.136,a.z,heading,.39)
  const end=polar(b.x,b.y+.136,b.z,heading,-.41)
  const stream=new Streams()
  const mid:Point=[(a.x+b.x)*.5,(a.y+b.y)*.5+.136,(a.z+b.z)*.5]
  if(index===1 && b===beds[4]){
    // The elevated nursery is fed along the stem at the side of the falls.
    start[1]=a.y+.94
    mid[1]=a.y+.83
    mid[0]-=.84
  }
  for(const [p,q] of [[start,mid],[mid,end]]){
    stream.add(p,q,.103)
    const side=Math.atan2(q[2]-p[2],q[0]-p[0])+Math.PI/2
    const offset=([x,y,z]:Point,w:number,h:number)=>polar(x,y+h,z,side,w)
    s.face(slate,offset(p,.181,-.032),offset(q,.181,-.032),offset(q,-.181,-.032),offset(p,-.181,-.032))
    for(const k of [-1,1]){
      s.spar(offset(p,k*.154,-.024),offset(q,k*.154,-.024),.058,.058,0x365357,0x91a78c,4)
    }
  }
  for(const k of [-1,1]){
    s.spar(polar(mid[0],mid[1]+.047,mid[2],heading,.133),
      polar(mid[0],mid[1]+.047,mid[2],heading+k*2.32,.173),.032,.034,bronze,edge,4)
  }
  return stream
}

function valve(){
  const s=new Shape()
  // The cut-out tip and long central vein show the selected outlet even
  // under the light halo. The entire blade pivots on the stone fulcrum.
  for(const side of [-1,1]){
    const span=(u:number,k:number):Point=>[u*1.41-.39,.09*Math.sin(u*3.4)+k*k*.147,
      side*k*.424*Math.sin(u*Math.PI)**.76]
    for(let i=0;i<6;i++){
      const a=i/6,b=(i+1)/6
      s.face(side===1?0x4db173:0x8cd578,span(a,0),span(b,0),span(b,1),span(a,1))
      s.spar(span(a,1),span(b,1),.036,.033,jade,0xf6e8a5,4)
      s.spar(span(a,0),span(b,0),.036,.029,0x629e62,edge,4)
      if(i%2)s.blade(span(a,0),span(b,.96),.022,.012,0xd7eb96,0xb2d68e)
    }
    s.spar([1.04,.142,0],[.72,.21,.24*side],.056,.05,bronze,sun)
  }
  s.shell(0,0,6,[[.08,.16,0],[.19,.16,bronze],[.265,.123,gold],[.374,0,sun]])
  return s.mesh()
}

function reservoir(fixed:Shape,q:Position,detail:Detail){
  const {x,y,z}=q
  fixed.shell(x,z,14,[[y,.52,0],[y+.14,.646,slate],[y+.26,.614,0x446762],
    [y+.311,.674,bronze],[y+.357,.65,edge],[y+.35,.557,0x53776b],[y+.089,.41,slate],[y+.09,0,0x242936]])
  const water=new Shape(), shoots=new Shape()
  water.ring(0,0,0,.527,.528,0x65b5c2,16)
  water.arc(0,.009,0,.453,.045,.34,2.43,0xc7fff0)
  water.arc(0,.009,0,.317,.026,3.42,5.56,0x9ae9e7)
  for(let i=0;i<6+detail*2;i++){
    const a=tau*i/(6+detail*2)
    const base=polar(0,.018,0,a,.45)
    const tip=polar(0,.29+.17*Math.cos(i*3.61),0,a,.68)
    shoots.blade(base,tip,.133,.098,0x509867,0xb6cd71)
    if(i%3===1)bud(shoots,...tip,.21)
  }
  const pool=water.mesh(), plants=shoots.mesh()
  plants.position.set(x,y+.234,z)
  // Discharge below the two lower lip stones, only while the input
  // line is actively pouring into a full basin.
  for(const side of [-1,1]){
    const u=x+side*.29
    fixed.spar([u,y+.31,z+.48],[u,y+.29,z+.68],.098,.084,bronze,edge)
  }
  return {pool,plants}
}

function sanctuary(s:Shape,scene:T.Scene,detail:Detail,stage:Rain,clock:{value:number}){
  const {x,y,z}=rainflower
  const stem=xyz(rainflower,-.22)
  s.shell(x,z,10,[[-.6,.77,0],[1.85,.9,slate],[2.1,.8,0x4c7772],[2.3,.5,edge],
    [y-.63,.29,0x275c55],[y-.12,.69,jade],[y,.46,0x9d4147]])
  const falls=new Streams()
  const roots=new Shape()
  for(let j=0;j<9;j++){
    const a=tau*j/9
    s.blade(stem,polar(x,y-.56,z,a,1.49),.34,.28,0x174647,jade)
    const b=polar(x,1.91,z,a,1.94)
    s.spar([x,2.3,z],b,.18,.052,0x404b3c,0x7a8457)
    roots.spar([x,2.42,z],polar(x,1.998,z,a,1.88),.08,.033,0x8fce8e,0xffdc8c)
    if(j===0 || j===4 || j===7){
      const p=polar(x,y+.14,z,a,2.12)
      falls.add(p,[p[0],j===7?-.56:1.97,p[2]],.104,true)
    }
  }
  // An inlaid root channel connects the high perch and both halves of
  // the seal. The water arrives before the flower opens.
  const runnel=new Streams()
  const parent=xyz(stage.posts[1],-.07),joint:Point=[41,2.27,-1.32]
  const base:Point=[x,2.32,z]
  for(const part of [parent,base,xyz(rootSeal,.1)]){
    s.spar(part,joint,.121,.097,0x1e594a,0x427754)
    const outer:Point=[part[0],part[1]+.127,part[2]]
    const inner:Point=[joint[0],joint[1]+.127,joint[2]]
    if(part===base)runnel.add(inner,outer,.067)
    else runnel.add(outer,inner,.067)
  }
  const flow=runnel.mesh(clock)
  scene.add(flow)
  const opening=[0,1,2].map(i=>corolla(i,detail))
  const core=new Shape()
  core.shell(0,0,12,[[0,.39,0],[.27,.53,0xf79c48],[.54,.39,gold],[.66,0,sun]])
  for(let j=0;j<11;j++){
    const a=tau*j/11
    const top=polar(0,.87+.14*Math.sin(j*2.44),0,a,.47)
    core.spar(polar(0,.19,0,a,.36),top,.034,.012,bronze,gold)
    core.shell(top[0],top[2],5,[[top[1]-.09,.046,0],[top[1],.086,0xffb366],[top[1]+.081,0,sun]])
  }
  const pollen=core.mesh(),water=falls.mesh(clock),veins=roots.mesh()
  pollen.userData.beacon=true
  for(const layer of opening)layer.userData.surface='petal'
  pollen.position.set(x,y,z)
  for(const layer of opening)layer.position.set(x,y,z)
  scene.add(...opening,pollen,water,veins)
  return (reduced:boolean)=>{
    for(let i=0;i<opening.length;i++){
      const t=T.MathUtils.smoothstep(stage.bloom,.16*i,.67+.16*i)
      const open=reduced?Number(t>0):t
      opening[i].scale.set(.22+.78*open,2.15-1.15*open,.22+.78*open)
      opening[i].position.y=y-.36*(1-open)
    }
    flow.visible=stage.roots>0 || stage.friend.powers(stage.posts[1])
    veins.visible=stage.roots>0
    veins.material.color.setScalar(.2+.8*stage.roots)
    pollen.visible=stage.bloom>.32
    pollen.scale.setScalar(stage.bloom)
    water.visible=stage.bloom>.84
  }
}

export function rainView(stage:Rain,scene:T.Scene,detail:Detail,ultra=false){
  const fronds=new Fronds(),drips:Point[]=[]
  const rainVeil=showers(scene,detail)
  const clock={value:0}
  const {run}=stage
  // A single mesh from the first valve to the exit defeated frustum culling.
  // Attach hardware to the nearest bed at construction. Nothing moves or
  // changes coordinates when a neighbouring bed falls out of view.
  const islets=new Shape()
  const banks=run.level.lands.map((land,i)=>{
    const shape=new Shape()
    terrace(shape,land,detail,i,drips)
    fernery(scene,islets,fronds,land,i,detail,ultra)
    return {land,shape}
  })
  // Keep the back edge separate so its broad radius cannot pull a
  // neighbouring valve assembly through the frustum.
  const sill=islets.mesh()
  sill.userData.surface='stone'
  scene.add(sill)
  const droplets=raindrops(scene,drips,detail,ultra)
  function bedAt({x,z}:Position){
    let nearest=banks[0],best=Infinity
    for(const bank of banks){
      const distance=(bank.land.x-x)**2+(bank.land.z-z)**2
      if(distance<best){best=distance;nearest=bank}
    }
    return nearest.shape
  }
  for(const [i,q] of stage.posts.entries())pedestal(bedAt(q),q,.73,i?1.95:1.3)

  // The two rain catchers always trickle. Only the companion can feed the
  // high spout. An alternate branch diverts the veil at the hidden nursery.
  const rain=new Streams(),suspended=new Streams(),veil=new Streams()
  for(const [i,p] of [pos(2.17,-2.32,2.37),pos(13.27,-2.59,3.16),stage.posts[0]].entries()){
    const q=valves[i===2?3:i].point
    const fixed=bedAt(q)
    if(i<2){
      pedestal(fixed,p,.61,q.y)
      // A cup of curled sepals catches the rain. The existing perch
      // remains unobstructed at the third source.
      for(let k=0;k<9;k++){
        const a=k*tau/9
        const outer=polar(p.x,p.y+.48+.09*Math.sin(3*a),p.z,a,.96)
        const arc=polar(p.x,p.y+.44,p.z,a+.11,.85)
        fixed.blade(xyz(p,-.14),outer,.25,.09,0x194648,0x469865)
        fixed.spar(arc,outer,.022,.018,0x68a87c,0xbacf85,3)
      }
      fixed.ring(p.x,p.y+.076,p.z,.47,.47,0x75c4b4)
    }
    const start=xyz(p,-.12),lip=xyz(q,1.43)
    if(i===1)lip[0]+=.54
    fixed.spar(start,lip,.145,.11,slate,0x7b9d72)
    fixed.spar(start,[lip[0],lip[1]+.05,lip[2]],.09,.074,0xb88653,edge)
    // Copper sleeves finish at the mouth of each nozzle. Dormant spouts
    // keep their hardware but lose the water and the splash together.
    const [x,y,z]=lip
    fixed.shell(x,z,8,[[y-.046,.109,0],[y+.02,.205,bronze],[y+.061,.182,edge],
      [y+.097,.201,jade],[y+.137,.141,bronze],[y+.147,.003,edge]])
    for(const side of [-1,1])fixed.blade([x,y+.06,z],[x+.31*side,y+.24,z-.09],.082,.056,jade,edge)
    const incoming=i===2?suspended:rain
    incoming.add(lip,xyz(q,.42),.093,true)
  }
  veil.add([11.81,3.84,-4.82],[11.81,-.55,-4.82],.82,true)
  // A planted stone header carries the five fluted spillways.
  const header=bedAt(run.level.secret)
  for(const [y,w,base,light] of [[3.82,.135,slate,bronze],[3.97,.169,jade,0x84b570]]){
    header.spar([10.58,y,-4.82],[13.05,y,-4.82],w,w,base,light,6)
  }
  for(let j=0;j<5;j++){
    const x=11.16+j*.32
    header.spar([x,3.91,-4.91],[x,3.763,-4.68],.139,.125,slate,0x487664,6)
    header.spar([x,3.79,-4.713],[x,3.741,-4.672],.144,.14,bronze,edge,6)
  }
  for(const x of [10.67,12.96]){
    header.spar([x,1.05,-5.24],[x,3.84,-4.82],.17,.13,slate,0x628f74)
    header.shell(x,-4.82,8,[[3.49,.127,0],[3.6,.215,jade],[3.68,.24,bronze],[3.74,.23,edge],[3.91,.21,jade]])
    for(let j=0;j<4;j++){
      const a=.38+j*.93
      header.blade([x,4.03,-4.82],polar(x,4.19+.11*Math.cos(a*3.),-4.82,a,.42),.117,.052,0x21534d,0x7dba71)
    }
    bud(header,x,4.1,-4.82,.36)
  }
  const high=suspended.mesh(clock),curtain=veil.mesh(clock)
  scene.add(rain.mesh(clock),high,curtain)

  const controls=valves.map(({point:q,branches},i)=>{
    const fixed=bedAt(q)
    fixed.shell(q.x,q.z,12,[[q.y,.48,0],[q.y+.12,.49,slate],[q.y+.177,.42,edge],
      [q.y+.21,.34,0x254443],[q.y+.32,.18,0x5b9674]])
    const lever=valve()
    lever.userData.surface='leaf'
    lever.position.set(q.x,q.y+.388,q.z)
    scene.add(lever)
    const arms=branches.map(outlet=>{
      const b=outletPoint(outlet)
      const flow=channel(fixed,q,b,i).mesh(clock)
      scene.add(flow)
      return {flow,angle:-Math.atan2(b.z-q.z,b.x-q.x)}
    })
    return {arms,lever}
  })
  const pools=beds.map((q,i)=>{
    const basin=reservoir(bedAt(q),q,detail)
    const spill=new Streams()
    for(const side of [-1,1]){
      const x=q.x+side*.29
      spill.add([x,q.y+.37,q.z+.66],[x,q.y+.038,q.z+.78],.036,true)
    }
    const overflow=spill.mesh(clock)
    overflow.name='Basin spill '+i
    scene.add(basin.pool,basin.plants,overflow)
    return {...basin,overflow}
  })
  const paths=gardens.map((row,index)=>{
    const route=platform(row,index)
    route.userData.surface='leaf'
    scene.add(route)
    return route
  })
  const seals=[ring(terraceSeal,.82,'twin'),ring(rootSeal,.82,'twin')]
  const bloom=sanctuary(bedAt(rainflower),scene,detail,stage,clock)
  scene.add(...seals)
  const first=banks[0].shape.mesh()
  for(const [i,{shape}] of banks.entries()){
    const mesh=i===0?first:new T.Mesh(shape.geometry(),first.material)
    mesh.name='rain-bank-'+i
    mesh.userData.surface='moss'
    scene.add(mesh)
  }

  return (reduced:boolean)=>{
    clock.value=reduced?0:run.time
    rainVeil(run.time,stage.bloom,reduced)
    fronds.tick(run.time,reduced,stage.terraces*.13+stage.bloom*.61)
    droplets(run.time,reduced)
    for(let i=0;i<controls.length;i++){
      const {arms,lever}=controls[i]
      const t=stage.tilt[i]
      const which=t<0?0:1
      lever.rotation.y=arms[which].angle*Math.abs(t)-(1-Math.abs(t))*Math.PI/2
      lever.rotation.z=t===0?.61:.61-.9*Math.abs(t)
      for(let j=0;j<2;j++)arms[j].flow.visible=stage.flowing[i] && t===(j?1:-1)
    }
    for(let i=0;i<pools.length;i++){
      const {pool,plants}=pools[i],q=beds[i],fill=stage.fill[i]
      pools[i].overflow.visible=stage.filling[i] && fill===1
      pool.visible=fill>0
      pool.position.set(q.x,q.y+.119+.214*fill,q.z)
      plants.visible=fill>.4
      plants.scale.setScalar(T.MathUtils.smoothstep(fill,.4,1))
    }
    for(let i=0;i<paths.length;i++){
      const g=stage.growth[i]
      paths[i].visible=g>0
      paths[i].position.y=g===1?0:-.14-1.07*(1-g)
    }
    for(let i=0;i<seals.length;i++){
      const mark=seals[i]
      const awake=i===0?stage.joined:stage.roots===1
      mark.material.color.setScalar(awake?1.19:stage.friend.powers(stage.posts[i])?1:.62)
      mark.rotation.y=awake?Math.PI:0
    }
    high.visible=stage.friend.powers(stage.posts[0])
    curtain.visible=!run.revealed
    bloom(reduced)
  }
}
