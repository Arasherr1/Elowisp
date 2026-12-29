import { vaults } from './beyond/vaults'
import { reflections,echoWake,type Lantern } from './beyond/echoes'
import * as T from 'three'
import { tideGarden } from './tidegarden'
import { fragments,spans } from '../levels/meadow-15'
import type { Memory } from '../game/memory'
import { random } from './art'
import type { Detail } from './quality'
import { wisp } from './models/wisp'
import { Shape, tau, polar, type Point } from './obstacles/carving'

const deep=0x172543,ink=0x293b60,rim=0x6685b2,pearl=0xe5e8ef,ice=0xbce8f4,gold=0xf6d6a1
const lilac=0xa6a9d8

function lantern(s:Shape,x:number,y:number,z:number,k:number,lit:number){
  s.shell(x,z,8,[[y,.04*k,0],[y+.14*k,.31*k,ink],[y+.21*k,.29*k,gold],
    [y+.36*k,.39*k,lit],[y+.78*k,.29*k,lit],[y+.85*k,.43*k,0xab8067],
    [y+1.05*k,.12*k,deep],[y+1.22*k,.01*k,gold]])
  // Hood, lip and paper ribs share the lantern pivot.
  s.shell(x,z,8,[[y+.49*k,.32*k,0],[y+.53*k,.34*k,0xd7a882],[y+.555*k,.37*k,deep]])
  for(let i=0;i<8;i++){
    const a=i*tau/8
    const e=polar(x,y+.82*k,z,a,.48*k)
    s.face(i%2?ink:rim,[x,y+1.07*k,z],e,polar(x,y+.82*k,z,a+tau/8,.48*k))
    if(i%2)s.blade(e,[e[0],e[1]-.28*k,e[2]],.062*k,.019*k,rim,lit)
  }
  for(let i=0;i<6;i++)s.spar(polar(x,y+.18*k,z,i*tau/6,.29*k),
    polar(x,y+.86*k,z,i*tau/6,.34*k),.028*k,.019*k,ink,0xdfb786,4)
}

// Small three-dimensional silhouettes remembered by the island shrines.
function emblem(i:number){
  const s=new Shape()
  if(i===0){
    for(let j=0;j<9;j++){
      s.blade([0,0,0],polar(0,.22,0,j*tau/9,.61),.188,.064,0x468d91,0x97daca)
      s.blade(polar(0,.22,0,j*tau/9,.57),polar(0,.15,0,j*tau/9,.71),.09,.02,0x28675d,ice)
    }
    s.shell(0,0,7,[[.03,0,0],[.21,.16,0x6199cc],[.3,.135,ice],[.52,0,pearl]])
  }else if(i===1){
    for(let j=0;j<6;j++){
      const d=j%2===0?1:-1,y=j*.18-.52
      s.spar([0,y,0],[d*.08,y+.23,-.05],.056,.04,0x8e4f32,gold)
      s.blade([0,y,0],[d*(.68-j*.048),y+.47,-.24],.18,.066,0xcf8749,0xffd88a)
      s.blade([0,y,.01],[d*.22,y+.26,.36],.13,.059,0xb9673c,0xfad391)
    }
  }else{
    for(let j=0;j<22;j++){
      const u=j/22,v=(j+1)/22
      const edge=(t:number,d:number):Point=>{
        const a=t*4.75+.79,r=.65-d*.26*Math.sin(Math.PI*t)
        return [Math.cos(a)*r,Math.sin(a)*r,d*.075]
      }
      s.face(j<10?pearl:0x8493c4,edge(u,0),edge(v,0),edge(v,1),edge(u,1))
    }
    s.shell(.21,0,5,[[-.18,0,0],[0,.12,ice],[.18,0,pearl]])
  }
  return s.mesh()
}

// The inlaid borders are the edges of the actual support. Gaps in the
// lighter pavers are filled with a continuous indigo backing.
function bridge(length:number,shadow:boolean,last:boolean){
  const s=new Shape()
  const edge=last?gold:shadow?0x9daafa:ice
  const count=Math.ceil(length/.56)
  for(let i=0;i<count;i++){
    const x=length*i/count,b=length*(i+1)/count,c=(x+b)/2
    s.face(deep,[x,-.02,-1.05],[x,-.02,1.05],[b,-.02,1.05],[b,-.02,-1.05])
    s.face(shadow?0x393864:last?0xcc9076:i%2?0x487397:0x4c6696,
      [x+.014,0,-.98],[x+.014,0,.98],[b-.014,0,.98],[b-.014,0,-.98])
    for(const d of [-1,1]){
      s.face(edge,[x,.015,d*1.05],[x,.015,d*.96],[b,.015,d*.96],[b,.015,d*1.05])
      s.face(ink,[x,0,d*1.05],[x,-.145,d*1.05],[b,-.145,d*1.05],[b,0,d*1.05])
      s.face(shadow?lilac:rim,[x,.018,d*.93],[c,.018,d*.57],[b,.018,d*.93],[c,.018,d*.74])
    }
    if(i%2)s.star(c,.021,0,.235,edge)
  }
  return s.mesh()
}

