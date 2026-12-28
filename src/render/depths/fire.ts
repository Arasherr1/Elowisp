import * as T from 'three'
import type { Live } from '../live'
import { Shape,tau,type Point } from '../obstacles/carving'
import type { Depths } from '../../game/depths'

// Fold a paired vane along a swept shaft. The narrow gold lip stays
// on the forward plane and the red underside separates overlapping tips.
function feather(s:Shape,a:Point,b:Point,w:number,bow:number,hot:number,shade:number){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)
  const point=(t:number,k:number):Point=>{
    const lift=Math.sin(t*Math.PI)
    const d=(bow+k*w)*lift
    return [a[0]+dx*t-d*dy/length,a[1]+dy*t+d*dx/length,
      a[2]+(b[2]-a[2])*t+lift*(.09-.08*Math.abs(k))]
  }
  for(const side of [-1,1]){
    const color=side<0?hot:shade
    const mid=point(.43,0),rib=point(.77,0)
    const lobe=point(.43,side),edge=point(.77,side)
    s.face(color,a,lobe,mid)
    s.face(color,lobe,edge,rib,mid)
    s.face(color,rib,edge,b)
  }
}

function wing(v:Live,group:T.Group,side:number){
  const s=new Shape()
  // A bowed leading edge supports the flight feathers and two shorter
  // overlapping ranks of coverts. Mirror the whole wing about its pivot.
  const wrist=(t:number,layer:number):Point=>[
    .09+t*2.64,.11+1.2*Math.sin(t*1.73)-.32*t*t,.09*layer-.16*t]
  const count=v.detail?13:10
  for(let i=0;i<count;i++){
    const t=i/(count-1),a=wrist(t,0)
    const b:Point=[a[0]+.17+1.14*t,a[1]-1.48+.42*t+.76*t**5,-.48+.19*t]
    feather(s,a,b,(.32-.084*t)*13/count,.07+.11*t,i%3?0xf36629:0xfe8933,0xb2302b)
  }
  for(let j=1;j<=2;j++){
    const n=count+2*j
    for(let i=0;i<n;i++){
      const t=i/(n-1),a=wrist(t,j)
      const span=(j===1?.68:.34)*(1-.48*t**5)
      const b:Point=[a[0]+(.29+1.1*t)*span,a[1]-1.16*span,a[2]+.05]
      feather(s,a,b,.24*16/n,.065,j===1?0xff9935:0xffdd68,j===1?0xeb5022:0xff882e)
      if(j===2&&i>0)s.spar(wrist((i-1)/(n-1),2),a,.066,.06,0xffb53a,0xffed99,4)
    }
  }
  const mesh=s.mesh()
  mesh.scale.x=side
  mesh.position.set(side*.14,.13,0)
  const beat={value:0}
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.stroke=beat
    // Distal feathers respond after the shoulder, tips flexing last.
    shader.vertexShader='uniform float stroke;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float wrist=smoothstep(.64,4.,position.x);
      transformed.y+=wrist*.64*sin(stroke-1.5*position.x*.29+.37*position.y);
      transformed.z-=wrist*.31*cos(stroke-.36*position.x);
    `)
  }
  group.add(mesh)
  return (phase:number,angle:number)=>{
    beat.value=phase
    mesh.rotation.set(.04,side*(-.16-.23*angle),side*angle)
  }
}

function guardian(){
  const s=new Shape()
  // A curved neck leans into the flight and returns under a raised brow.
  const rings=[
    [-.88,-.29,.028,0],[-.53,-.14,.26,0xc53626],[-.11,-.04,.36,0xff7520],
    [.24,.015,.35,0xff9632],[.47,.07,.229,0xffb73e],[.77,.22,.168,0xffc94c],
    [.95,.41,.196,0xffe27b],[1.12,.49,.255,0xffae30],[1.29,.44,.201,0xffd963],[1.35,.45,.03,0xffee99]
  ]
  function section(i:number,j:number):Point{
    const [y,x,w]=rings[i]
    return [x+w*Math.cos(j*tau/10),y,w*Math.sin(j*tau/10)]
  }
  for(let j=0;j<10;j++){
    for(let i=1;i<rings.length;i++){
      const color=j===2?0xffed93:j===4?0xf4711f:rings[i][3]
      s.face(color,section(i-1,j),section(i,j),section(i,j+1),section(i-1,j+1))
    }
  }
  for(let i=-2;i<=2;i++){
    const t=i*.39
    feather(s,[.29,.92,.09],[t*.35-.27,.16+.2*t,.25],.132,.095,0xf99326,0xdb4924)
    feather(s,[.45,1.23,.03],[-.52+.19*i,1.35+.11*i,.04],.081,.116,0xffd547,0xff7a33)
  }
  s.face(0xff9136,[.54,1.22,.16],[1.03,1.04,.15],[.74,1.045,.15],[.51,1.03,.16])
  s.face(0xffefab,[.54,1.24,.16],[.91,1.16,.162],[1.03,1.04,.15],[.57,1.15,.17])
  s.spar([.49,1.155,.225],[.63,1.18,.23],.067,.041,0x481426,0x481426,6)
  s.spar([.53,1.173,.281],[.559,1.184,.28],.023,.017,0xffeb98,0xffffff,4)
  return s.mesh()
}

function tail(v:Live,updraft:{value:number}){
  const s=new Shape()
  for(let j=-2;j<=2;j++){
    const length=3.74-.56*Math.abs(j)+.08*j
    function strand(t:number,k:number):Point{
      const spread=.86*t+.13*Math.sin(t*5.1+j)
      const w=.094-.068*t
      return [j*.63*spread-.19-.48*t+.35*t*Math.sin(t*5+j*.47)+k*w,
        -.48-t*length,-.13-.29*t-.065*Math.abs(k)]
    }
    const n=v.detail?16:10
    for(let i=0;i<n;i++){
      for(const k of [-1,1]){
        s.face(k===1?0xef5424:0xffce55,strand(i/n,0),strand(i/n,k),strand((i+1)/n,k),strand((i+1)/n,0))
      }
    }
    const [x,y,z]=strand(1,0)
    s.shell(x,z,7,[[y-.26,.001,0],[y-.08,.149,0xff852e],[y+.07,.126,0xffdf81],[y+.23,.001,0xff892c]])
    s.shell(x,z+.075,6,[[y-.18,0,0],[y-.051,.101,0xcaa5ee],[y+.14,0,0xffecff]])
  }
  const train=s.mesh()
  train.material.onBeforeCompile=shader=>{
    shader.uniforms.t=v.clock
    shader.uniforms.updraft=updraft
    shader.vertexShader='uniform float t,updraft;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float lag=t*1.64+position.y*1.21+.41*position.x;
      transformed.x-=.14*position.y*sin(lag);
      transformed.x+=.84*updraft*max(0.,-position.y-.48);
      transformed.z+=.07*position.y*cos(lag);
    `)
  }
  return train
}

