import { Scene } from 'three'
import { gate } from './models/gate'
import { wisp } from './models/wisp'
import { woods } from './woods'
import { fireflies } from './particles'
import { floor } from './foliage'
import { ground } from '../game/camera'

export function home() {
  const scene=new Scene()
  const portal=gate()
  portal.position.copy(ground(236,407))
  const trees=woods()
  const actors=wisp()
  actors.position.copy(ground(214,426))
  const lights=fireflies()
  scene.add(...floor(),...trees.chunks,portal,actors,lights)
  return {scene,actors,lights,trees}
}
