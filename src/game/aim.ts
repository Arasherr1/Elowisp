import type { Run, Controls } from './run'
import { distance, type Position } from './player'
import { tuning as t } from './tuning'
import { landingAllowed } from './wind'

// The two short hops between wind puzzles are footholds, not the next light sockets.
function targets({level, ferry, summit, puzzle}:Run):Position[] {
  if(puzzle)return puzzle.targets
  const points:Position[]=level.lands.filter(l=>l.stone && !l.foothold)
  if(ferry)points.push(ferry)
  if(summit){
    const {ram,ramp}=summit
    if(!ram.secret)points.push(level.secret)
    if(!ram.broken)points.push({x:6.85,y:0,z:0})
    else points.push({x:ramp.tip,z:0,y:ramp.lift*t.arena})
  }
  return points
}

export type TapDistance=(target:Position)=>number

// Measure the required throw *before* wind drift, then apply the puzzle's
// release conditions. Unassisted throws still use the full analogue range.
export function aimTarget(run:Run,input:Pick<Controls,'aimX'|'aimZ'>,power:number,tapDistance?:TapDistance) {
  if(!tapDistance && !run.assist)return
  const {level,player,wind}=run
  const manual=!!(input.aimX || input.aimZ)
  let best:Position|undefined, score=Infinity
  for(const point of targets(run)){
    if(distance(point,player)<=t.grab)continue
    const dx=point.x-player.x-wind, dz=point.z-player.z
    const range=Math.hypot(dx,dz)
    if(range<t.rangeMin-.1 || range>t.rangeMax+.05 ||
        !landingAllowed(level,player,point,wind,power))continue
    let cost:number
    if(tapDistance){
      cost=tapDistance(point)
      if(cost>32)continue
    }else{
      const secret=point.x===level.secret.x && point.z===level.secret.z
      // Prefer the way across, even after the last joystick nudge turned the player.
      if(secret && !manual && player.facing.z>-.25)continue
      const x=manual ? input.aimX : secret ? player.facing.x : 1
      const z=manual ? input.aimZ : secret ? player.facing.z : 0
      const alignment=(x*dx+z*dz)/range
      if(alignment<(manual ? .79 : secret ? .96 : .70))continue
      cost=(1-alignment)*12+range*.1
    }
    if(cost<score){best=point;score=cost}
  }
  return best
}
