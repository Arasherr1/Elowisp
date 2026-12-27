import * as T from 'three'
import type { Optics } from '../game/optics'
import { mirror } from './obstacles/relics'
import { beamPool } from './obstacles/rays'
import type { Detail } from './quality'

export function optics(stage:Optics,scene:T.Scene,detail:Detail){
  const facets=stage.mirrors.map(m=>{
    const mesh=mirror(stage.run.level.number,false,detail)
    mesh.position.copy(m)
    scene.add(mesh)
    return mesh
  })
  const beams=beamPool(5)
  scene.add(beams.mesh)
  return (time:number)=>{
    const turning=stage.turning
    facets.forEach((f,i)=>{
      const crystal=stage.mirrors[i]
      f.rotation.y=-crystal.direction*Math.PI/2
      f.material.color.setScalar(turning.includes(crystal)?1:.68)
    })
    beams.start(time)
    const rays=stage.rays
    for(const {a,b} of rays)beams.add(a,b,.79)
    beams.finish()
    return rays
  }
}
