import * as T from 'three'
import { livingRoots } from './models/roots'
import { bayer,random } from './art'
import type { Run } from '../game/run'
import type { Position } from '../game/player'
import type { Bridge } from '../levels/types'
import { tuning as t } from '../game/tuning'

const tau=Math.PI*2
type Point=[number,number,number]
type Tick=()=>void
const polar=(x:number,y:number,z:number,a:number,r:number):Point=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r]
const gold=0xffda75, sun=0xfff7c7, dark=0x233150, cyan=0x68f8e4

// Batch flat facets by moving part, with each part's origin at its pivot.
class Shape {
  vertices:number[]=[]
  colors:number[]=[]
  face(color:number,...p:Point[]){
    const tint=new T.Color(color)
    for(let i=1;i<p.length-1;i++){
      for(const v of [p[0],p[i],p[i+1]]){
        this.vertices.push(...v)
        this.colors.push(tint.r,tint.g,tint.b)
      }
    }
  }

  shell(x:number,z:number,sides:number,profile:[number,number,number][],lean=0){
    for(let j=1;j<profile.length;j++){
      const [y,r]=profile[j-1], [h,w,color]=profile[j]
      for(let i=0;i<sides;i++){
        const a=i*tau/sides,b=(i+1)*tau/sides
        const c=new T.Color(color).multiplyScalar(i%3===0?.59:Math.sin(a)<.1?1.16:1).getHex()
        this.face(c,polar(x+lean*y,y,z,a,r),polar(x+lean*y,y,z,b,r),
          polar(x+lean*h,h,z,b,w),polar(x+lean*h,h,z,a,w))
      }
    }
  }

  ring(x:number,y:number,z:number,r:number,width:number,color:number,sides=24){
    for(let i=0;i<sides;i++){
      const a=tau*i/sides,b=tau*(i+1)/sides
      this.face(color,polar(x,y,z,a,r),polar(x,y,z,b,r),polar(x,y,z,b,r-width),polar(x,y,z,a,r-width))
    }
  }

  crystal(x:number,z:number,h:number,w:number,tint:number,lean=0){
    this.shell(x,z,6,[[0,w*.42,0],[.22*h,w,dark],[.72*h,w*.85,tint],[h,0,0xeeffff]],lean)
  }

  star(x:number,y:number,z:number,r:number,color:number){
    for(let i=0;i<4;i++){
      const a=i*tau/4
      this.face(color,[x,y,z],polar(x,y,z,a-.77,r*.41),polar(x,y,z,a,r),polar(x,y,z,a+.77,r*.41))
    }
  }

  mesh(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    return new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  }
}

function socket(shape:Shape,{x,y,z}:Position){
  shape.shell(x,z,12,[[y,.64,0],[y+.095,.55,0x67434f],[y+.145,.49,gold],[y+.15,0,0x302f55]])
  shape.ring(x,y+.162,z,.44,.048,0xfff5a9)
  shape.star(x,y+.167,z,.35,gold)
  for(let i=0;i<4;i++)shape.star(...polar(x,y+.097,z,i*tau/4,.79),.134,sun)
}

export function mirror(){
  const piece=new Shape()
  piece.shell(0,0,8,[[0,.53,0],[.15,.44,0x493259],[.18,.37,0x95b8ef],[.19,0,dark]])
  piece.shell(0,0,5,[[.19,0,0],[.66,.47,0x754bc5],[.96,.29,0x97c3ff],[1.23,0,0xf3efff]])
  piece.ring(0,.653,0,.49,.08,0xffc8ff,5)
  // The arrow sits above the facet so a nearby player and the ray
  // cannot hide its direction at the low mobile camera angle.
  piece.face(0x412154,[.13,1.38,-.39],[.94,1.38,0],[.13,1.38,.39],[.27,1.38,0])
  piece.face(gold,[.17,1.47,-.31],[.88,1.47,0],[.17,1.47,.31],[.32,1.47,0])
  piece.face(sun,[.17,1.48,-.31],[.88,1.48,0],[.32,1.48,0])
  piece.face(0x78426b,[.44,.56,-.27],[.94,.56,0],[.44,.56,.27])
  piece.face(gold,[.44,.61,-.26],[.94,.61,0],[.44,.61,.26])
  piece.face(sun,[.44,.62,-.26],[.94,.62,0],[.44,.62,0])
  return piece.mesh()
}