function shrine(scene:T.Scene,detail:Detail){
  const stone=new Shape(),glow=new Shape(),r=random(951)
  // A broken astrolabe made from two arcs, held up by interlaced roots.
  for(let i=0;i<52;i++){
    if(i===6||i===7||i===15||i===17)continue
    const a=i*tau/52,b=a+.112
    const q=(t:number,d:number,z=0):Point=>[60.6+Math.cos(t)*d,2.08+Math.sin(t)*d,-3.68+z]
    stone.face(i%3?0x495880:0x626d97,q(a,2.23),q(b,2.23),q(b,2.53),q(a,2.53))
    stone.face(deep,q(a,2.23),q(b,2.23),q(b,2.23,-.5),q(a,2.23,-.5))
    glow.face(gold,q(a,2.41,.015),q(b,2.41,.015),q(b,2.46,.015),q(a,2.46,.015))
    if(i%2===0)stone.face(lilac,q(a,2.21),q(a+.056,i%4?2:1.78),q(b,2.21))
  }
  for(let i=0;i<10+detail*4;i++){
    const side=i%2?-1:1
    let last:Point=[60.68,.43,-3.44]
    const x=side*(2+r()*6),z=1.9+r()*6
    for(let j=1;j<=9;j++){
      const u=j/9
      const end:Point=[60.68+x*u+.46*Math.sin(i+u*8),-.51+(1-u)**5,z*u-3.44+.22*Math.sin(i+u*9)]
      stone.spar(last,end,.15*(1-u)+.07,.15*(1-u)+.04,deep,0x434772)
      glow.spar([last[0],last[1]+.15*(1-u)+.063,last[2]],[end[0],end[1]+.15*(1-u)+.056,end[2]],.04,.023,gold,pearl)
      last=end
    }
  }
  lantern(stone,60.6,1.1,-3.58,1.74,0xa49cc8)
  lantern(glow,60.6,1.085,-3.58,1.8,gold)
  const sun=glow.mesh()
  sun.geometry.translate(-60.6,-1.9,3.58)
  sun.position.set(60.6,1.9,-3.58)
  sun.userData.beacon=true
  scene.add(stone.mesh(),sun)
  return sun
}