export function firebird(v:Live,d:Depths){
  const group=new T.Group()
  const updraft={value:0}
  group.add(guardian(),tail(v,updraft))
  const left=wing(v,group,-1),right=wing(v,group,1)
  group.name='caldera-guardian'
  v.root.add(group)
  const sparks=v.dust(5652,[-.47,-4,0],[2.9,3.7,1.1],0xffbb59,'ember',.16)
  group.add(sparks)
  return (closing:number)=>{
    const t=v.clock.value,flight=d.finished?1:d.progress===3?d.ride:0
    const takeoff=T.MathUtils.smootherstep(closing,.16,.88)
    const phase=t*1.64+closing*7.9
    const beat=.04+Math.sin(phase)*(.28+.26*flight)
    left(phase,beat);right(phase,beat)
    const p=d.run.player
    // Bank to the right of Hearth 3's molten curtain. The same current
    // sweeps the long streamers and embers sideways, anchored at the rump.
    const bank=T.MathUtils.smootherstep(p.x,20,24)*(1-T.MathUtils.smootherstep(p.x,25.4,31))
    updraft.value=bank
    sparks.position.x=1.16*bank
    // Turn into the valley and lose a little height as the wings rise.
    const glide=2.93*bank+(.72-.54*bank)*Math.sin(.68*t)
    group.position.set(p.x+1.68+glide-flight*1.23+takeoff*takeoff*2.3,
      3.73+.76*p.y+.27*Math.sin(1.81*t)-.78*bank-.7*flight+takeoff*2.89,-7.1-1.25*bank+takeoff*2.7)
    group.rotation.set(-.22,.31+.46*bank+(.17-.085*bank)*Math.cos(.53*t),-.07-.18*flight+.17*takeoff)
    group.scale.setScalar(.63+.071*Math.min(3,d.progress)+.09*takeoff)
  }
}
