import { distance,type Player,type Point } from './player'

// The collision center is also the origin of the rendered opening.
export const entry={x:-1,y:0,z:-1}
export const entryRadius=.8
export const forestRadius=.78

export function inFrontOf(gate:Point):Point {
  return {x:gate.x,z:gate.z+1.16}
}

export function gateZone(p:Point,gates:readonly Point[],radius:number){
  return gates.findIndex(g=>distance(p,g)<radius)
}

// A gate can fire once per approach. Jumping inside the circle or changing
// screens does not count as walking away from it.
export class GateLatch {
  private armed=false
  reset(){this.armed=false}

  cross(zone:number,p:Player){
    if(zone<0)this.armed=true
    else if(this.armed && p.grounded && p.y===0){
      this.armed=false
      return true
    }
    return false
  }
}
