import * as T from 'three'
import type { Detail } from '../../quality'
import { sky } from '../air'
import { lighting, rockMaterial } from './materials'
import { profiles } from './profiles'
import { terrain } from './terrain'

export function horizon(scene:T.Group,stage:number,detail:Detail,end:number,dawn?:{value:number}) {
  const profile=profiles[stage-1]
  const light=lighting(profile,stage,detail,dawn)
  sky(scene,end,light)
  terrain(scene,profile,detail,end,rockMaterial(light))
  return light
}
