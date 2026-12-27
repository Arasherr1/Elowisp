import * as T from 'three'
import type { Detail } from '../../quality'
import { Scenery } from './scenery'
import { river, greatwood, woodland, worldTree } from './valley'
import { canyon, stacks } from './cliffs'
import { highlands, wetland } from './lowlands'
import { glacier, summit } from './alpine'
import { cavern } from './caverns'
import { sky } from '../air'
import { lighting, rockMaterial } from './materials'
import { valleyMist } from './atmosphere'
import type { HorizonMotion } from './motion'
import { profiles } from './profiles'
import { beyond } from './beyond'
import { terrain } from './terrain'

export function horizon(scene:T.Group,stage:number,detail:Detail,end:number,dawn?:{value:number},motion?:HorizonMotion) {
  const profile=profiles[stage-1]
  const light=lighting(profile,stage,detail,dawn,motion)
  sky(scene,end,light)
  terrain(scene,profile,detail,end,rockMaterial(light))
  const g=new Scenery(profile,detail,end)
  woodland(g)
  switch(profile.feature) {
    case 'aqueduct': river(g); break
    case 'greatwood': greatwood(g); break
    case 'terraces': highlands(g); break
    case 'sanctuary': canyon(g); break
    case 'heartwood': worldTree(g); break
    case 'causeway': wetland(g); break
    case 'pillars': stacks(g); break
    case 'glacier': glacier(g); break
    case 'cathedral':
    case 'vault': cavern(g); break
    case 'summit': summit(g); break
    default: beyond(g)
  }
  g.finish(scene,light)
  valleyMist(scene,light,end)
  return light
}
