import * as T from 'three'
import type { Optics } from '../game/optics'
import { mirror } from './puzzles'
import { box } from './perch'

// A fixed pool keeps even a split path within five strips. Direction, endpoints
// and whether a segment exists come from the same simulation as the relays.
export function optics(stage:Optics,scene:T.Scene){
  const facets=stage.mirrors.map(m=>{
    const mesh=mirror()
    mesh.position.copy(m)
    scene.add(mesh)
    return mesh
  })
  const target=new T.Vector3()
  const beams=Array.from({length:5},()=>{
    const line=box(0,0,0,.075,.075,1,0xfffcbf)
    const aura=box(0,0,0,.21,.21,1,0xffb964)
    aura.material.transparent=true
    aura.material.depthWrite=false
    aura.material.opacity=.29
    line.add(aura)
    scene.add(line)
    return line
  })
  return ()=>{
    facets.forEach((f,i)=>{
      f.rotation.y=-stage.mirrors[i].direction*Math.PI/2
    })
    const rays=stage.rays
    beams.forEach((line,i)=>{
      const segment=rays[i]
      line.visible=!!segment
      if(!segment)return
      const {a,b}=segment
      line.position.set(a.x,a.y+.79,a.z)
      target.set(b.x,b.y<0?b.y+.055:b.y+.79,b.z)
      line.scale.z=line.position.distanceTo(target)
      line.lookAt(target)
      line.position.lerp(target,.5)
    })
  }
}