export function receiver(){
  const piece=new Shape()
  piece.shell(0,0,8,[[0,.44,0],[.14,.34,0x382e69],[.19,.24,cyan],[.3,.14,0x7161aa]])
  for(let i=0;i<8;i++){
    const a=i*tau/8
    const at=(r:number,b=0,z=0):Point=>[r*Math.cos(a+b),.81+r*Math.sin(a+b),z]
    piece.face(0x675197,at(.14,-.46),at(.53),at(.14,.46),at(.24,0,.13))
    piece.face(i%2?0xa8c5ff:0xe1d1ff,at(.14,-.46),at(.53),at(.24,0,.13))
  }
  piece.shell(0,0,5,[[.52,0,0],[.8,.195,gold],[1.05,0,sun]])
  return piece.mesh()
}

export function spring(){
  const piece=new Shape()
  piece.shell(0,0,22,[[-.25,.39,0],[.25,.29,0x3a838e],[.3,.8,0x23667e],
    [.39,.98,0x66f1e4],[.49,1.01,0xcdffcf],[.63,.83,0x1db6bf],[.69,.56,0x228e9c],[.72,0,0x4fdddd]])
  for(let i=0;i<13;i++){
    const a=tau*i/13
    const [x,y,z]=polar(0,.632,0,a,.795)
    piece.ring(x,y+.027,z,(i%3)*.024+.06,.1,0xccffe7,7)
    piece.face(0x9beefa,polar(0,.24,0,a,.27),polar(0,.39,0,a,.98),polar(0,.31,0,a+.064,.78))
  }
  piece.ring(0,.736,0,.54,.075,0x96ffdb)
  piece.ring(0,.739,0,.47,.47,0x24566e)
  piece.star(0,.75,0,.395,gold)
  return piece.mesh()
}

export function iceWall(width:number){
  const shape=new Shape()
  const rng=random(967)
  for(let i=0;i<Math.ceil(width/.37);i++){
    const z=-width/2+.15+i*.37
    const h=1.83+rng()*.72
    shape.shell(0,z,6,[[-.05,.36,0],[.2,.34,0x326786],[h*.65,.31,0x76c3f0],[h*.88,.23,0xbcecff],
      [h,0,0xf7fdff]],(rng()-.5)*.14)
    // Jagged blue fissures catch the light on both sides of the ridge.
    for(const sign of [-1,1]){
      const x=sign*.317
      const y=h*(.37+.16*rng())
      shape.face(0x468bc8,[x,y+.63,z-.128],[x,y,z+.13],[x,y+.025,z+.018])
      shape.face(0xd4f5ff,[x,y+.57,z-.129],[x,y,z+.015],[x,y-.42,z-.134])
    }
    shape.crystal(.2,z,.47+rng()*.38,.23,0x75a5df,.19)
    shape.crystal(-.28,z,.48+rng()*.73,.21,0x55c2e6,-.15)
  }
  return shape.mesh()
}

