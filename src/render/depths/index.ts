import { EmberDirector } from './ember/director'
import { kingdom } from './ember/kingdom'
import { magma } from './ember/magma'
import { sanctuary } from './ember/sanctuary'
import { ritual } from './ember/ritual'
import { firebird } from './fire'
import { ocean } from './ocean'
import { loom,coral } from './silk'
import type { Scene } from 'three'
import type { Depths } from '../../game/depths'
import { realms } from '../../levels/depths'
import { Live } from '../live'
import type { Detail } from '../quality'
import { crossings } from './crossings'
import { scenery } from './scenery'

export function depthsView(d:Depths,scene:Scene,detail:Detail,ember?:EmberDirector){
  const v=new Live(detail)
  const paths=crossings(v,d,realms[d.kind].color)
  scene.add(v.root)
  if(d.kind===3){
    const director=ember??new EmberDirector(detail)
    const {tier,power}=director
    kingdom(v,d,scene,tier,power)
    const splash=magma(v,d,tier,power)
    sanctuary(v,d,tier,power)
    const bird=firebird(v,tier)
    const sparks=ritual(v,d,director)
    return (reduced:boolean)=>{
      v.tick(d.run.time,reduced,d.run.light.pos,0,d.progress/4)
      director.play(d,v.clock.value)
      bird(director.pose)
      sparks()
      splash()
      paths()
    }
  }
  const shore=scenery(v,d,scene)
  if(d.kind===1)loom(v)
  if(d.kind===1 || d.kind===2)coral(v,d.kind===2)
  const swimmer=d.kind===2?ocean(v,d):undefined
  let finish:number|undefined
  return (reduced:boolean)=>{
    v.tick(d.run.time,reduced,d.run.light.pos,0,d.progress/4)
    if(d.run.complete)finish??=d.run.time
    const closing=finish===undefined || reduced?0:Math.min(1,(d.run.time-finish)/4)
    swimmer?.(closing)
    shore()
    paths()
  }
}
