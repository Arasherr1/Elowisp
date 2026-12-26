import * as T from 'three'
import type { Detail } from '../../quality'
import { Scenery } from './scenery'
import { river, greatwood, woodland } from './valley'
import { summit } from './alpine'
import { cavern } from './caverns'
import { sky } from '../air'
import { lighting, rockMaterial } from './materials'
import { profiles } from './profiles'
import { terrain } from './terrain'

export function horizon(scene:T.Group,stage:number,detail:Detail,end:number,dawn?:{value:number}) {
  const profile=profiles[stage-1]
  const light=lighting(profile,stage,detail,dawn)
  sky(scene,end,light)
  terrain(scene,profile,detail,end,rockMaterial(light))
  const g=new Scenery(profile,detail,end)
  woodland(g)
  switch(profile.feature) {
    case 'aqueduct': river(g); break
    case 'greatwood': greatwood(g); break
    case 'cathedral': cavern(g); break
    case 'summit': summit(g); break
  }
  g.finish(scene,light)
  return light
}
