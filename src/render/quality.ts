import { targets,type Tier } from './pixel'
import type { Preferences } from '../game/settings'

export type Detail = 0 | 1 | 2
export type Preference = Preferences['quality']

// Geometry is independent of the drawing buffer. Ultra spends the extra
// pixels on the existing high-detail forms. Never change collision geometry.
export function budget(detail:Detail,reduced:boolean){
  const fx=reduced?0:detail
  return {
    geometry:detail, vegetation:[.42,.72,1][detail], particles:[64,192,448][detail],
    water:fx,creature:[720,1700,3200][detail],atmosphere:fx>0,
    halo:fx===2,shadows:detail>0, post:false
  }
}

export class Quality {
  private previous?:number
  private sum=0
  private count=0
  private steady=0
  private overloaded=0
  private preference:Preference
  private floor=false
  detail:Detail
  constructor(preference:Preference='auto') {
    this.preference=preference
    this.detail=preference==='low'?0:preference==='medium'?1:2
  }
  get tier():Tier{
    if(this.preference!=='auto')return this.preference
    return this.floor?'low':this.detail===0?'medium':'high'
  }
  get target(){return targets[this.tier]}
  reset(){
    this.previous=undefined
    this.sum=this.count=this.steady=this.overloaded=0
  }
  sample(now:number, preference:Preference):boolean {
    if(this.preference!==preference){
      this.preference=preference
      this.reset()
      this.detail=preference==='low'?0:preference==='medium'?1:2
      this.floor=false
      return true
    }
    if(preference!=='auto')return false
    const previous=this.previous
    this.previous=now
    if(previous===undefined)return false
    const dt=now-previous
    // A frozen tab is already reset by lifecycle events. On a busy renderer
    // 250–499 ms frames can be genuine sustained work. Demand four seconds
    // of severe pressure without letting a lone compile dominate the mean.
    if(dt<=0 || dt>=500){this.reset();return false}
    this.overloaded=dt>=100?this.overloaded+dt:Math.max(0,this.overloaded-dt*4)
    this.sum+=Math.min(70,dt)
    this.count++
    if(this.sum<4000 && this.overloaded<4000)return false
    const mean=this.sum/this.count
    this.sum=this.count=0
    this.steady=mean<18?this.steady+1:0
    if(mean>23 && !this.floor){
      if(this.detail>0)this.detail--
      else this.floor=true
    }else if(this.steady>=5 && this.detail<2){
      if(this.floor)this.floor=false
      else this.detail++
    }else return false
    this.reset()
    return true
  }
}
