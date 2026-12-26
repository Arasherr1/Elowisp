import type { Run } from '../game/run'
import { Hints,crossing,help,lesson } from '../game/guide'
import { settings } from '../game/settings'
import './guide.css'

export class Guide {
  private ribbon=document.createElement('div')
  private cue:HTMLElement
  private prompt:HTMLButtonElement
  private air:HTMLElement
  private expanded=false
  private time=0
  private message=''
  hints=new Hints()

  constructor(root:HTMLElement){
    this.ribbon.className='guide'
    this.ribbon.innerHTML='<span class="gust"></span><span role="status"></span><button type="button" aria-label="Hint">?</button>'
    this.air=this.ribbon.children[0] as HTMLElement
    this.cue=this.ribbon.children[1] as HTMLElement
    this.prompt=this.ribbon.querySelector('button')!
    this.prompt.onclick=()=>{
      this.expanded=!this.expanded
      this.prompt.setAttribute('aria-expanded',String(this.expanded))
    }
    root.append(this.ribbon)
    this.hide()
  }

  hide(){
    this.ribbon.hidden=true
    this.time=0
    this.hints=new Hints()
    this.expanded=false
  }

  announce(message:string,seconds=1.6){
    this.message=message
    this.time=seconds
    this.expanded=false
  }

  update(run:Run,dt:number){
    this.ribbon.hidden=false
    this.time-=dt
    const {wind,light,eclipse}=run
    const air=run.level.weather?(Math.abs(wind)<.01?'· Still ·':(wind>0?'→':'←').repeat(Math.ceil(Math.abs(wind)*1.5))):''
    if(this.air.textContent!==air)this.air.textContent=air
    const tier=settings.hints?this.hints.update(dt,run.stone):0
    const danger=eclipse.warning?'Shadow approaching':
      run.summit?.ram.threatening?'Step out of the ram’s path':
      run.summit?.boss.phase==='warning'?'Move out of the ring':null
    this.prompt.hidden=tier<3
    if(tier<3)this.expanded=false
    const next=light.recalling?'Calling light…':danger ?? (this.time>0?this.message:
      !settings.hints?'':this.expanded?help(run):crossing(run) || (tier>=2?
      (run.canRecall?'↶  Hold to recall':run.canPick?'✦  Pick up':'Follow the light  →'):
      tier===1?'✦':lesson(run)))
    if(this.cue.textContent!==next)this.cue.textContent=next
  }
}
