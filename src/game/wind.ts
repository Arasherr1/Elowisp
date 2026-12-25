import { tuning as t } from './tuning'
import type { Level } from '../levels/types'
import type { Position } from './player'

export function gust(time:number,x:number,zone:NonNullable<Level['weather']>) {
  const phase=time%t.windPeriod
  if(phase>=t.gustDuration)return 0
  const direction=x>=zone.tail-1 && x<zone.head? -1 : 1
  return direction*t.drift*Math.min(1,Math.sin(Math.PI*phase/t.gustDuration)*1.24)
}

// Use the wind at release, never the wind when the projectile arrives.
export function landingAllowed(level:Level,from:Position,to:Position,wind:number,power:number){
  if(!level.weather)return true
  const {tail,head,secretFrom}=level.weather
  if(to.x===tail && from.x<tail-1)return from.x<=tail-7.85 && wind>=.95
  if(to.x===head && from.x<head-1)return from.x<=tail+.85 && wind===0
  if(to.x===level.secret.x && to.z===level.secret.z) {
    return from.x<=secretFrom+.25 && wind>=t.drift-.01 && power>=.995
  }
  return true
}