export function memoryView(stage:Memory,scene:T.Scene,detail:Detail,ultra=false){
  const fixed=new Shape(),floating=new Shape()
  tideGarden(fixed,stage.run.level.lands,detail,false)
  const bays=vaults(stage,scene,detail,ultra)
  const wake=echoWake(scene,stage,detail,ultra)
  const lamps:Lantern[]=[]
  const rand=random(854)
  for(let x=-3;x<76;x+=2.2+rand()*3.1){
    const z=-4.9-rand()*6,y=-.4+rand()*2.65,k=.26+rand()*.73
    const light=rand()<.46?0xf2c790:0xabccea
    lantern(floating,x,y,z,k,light)
    lamps.push({x,y,z,k,light})
    for(let j=0;j<4;j++){
      const a=1.16*x+j*2.73
      fixed.arc(x,-.54+j*.002,z,.18+j*.137,.027,a,a+2.1,j%2?rim:lilac)
    }
  }
  const glints=reflections(scene,lamps,detail,ultra)
  const lights=floating.mesh()
  lights.userData.surface='glass'
  scene.add(lights)
  const pearls=stage.desks.flatMap(desk=>{
    const {nodes,paths}=desk.station
    for(const path of paths)for(let j=1;j<path.length;j++){
      const a=nodes[path[j-1]],b=nodes[path[j]]
      for(let k=0;k<7;k++){
        const t=(k+.5)/7
        fixed.star(a.x+(b.x-a.x)*t,.038,a.z+(b.z-a.z)*t,.08,0x9ba4cc)
      }
    }
    return nodes.map(({x,z},i)=>{
      const s=new Shape(),r=i===0?.78:.53
      fixed.ring(x,.024,z,r+.063,r+.063,deep)
      fixed.ring(x,.03,z,r+.052,.04,i===0?gold:rim)
      if(!i){
        for(let j=0;j<11;j++){
          const a=Math.PI+j*Math.PI/10
          fixed.blade([x,.02,z-.265],polar(x,.28,z-.29,a,.84),.132,.057,0x795f81,pearl)
        }
      }
      s.ring(0,.044,0,r,.078,i===0?gold:ice)
      s.ring(0,.046,0,r-.135,.035,pearl)
      s.star(0,.051,0,r*.52,pearl)
      if(paths.some(p=>p.at(-1)===i))for(const side of [-1,1]){
        const q=polar(x,.06,z,side*Math.PI*.5,r+.04)
        fixed.spar(q,[q[0],.29,q[2]],.08,.036,ink,ice)
      }
      // The lower annulus widens into a pearl when it enters a
      // recording. Its shape survives either motion preference.
      for(let j=0;j<8;j++){
        const a=j*tau/8
        s.arc(0,.052,0,r-.089,.046,a-.071,a+.071,ice,2)
      }
      const mesh=s.mesh()
      mesh.position.set(x,0,z)
      mesh.userData.surface='shell'
      scene.add(mesh)
      return {mesh,desk,i}
    })
  })
  const paths=[...spans,[2.7,6.5] as const].map(([a,b],i)=>{
    const mesh=bridge(b-a,i===5,i===6)
    if(i===7){
      mesh.position.set(17.4,0,a)
      mesh.rotation.y=-Math.PI/2
      mesh.scale.z=1/1.05
    }else mesh.position.x=a
    scene.add(mesh)
    return mesh
  })
  const memories=fragments.map(({x,z},i)=>{
    fixed.shell(x,z,9,[[0,.51,0],[.12,.52,ink],[.18,.39,rim],[.32,.33,deep],[.41,.46,gold],[.42,0,ink]])
    fixed.ring(x,.036,z,.81,.065,gold)
    const mark=emblem(i),bloom=emblem(i)
    mark.position.set(x,1.04,z)
    bloom.position.set(58.8+i*1.83,1,-3.08)
    mark.userData.surface=['leaf','wood','shell'][i]
    scene.add(mark,bloom)
    return {mark,bloom}
  })
  const sun=shrine(scene,detail)
  const tiles=fixed.mesh()
  tiles.userData.surface='carved'
  scene.add(tiles)
  const echo=wisp()
  echo.name='Memory echo'
  const body=echo.getObjectByName('player') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  echo.children[0].visible=false
  body.position.x=0
  body.material.transparent=true
  body.material.depthWrite=false
  body.material.color.setHex(0x92deff)
  echo.scale.setScalar(1.46)
  scene.add(echo)
  const sparks=new Shape()
  for(let i=0;i<48+detail*32;i++){
    const x=rand()*7.6,y=rand()**2*1.38,z=(rand()-.5)*1.88
    const h=.027+rand()*.056
    sparks.face(i%2?pearl:gold,[x-h,y,z],[x,y+h*1.8,z],[x+h,y,z],[x,y-h*1.8,z])
  }
  const trail=sparks.mesh()
  scene.add(trail)
  return (reduced:boolean)=>{
    const t=reduced?0:stage.run.time, dawn=stage.sunrise
    bays(reduced)
    wake(reduced)
    glints(t,dawn)
    lights.position.y=Math.sin(t*1.5)*.121
    for(const {mesh,desk,i} of pearls){
      const picked=desk.route.includes(i)
      const active=desk.accepts(i)||picked
      mesh.material.color.setScalar(active?1.1:!i?.87:.4)
      mesh.position.y=!reduced && active?.025*(1+Math.sin(t*3-i)) : 0
      mesh.rotation.y=picked?.78:0
      mesh.scale.setScalar(picked?1.14:active?1:.89)
    }
    for(const [i,mesh] of paths.entries()){
      mesh.visible=i===7?stage.balcony:stage.bridges[i]
      if(i===5)mesh.material.color.setScalar(stage.warning?.58:1)
    }
    for(const [i,{mark,bloom}] of memories.entries()){
      mark.rotation.z=i===1?0:(stage.forms[i]-1)*.98
      mark.scale.setScalar(i===1?.54+stage.forms[i]*.25:1)
      const connected=stage.bridges[i+2]
      mark.material.color.setScalar(connected?1.16:.74)
      mark.position.y=1.04+(connected?.28:0)+(reduced?0:.055*Math.sin(1.71*t+i))
      bloom.visible=dawn>.24 && (reduced?stage.finished:dawn<.93)
      bloom.position.y=1.08+(reduced?0:dawn*1.38)
    }
    const a=stage.active
    // A fresh recording on the return trip still plays in daylight.
    const dissolving=stage.finale?dawn:0
    echo.visible=!!a && a.mode==='playing' && dissolving<.79
    if(a && echo.visible){
      const x=stage.run.player.x+.78
      echo.position.set(stage.finale?x:a.ghost.x,.08+Math.sin(t*4)*.036,stage.finale?.38:a.ghost.z)
      body.material.opacity=.69*(1-T.MathUtils.smoothstep(dissolving,.39,.79))
    }
    sun.visible=dawn>.14
    sun.material.color.setScalar(.64+dawn*.61)
    trail.visible=!reduced && dawn>.39 && dawn<1
    if(trail.visible){
      trail.position.set(60.31,.36,-.1)
      trail.scale.x=T.MathUtils.smoothstep(dawn,.38,.89)
      trail.scale.y=1.16-dawn
    }
  }
}