function pathMesh(bridge:Bridge){
  const {from,to,kind}=bridge
  const path=new Shape(), length=to.x-from.x
  const steps=Math.ceil(length/.44)
  const crystal=kind==='prism'
  const edge=(s:number,j:number,h:number):Point=>[s*length,s*(to.y-from.y)+h,s*(to.z-from.z)+j*t.bridgeWidth*.5]
  for(let i=0;i<steps;i++){
    const u=i/steps,v=(i+1)/steps
    for(const sign of [-1,1]){
      const offset=sign*(.94+.05*Math.cos(3*i))
      const mid=edge((u+v)/2,0,.048)
      const tip=edge((u+v)/2,sign,.083)
      const light=crystal?0xb29dfa:kind==='spirit'?0x4dedd2:0x53b589
      const base=crystal?0x584589:0x27635c
      const hue=i%2===0?base:light
      path.face(base,edge(u,0,0),edge(v,0,0),edge(v,offset,0),edge(u,offset,0))
      path.face(hue,edge(u,0,.009),mid,tip,edge(u,offset,.012))
      path.face(light,mid,tip,edge(v,offset,.012),edge(v,0,.009))
      path.face(crystal?0x382951:0x205056,edge(u,offset,0),tip,edge(v,offset,0),edge(v,offset,-.21),edge(u,offset,-.24))
      path.face(crystal?0xe2f4ff:0xbce994,mid,tip,edge(u+.19/steps,offset*.9,.06))
    }
  }
  // Draw paired, pointed leaves along the safe edge, from the far bank back.
  // They vanish in order during the warning without shortening the real deck.
  const deck=path.vertices.length/3
  const pairs=Math.ceil(length/.7)
  for(let i=pairs-1;i>=0;i--){
    const u=(i+.5)/pairs
    for(const sign of [-1,1]){
      const tip=edge(u+.23/length,.78*sign,.12)
      const stem=edge(u-.22/length,.78*sign,.12)
      path.face(0x26323c,stem,edge(u-.04/length,.57*sign,.11),tip,edge(u,.98*sign,.11))
      path.face(sun,edge(u-.16/length,.78*sign,.14),edge(u,.64*sign,.14),
        edge(u+.16/length,.78*sign,.14),edge(u,.92*sign,.14))
    }
  }
  const stride=(path.vertices.length/3-deck)/pairs
  const mesh=path.mesh()
  mesh.name='crossing'
  return {mesh,mark(fraction:number){
    mesh.geometry.setDrawRange(0,deck+stride*Math.ceil(pairs*fraction))
  }}
}

// A moon butterfly unfolds and leads the player across the long descent.
function guide(){
  const piece=new Shape()
  for(const side of [-1,1]){
    for(const j of [0,1]){
      const edge=(x:number,y:number,z:number):Point=>[x*side,y*(j===1?-.61:1),z]
      const mid=edge(.44,.29,.045)
      const points=[edge(.04,.06,.02),edge(.34,.54,-.09),edge(.83,.75,-.17),
        edge(.9,.38,-.15),edge(.72,.12,-.06),edge(.04,-.012,.04)]
      for(let k=0;k<points.length-1;k++){
        piece.face([0x51add4,0x9ffff1,0x86e6ef,0x347f9f,0x46b5ab][k],points[k],mid,points[k+1])
      }
      piece.face(sun,edge(.46,.26,.079),edge(.66,.46,.082),edge(.66,.29,.082))
    }
  }
  piece.shell(0,0,7,[[-.3,0,0],[.025,.144,0x7093b2],[.19,.13,gold],[.34,0,sun]])
  return piece.mesh()
}

// A knot of woody roots wraps each restored node and unfurls yellow shoots.
function rootKnot(){
  const wood=new Shape()
  for(let j=0;j<7;j++){
    const a=tau*j/7
    const b=a+.26*Math.sin(j*4.2)
    const foot=polar(0,.02,0,b,.99)
    const left=polar(0,.06,0,a-.19,.59)
    const right=polar(0,.08,0,a+.19,.59)
    const knot=polar(0,.32,0,a+.12,.49)
    const tip=polar(0,.92,0,a+.57,.21)
    wood.face(0x783f49,left,foot,knot)
    wood.face(0xab694b,right,knot,foot)
    wood.face(0x542e44,left,knot,tip)
    wood.face(0xc7845b,knot,right,tip)
    const shoot=polar(0,.61,0,b,.68)
    wood.face(0x5f9344,knot,shoot,polar(0,.38,0,b-.27,.62))
    wood.face(0xc9e968,knot,shoot,polar(0,.38,0,b+.16,.66))
  }
  wood.crystal(0,0,1.48,.34,0xffb357)
  return wood.mesh()
}

