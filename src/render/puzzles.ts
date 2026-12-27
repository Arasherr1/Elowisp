import * as T from 'three'
import { livingRoots } from './models/roots'
import { bayer,random } from './art'
import type { Run } from '../game/run'
import type { Position } from '../game/player'
import type { Detail } from './quality'
import { iceSheet } from './obstacles/frost'
import { crossing } from './obstacles/crossing'
import { beamPool } from './obstacles/rays'
import { tuning as t } from '../game/tuning'

import { Shape,tau,polar,sun,gold,type Point } from './obstacles/carving'
import { socket,mirror,receiver,spring,iceWall } from './obstacles/relics'
export { mirror,receiver,spring,iceWall } from './obstacles/relics'

type Tick=()=>void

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
      piece.spar(mid,edge(.72,.52,.058),.075,.017,0x215973,0xffcb75,4)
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
    wood.spar(foot,knot,.039,.109,0x472336,0xd88d3e)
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
    h.spar(p(.82,0,.25),p(1.11,0,.18),.047,.017,0xa1643e,sun,4)
  }
  for(let i=0;i<3;i++){
    const a=i*tau/3
    const at=(b:number,r:number):Point=>[Math.sin(b)*r,1.91+Math.cos(b)*r,.37]
    for(let j=0;j<7;j++)h.spar(at(a-.94+.27*j,1.12),at(a-.67+.27*j,1.12),.042,.046,0x965432,gold,4)
    h.spar(at(a,1.21),at(a,1.5),.132,.012,0xcc633a,0xffe191)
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

export function puzzles(run:Run,detail:Detail=2){
  const stage=run.level.number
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
  const rays=beamPool(32)
  if(map.steps.some(s=>s.circuit))root.add(rays.mesh)
  function ray(p:Position,q:Position){
    rays.add(p,q,.72)
    if(reduced || !detail)return
    const count=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.82)
    for(let i=0;i<count;i++){
      const u=(i+time*1.6%1)/count
      glow(p.x+(q.x-p.x)*u,p.y+.72,p.z+(q.z-p.z)*u,.47)
    }
  }

  for(const cap of map.springs??[]){
    const model=place(spring(stage,detail),cap)
    ticks.push(()=>{
      const lit=run.light.mode==='ground' && Math.abs(cap.y-run.light.pos.y)<.42 && Math.hypot(cap.x-run.light.pos.x,cap.z-run.light.pos.z)<t.socketRadius
      const launch=!reduced && run.player.vy>0 && Math.hypot(run.player.x-cap.x,run.player.z-cap.z)<.9
      const press=launch?Math.max(0,1-(run.player.y-cap.y)/1.54):0
      model.scale.y=.86+(reduced?0:.037*Math.sin(time*2+cap.x))+(lit?.21:0)-press*.29
      model.material.color.setScalar(lit?1.65:1)
      glow(cap.x,cap.y+.69,cap.z,lit?2.86:1.52)
      // Ascending motes follow the intended launch direction.
      if(!reduced)for(let j=0;j<2+detail*2;j++){
        const u=(j/6+time*.58)%1
        const sway=.33*Math.sin(7*u)
        glow(cap.x+(cap.z<-1?sway:1.56*u),cap.y+.58+u*2.8,
          cap.z+(cap.z<-1?-1.8*u:sway),.41*(1-u*.4))
      }
    })
  }
  for(const strip of map.ice??[])iceSheet(fixed,strip)
  let barrier:ReturnType<typeof livingRoots>|undefined
  for(const relay of puzzle.relays){
    const {socket:s,wall,bridge,circuit,root:order}=relay.spec
    socket(fixed,s,stage)
    const channels=new Shape()
    for(let j=0;j<12;j++){
      const a=tau*j/12
      channels.arc(0,.208,0,.684,.095,a+.046,a+.477,j%3?0xffd54c:sun,3)
    }
    const crown=place(channels.mesh(),s)
    crown.name='socket-inlay'
    ticks.push(()=>{
      const at=time*2+s.x
      crown.visible=relay.lit || relay.solved
      const charge=wall?relay.warmth:bridge && !circuit?relay.growth:1
      crown.geometry.setDrawRange(0,18*Math.ceil(charge*12))
      crown.position.y=s.y+(relay.lit?.026:0)
      crown.material.color.setScalar(relay.lit?1.38:.72)
      glow(s.x,s.y+.28,s.z,relay.lit?2.3:1+.28*Math.sin(at))
      if(relay.lit && !reduced && detail)for(let j=0;j<1+detail*2;j++){
        const a=at+tau*j/5
        glow(...polar(s.x,s.y+.49+.25*Math.sin(a*3),s.z,a,.68),.32)
      }
    })
    if(circuit){
      for(const [i,m] of circuit.mirrors.entries()){
        const model=place(mirror(stage,false,detail),m)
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
        const model=place(receiver(stage),target)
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
      const model=place(iceWall(falls?3.8:map.ice && wall.y>1?4.94:5.86,Math.round(wall.x*100),detail),wall)
      model.name='ice-barrier'
      if(falls)model.rotation.y=Math.PI/2
      ticks.push(()=>{
        const h=1-relay.warmth
        const warning=!relay.lit && relay.warning
        model.scale.y=relay.passable?(warning?.118:.019):.42+.58*h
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
      const path=crossing(bridge,stage,detail)
      const model=place(path.mesh,bridge.from)
      ticks.push(()=>{
        model.visible=relay.growth>0
        model.scale.set(relay.growth,relay.growth,relay.growth)
        path.mark(relay.growth===1,relay.warning?relay.remaining/t.warning:1)
        if(relay.warning)model.material.color.setRGB(1.84,1+.27*Math.sin(time*9),.38)
        else model.material.color.setScalar(1)
        if(reduced || !detail)return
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
    socket(fixed,h,stage)
    ticks.push(()=>{
      const strength=puzzle.roots/3
      gem.material.color.setScalar(.47+strength*.69+puzzle.heart)
      gem.rotation.y=.18*Math.sin(time*1.56)
      glow(h.x,h.y+1.91,h.z-.43,1.15+strength*.52+puzzle.heart*.86,true)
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
    rays.start(time)
    for(const tick of ticks)tick()
    rays.finish()
    effects.flush()
  }
  return {root,update,barrier:barrier?.mesh}
}
