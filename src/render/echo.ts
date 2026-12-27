import * as T from 'three'
import type { Echo } from '../game/echo'
import type { Detail } from './quality'
import { batch,oval } from './art'
import { mirror,receiver } from './puzzles'
import { optics } from './optics'
import { box,ring } from './perch'
import { ramScene } from './ram'

export function echoView(e:Echo,scene:T.Scene,detail:Detail){
  const light=optics(e,scene,detail)
  const ram=ramScene(false)
  const prism=new T.Mesh(new T.OctahedronGeometry(.72),new T.MeshBasicMaterial({color:0x85feec}))
  prism.position.copy(e.splitter)
  prism.position.y=.79
  const facets=new T.Mesh(new T.OctahedronGeometry(.81),new T.MeshBasicMaterial({color:0xcabaff,wireframe:true}))
  prism.add(facets)
  const stars=e.receivers.map(q=>{
    const star=receiver(10)
    star.position.copy(q)
    scene.add(star)
    return star
  })
  // A mirrored star laid on the water plane. There is no solid receiver above it.
  const reflection=receiver(10)
  reflection.rotation.x=Math.PI/2
  reflection.scale.set(1.1,1.58,.09)
  reflection.position.copy(e.run.level.secret)
  reflection.position.z-=1.27
  reflection.material.transparent=true
  reflection.material.depthWrite=false
  const gates=e.doors.map(x=>{
    const pieces:T.Mesh[]=[box(x,1.9,0,.41,.19,4.73,0x8570bc)]
    for(let i=-4;i<=4;i++){
      const z=i*.53
      pieces.push(box(x,.95,z,.18,1.98,.12,0x533568),
        box(x,1.89,z,.49,.115,.14,0xffc196),oval(x,.94,z,.15,.35,.15,0xbe8ffa))
    }
    const gate=batch(pieces)
    scene.add(gate)
    return gate
  })
  const bridge=batch(Array.from({length:14},(_,i)=>
    box(15.28+i*.378,-.07,0,.35,.17,2.1,i%2?0xa89bff:0x89d3f4)))
  const heavy=mirror(10,true,detail)
  heavy.scale.set(1.32,1.19,1.32)
  const rail=batch([-.63,.63].map(z=>box(29.16,.029,z,2.87,.051,.075,0xefa861)))
  const base=box(0,.15,0,1.33,.3,1.27,0x392c54)
  const track=ring(e.track,.82)
  const finale=batch(Array.from({length:13},(_,i)=>{
    const shard=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:i%3?0x9856d2:0x52ecec}))
    shard.scale.set(.37,1.47+.73*Math.cos(i*2),.4)
    shard.position.set(33+i*.6,.21,-2.94-.23*i)
    shard.rotation.z=Math.sin(i)*.44
    return shard
  }))
  scene.add(ram.root,prism,reflection,bridge,heavy,rail,base,track,finale)
  return (reduced:boolean)=>{
    const t=reduced?0:e.run.time
    light(t)
    const open=e.open
    gates.forEach((door,i)=>{door.visible=!open[i]})
    bridge.visible=e.bridge
    prism.rotation.y=t*.72
    prism.material.color.setHex(e.split?0xfffab7:0x68c5c6)
    reflection.material.opacity=e.run.revealed?1:.66+.14*Math.sin(t*2.5)
    reflection.scale.x=1.13+.085*Math.sin(t*5.5)
    ram.update(e.ram,t,reduced)
    heavy.position.copy(e.heavy)
    base.position.x=e.heavy.x
    track.material.color.setHex(e.ram.threatening?0xff6a62:0xffde7d)
    for(const [i,s] of stars.entries()){
      const on=[open[0],e.bridge,open[1],open[2]][i]
      s.material.color.setScalar(on?2.2:.71)
      s.scale.setScalar(on?1.16+.08*Math.sin(t*4):1)
    }
    finale.material.color.setScalar(e.run.complete?2.1+.65*Math.cos(t*8):.75)
  }
}
