import { caldera } from './flows'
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

export function depthsView(d:Depths,scene:Scene,detail:Detail){
  const v=new Live(detail)
  const shore=scenery(v,d,scene)
  if(d.kind===1)loom(v)
  if(d.kind===1 || d.kind===2)coral(v,d.kind===2)
  const swimmer=d.kind===2?ocean(v,d):undefined
  if(d.kind===3)caldera(v)
  const guardian=d.kind===3?firebird(v,d):undefined
  let finish:number|undefined
  const paths=crossings(v,d,realms[d.kind].color)
  scene.add(v.root)
  return (reduced:boolean)=>{
    v.tick(d.run.time,reduced,d.run.light.pos,0,d.progress/4)
    if(d.run.complete)finish??=d.run.time
    const closing=finish===undefined || reduced?0:Math.min(1,(d.run.time-finish)/4)
    swimmer?.(closing)
    guardian?.(closing)
    shore()
    paths()
  }
}