function heart(){
  const h=new Shape()
  h.shell(0,0,9,[[0,.86,0],[.38,.58,0x503451],[1.15,.25,0x916055],[1.6,.05,0xc67552]])
  for(let i=0;i<11;i++){
    const a=i*tau/11
    const p=(r:number,b:number,z:number):Point=>[r*Math.sin(a+b),1.91+r*Math.cos(a+b),z]
    const tip=p(1.28+(i%2)*.19,0,0)
    h.face(0x186257,p(.32,-.67,0),tip,p(.97,.23,.1),p(.22,.1,.2))
    h.face(0x8bcd6b,p(.32,-.67,0),tip,p(.69,0,.24))
    h.face(gold,p(.47,-.33,.2),p(.84,0,.3),p(.47,.33,.2))
  }
  h.shell(0,0,6,[[1.22,0,0],[1.97,.58,0xec8558],[2.59,0,0xffe392]])
  return h.mesh()
}

function fire(){
  const geo=new T.BufferGeometry()
  const data=new T.BufferAttribute(new Float32Array(3*240),3)
  geo.setAttribute('position',data)
  const points=new T.Points(geo,new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute float size;
      varying float hue;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position.xyz,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=540.*abs(size)/-mv.z;
        hue=size<0.?1.:mod(float(gl_VertexID),3.);
      }`,
    fragmentShader:bayer+`
      varying float hue;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        if(d>1. || pattern()>pow(1.-d,2.))discard;
        vec3 tint=hue<1. ? vec3(.31,.84,.94):vec3(.98,.81,.39);
        gl_FragColor=vec4(tint,1.-d);
      }`
  }))
  const sizes=new T.BufferAttribute(new Float32Array(240),1)
  geo.setAttribute('size',sizes)
  points.frustumCulled=false
  let count=0
  return {
    points,
    glow(x:number,y:number,z:number,size:number,amber=false){
      if(count>=data.count)return
      data.setXYZ(count,x,y,z)
      sizes.setX(count++,amber?-size:size)
    },
    flush(){
      data.needsUpdate=sizes.needsUpdate=true
      geo.setDrawRange(0,count)
      count=0
    }
  }
}

export function puzzles(run:Run){
  const root=new T.Group()
  const ticks:Tick[]=[]
  const puzzle=run.puzzle!
  const {map}=puzzle
  const effects=fire(), {glow}=effects
  const fixed=new Shape()
  let reduced=false
  let time=0
  function place(mesh:ReturnType<Shape['mesh']>,p:Position){
    mesh.position.copy(p)
    root.add(mesh)
    return mesh
  }

  // All the changing beam strips share one draw call.
  const rays=new T.InstancedMesh(new T.CylinderGeometry(.047,.047,1,6),
    new T.MeshBasicMaterial({color:0xfafac9}),32)
  rays.frustumCulled=false
  if(map.steps.some(s=>s.circuit))root.add(rays)
  const axis=new T.Vector3(0,1,0),pose=new T.Object3D(),delta=new T.Vector3()
  function ray(p:Position,q:Position){
    pose.position.copy(p).lerp(q,.5)
    pose.position.y+=.72
    delta.subVectors(q,p)
    pose.scale.y=delta.length()
    pose.quaternion.setFromUnitVectors(axis,delta.normalize())
    pose.updateMatrix()
    rays.setMatrixAt(rays.count++,pose.matrix)
    if(reduced)return
    const count=Math.ceil(pose.scale.y/.72)
    for(let i=0;i<count;i++){
      const u=(i+time*1.6%1)/count
      glow(p.x+(q.x-p.x)*u,p.y+.72,p.z+(q.z-p.z)*u,.47)
    }
  }

  for(const cap of map.springs??[]){
    const model=place(spring(),cap)
    ticks.push(()=>{
      const lit=run.light.mode==='ground' && Math.hypot(cap.x-run.light.pos.x,cap.z-run.light.pos.z)<t.socketRadius
      model.scale.y=.81+(reduced?0:.054*Math.sin(time*2+cap.x))+(lit?.21:0)
      model.material.color.setScalar(lit?1.65:1)
      glow(cap.x,cap.y+.69,cap.z,lit?2.86:1.52)
      // Ascending motes follow the intended launch direction.
      for(let j=0;j<6;j++){
        const u=(j/6+time*.58)%1
        const sway=.33*Math.sin(7*u)
        glow(cap.x+(cap.z<-1?sway:1.56*u),cap.y+.58+u*2.8,
          cap.z+(cap.z<-1?-1.8*u:sway),.41*(1-u*.4))
      }
    })
  }
  for(const strip of map.ice??[]){
    const {x,y,z,w,d}=strip
    fixed.face(0x70bbdf,[x-w/2,y+.054,z-d/2],[x+w/2,y+.054,z-d/2],
      [x+w/2,y+.054,z+d/2],[x-w/2,y+.054,z+d/2])
    const randomAt=random(Math.floor(x*10))
    for(let i=0;i<62;i++){
      const u=x+(randomAt()-.5)*(w-1.3),v=z+(randomAt()-.5)*(d-.43)
      fixed.face(i%2===0?0x4f8ecb:0xc4f8ff,[u-.52,y+.07,v+.1],[u+.65,y+.07,v-.12],[u+.23,y+.07,v+.017])
    }
  }
  let barrier:ReturnType<typeof livingRoots>|undefined
  for(const relay of puzzle.relays){
    const {socket:s,wall,bridge,circuit,root:order}=relay.spec
    socket(fixed,s)
    ticks.push(()=>{
      const at=time*2+s.x
      glow(s.x,s.y+.28,s.z,relay.lit?2.3:1+.28*Math.sin(at))
      if(relay.lit && !reduced)for(let j=0;j<5;j++){
        const a=at+tau*j/5
        glow(...polar(s.x,s.y+.49+.25*Math.sin(a*3),s.z,a,.68),.32)
      }
    })
    if(circuit){
      for(const [i,m] of circuit.mirrors.entries()){
        const model=place(mirror(),m)
        ticks.push(()=>{
          const live=relay.mirrors[i]
          model.rotation.y=-live.direction*tau/4
          const near=live===puzzle.nearby
          model.material.color.setScalar(near?1.32+.28*Math.sin(time*5):1)
          if(near)glow(live.x,live.y+1.22,live.z,1.56)
        })
      }
      const sockets=[circuit.receiver]
      if(circuit.vault)sockets.push(circuit.vault)
      for(const target of sockets){
        const model=place(receiver(),target)
        model.name='receiver'
        ticks.push(()=>{
          const solved=target===circuit.vault?run.revealed:relay.solved
          const bloom=solved?(reduced || target===circuit.vault?1:relay.growth):0
          model.material.color.setScalar(solved?1.79:.85)
          model.scale.set(.8+.46*bloom,1+.18*bloom+.03*Math.sin(time*3),1)
          if(solved)glow(target.x,target.y+.81*model.scale.y,target.z+.15,2.26)
        })
      }
      ticks.push(()=>{
        for(let i=1;i<relay.beam.length;i++)ray(relay.beam[i-1],relay.beam[i])
      })
    }
    if(wall && relay.spec.wallKind==='roots'){
      const roots=livingRoots(relay)
      barrier=roots
      root.add(roots.mesh)
      ticks.push(()=>{
        roots.update()
        if(!relay.lit || relay.solved || reduced)return
        for(let i=0;i<8;i++){
          const t=(run.time*.72+i/8)%1
          const y=.25+Math.sin(t*Math.PI)*.49+relay.warmth*t*1.27*(1-relay.growth)
          glow(s.x+(wall.x-s.x)*t,s.y+y,s.z+(i%2?1:-1)*t*1.72,.49,true)
        }
      })
    }else if(wall){
      const falls=relay===puzzle.waterfall
      const model=place(iceWall(falls?3.04:5.86),wall)
      if(falls)model.rotation.y=Math.PI/2
      ticks.push(()=>{
        const h=1-relay.warmth
        const warning=!relay.lit && relay.warning
        model.scale.y=relay.solved?.017:Math.max(warning?.238:.057,h)
        model.material.color.setScalar(warning?1.51+.32*Math.sin(9*time):1)
        if(!reduced && !relay.solved && (relay.lit || relay.remaining>0)){
          for(let i=0;i<9;i++){
            const u=(run.time+i*.34)%1,offset=Math.sin(i*5)*1.43
            glow(wall.x+(falls?offset:0),wall.y+.25+u*(.35+2*h),
              wall.z+(falls?0:offset),warning?.87:.47)
          }
        }
      })
    }
    if(bridge){
      const path=pathMesh(bridge)
      const model=place(path.mesh,bridge.from)
      ticks.push(()=>{
        model.visible=relay.growth>0
        model.scale.set(relay.growth,relay.growth,relay.growth)
        path.mark(relay.growth<1?0:relay.warning?relay.remaining/t.warning:1)
        if(relay.warning)model.material.color.setRGB(1.84,1+.27*Math.sin(time*9),.38)
        else model.material.color.setScalar(1)
        if(reduced)return
        for(let i=0;i<13;i++){
          const u=(i+time*.7%1)/13
          const x=bridge.from.x*(1-u)+bridge.to.x*u
          const y=bridge.from.y*(1-u)+bridge.to.y*u
          const z=bridge.from.z*(1-u)+bridge.to.z*u
          glow(x,y+.17+Math.cos(i+time*3)*.12,z+(i%2?.92:-.92),relay.growth>=u?.34:.18)
        }
      })
      if(bridge.kind==='spirit'){
        const sprite=place(guide(),s)
        ticks.push(()=>{
          const progress=relay.solved?Math.min(1,Math.max(0,(run.player.x+2-bridge.from.x)/(bridge.to.x-bridge.from.x))):0
          sprite.position.copy(relay.solved?bridge.from:s).lerp(bridge.to,progress)
          sprite.position.y+=1.17+.22*Math.sin(2.3*time)
          sprite.position.z-=1
          sprite.scale.x=relay.solved?.72+.31*Math.sin(10*time):.32
          sprite.material.color.setScalar(relay.solved?1.45:.52)
          glow(sprite.position.x,sprite.position.y,sprite.position.z,1.8)
        })
      }
    }
    if(order){
      const q=run.checkpoints[order]
      const marker=place(rootKnot(),{...q,z:q.z-1.24})
      for(let i=0;i<order;i++)fixed.star(q.x+(i-(order-1)*.5)*.36,q.y+.12,q.z-.66,.128,gold)
      ticks.push(()=>{
        marker.scale.y=puzzle.roots>=order?1:.65
        marker.material.color.setScalar(puzzle.roots>=order?1.63:.42)
        if(puzzle.roots>=order)glow(q.x,q.y+.89,q.z-1.08,2.43)
      })
    }
  }
  if(map.heart){
    const h=map.heart
    const gem=place(heart(),{...h,z:h.z-.91})
    socket(fixed,h)
    ticks.push(()=>{
      const strength=puzzle.roots/3
      gem.material.color.setScalar(.47+strength*.69+puzzle.heart)
      gem.rotation.y=.18*Math.sin(time*1.56)
      glow(h.x,h.y+1.91,h.z-.43,2+strength+puzzle.heart*3)
      for(let j=0;j<3;j++){
        const a=j*tau/3+time*.59
        if(j<puzzle.roots)glow(h.x+1.48*Math.sin(a),h.y+1.91+1.46*Math.cos(a),h.z-.43,1.18)
      }
    })
  }

  root.add(fixed.mesh(),effects.points)
  function update(simple:boolean){
    reduced=simple
    time=simple?0:run.time
    rays.count=0
    for(const tick of ticks)tick()
    rays.instanceMatrix.needsUpdate=true
    effects.flush()
  }
  return {root,update,barrier:barrier?.mesh}
}
