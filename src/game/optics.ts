import type { Controls } from './run'
import { Journey } from './journey'
import type { TapDistance } from './aim'
import { distance,type Position } from './player'
import { pos,type Mirror } from '../levels/types'

export type Ray={a:Position,b:Position}

// Quarter turns in world space. The same directions drive arrows and outgoing rays.
export function project(m:Mirror,reach:number){
  return pos(m.x+[1,0,-1,0][m.direction]*reach,m.z+[0,1,0,-1][m.direction]*reach)
}

export abstract class Optics extends Journey {
  abstract readonly mirrors:Mirror[]
  abstract get rays():Ray[]
  abstract get turning():Mirror[]
  private closest(tap?:TapDistance){
    let best:Mirror|undefined
    let limit=tap?34:1.78
    for(const m of this.turning){
      const d=tap?Math.min(tap(m),tap({...m,y:m.y+.92})):distance(this.run.player,m)
      if(d<limit){limit=d;best=m}
    }
    return best
  }
  get hand(){return !!this.closest()}
  interact(input:Controls,tap?:TapDistance){
    if(!input.release && !tap)return false
    const mirror=this.closest(tap)
    if(!mirror)return false
    mirror.direction=(mirror.direction+1)%4
    this.run.sound('crystal')
    return true
  }
}
