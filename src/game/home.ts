import { clamp, Player } from './player'
import { tuning } from './tuning'

export function homeSurface(p:Player) {
  p.x=clamp(p.x,-4,4)
  p.z=clamp(p.z,.1,4.6)
  return 0
}

export const homePlayer=()=>new Player(tuning.homeSpawn)
