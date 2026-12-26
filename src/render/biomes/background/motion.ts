import type { Run } from '../../../game/run'
import type { Detail } from '../../quality'

// One set of values per active stage. The clock belongs to the simulation,
// so pausing, hiding the page or rebuilding detail never starts another loop.
export class HorizonMotion {
  readonly time={value:0}
  readonly progress={value:0}
  readonly gust={value:0}
  readonly decorations={value:1}
  private previous?:number

  constructor(private readonly detail:Detail) {}

  update(run:Pick<Run,'stone'|'complete'|'checkpoints'|'wind'|'time'>,reduced:boolean) {
    const target=run.complete?1:run.stone/Math.max(1,run.checkpoints.length-1)
    const dt=this.previous===undefined ? 0 : Math.max(0,run.time-this.previous)
    const still=reduced || this.detail===0
    if(this.previous===undefined || still)this.progress.value=target
    else this.progress.value+=(target-this.progress.value)*(1-Math.exp(-dt*1.65))
    this.previous=run.time
    this.time.value=still?0:run.time
    this.decorations.value=still?0:1
    this.gust.value=still?0:run.wind
  }
}
