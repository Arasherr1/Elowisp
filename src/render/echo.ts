import * as T from 'three'
import type { Echo } from '../game/echo'
import type { Detail } from './quality'
import { batch } from './art'
import { fork,portcullis,carriage } from './obstacles/quarry'
import { crossing } from './obstacles/crossing'
import { pos } from '../levels/types'
import { mirror,receiver } from './puzzles'
import { optics } from './optics'
import { ring } from './perch'
import { ramScene } from './ram'

export function echoView(e:Echo,scene:T.Scene,detail:Detail){
  const light=optics(e,scene,detail)
  const ram=ramScene(false)
  const prism=fork()
  prism.position.copy(e.splitter)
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
    const land=e.run.level.lands.find(l=>Math.abs(x-l.x)<l.w*.5)!
    const gate=portcullis(x,land.d,detail)
    scene.add(gate.feet,gate.door)
    return gate
  })
  const span={from:pos(15),to:pos(20.51),kind:'prism'} as const
  const bridge=crossing(span,10,detail,2.12).mesh
  bridge.position.copy(span.from)
  const heavy=mirror(10,true,detail)
  heavy.scale.set(1.17,1,1.17)
  const {rail,base}=carriage()
  const track=ring(e.track,.82,'hoof')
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
    const rays=light(t)
    const open=e.open
    gates.forEach(({door,feet},i)=>{
      door.visible=!open[i]
      feet.material.color.setScalar(e.passed[i]?1.36:open[i]?1.74:.85)
    })
    bridge.visible=e.bridge
    prism.material.color.setScalar(e.split?1.45+.11*Math.sin(3*t):.79)
    reflection.material.opacity=e.run.revealed?1:.66+.14*Math.sin(t*2.5)
    reflection.scale.x=1.13+.085*Math.sin(t*5.5)
    ram.update(e.ram,t,reduced)
    heavy.position.copy(e.heavy)
    heavy.position.y=.243
    base.position.x=e.heavy.x
    base.material.color.setScalar(e.aligned?1.6:1)
    track.material.color.setHex(e.ram.threatening?0xff6a62:0xffde7d)
    for(const [i,s] of stars.entries()){
      const on=i===0?open[0]:i===1?e.passed[1] || rays.some(ray=>ray.b===e.receivers[i]):open[i-1]
      s.material.color.setScalar(on?2.2:.71)
      s.scale.set(on?1.16+.06*Math.sin(t*4):.68,1,1)
    }
    finale.material.color.setScalar(e.run.complete?2.1+.65*Math.cos(t*8):.75)
  }
}
