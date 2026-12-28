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
  const paths=crossings(v,d,realms[d.kind].color)
  scene.add(v.root)
  return (reduced:boolean)=>{
    v.tick(d.run.time,reduced,d.run.light.pos,0,d.progress/4)
    shore()
    paths()
  }
}
