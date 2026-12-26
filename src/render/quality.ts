// Quality changes decoration only. All time-based simulation uses the fixed clock.
export type Detail = 0 | 1 | 2
export type Preference = 'low' | 'medium' | 'high' | 'auto'

export class Quality {
  private previous=0
  private sum=0
  private count=0
  private steady=0
  private preference:Preference
  detail:Detail

  constructor(preference:Preference='auto') {
    this.preference=preference
    this.detail=preference==='low'?0:preference==='medium'?1:2
  }

  reset(){
    this.previous=this.sum=this.count=this.steady=0
  }

  // Change detail at most once per four seconds. Ignore startup, interruptions
  // and a single slow frame. Require a much longer good run before promoting.
  sample(now:number, preference:Preference):boolean {
    if(this.preference!==preference){
      this.preference=preference
      this.reset()
      const next=preference==='low'?0:preference==='medium'?1:2
      if(next===this.detail)return false
      this.detail=next
      return true
    }
    if(preference!=='auto')return false
    const dt=now-this.previous
    this.previous=now
    if(dt<=0 || dt>250 || dt===now)return false
    this.sum+=Math.min(70,dt)
    this.count++
    if(this.sum<4000)return false
    const mean=this.sum/this.count
    this.sum=this.count=0
    this.steady=mean<18?this.steady+1:0
    if(mean>23 && this.detail>0)this.detail--
    else if(this.steady>=5 && this.detail<2)this.detail++
    else return false
    this.reset()
    return true
  }
}
