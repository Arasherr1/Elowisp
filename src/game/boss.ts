import type { Light } from './light'
import { clamp, distance, type Player, type Position } from './player'
import { tuning as t } from './tuning'

type Phase = 'idle'|'warning'|'dive'|'stuck'|'rest'|'ride'|'done'
type Event = 'round'|'hit'|'calm'|'finish'
const mix = (a:number,b:number,u:number) => a+(b-a)*u
const ease = (u:number) => u*u*(3-2*u)
const rest = .85

export class Boss {
  x=26
  y=t.arena+1.8
  z=0
  phase:Phase='idle'
  target={x:0,z:0}
  private time=0
  private from:Position={x:this.x,y:this.y,z:this.z}

  constructor(public round=0){}

  get remaining(){
    return this.phase==='warning' ? Math.max(0,t.warnings[this.round]-this.time) : 0
  }

  private enter(phase:Phase) {
    this.from={x:this.x,y:this.y,z:this.z}
    this.phase=phase
    this.time=0
  }

  private warn(p:Player,light:Light) {
    // Lock the shadow in place, leaving space to land on either side.
    this.target={x:clamp(p.x,18.6,32.4),z:clamp(p.z,-2.5,2.5)}
    this.enter('warning')
    light.mode='stolen'
    light.pos={x:this.x,y:this.y+.45,z:this.z}
  }

  update(dt:number,p:Player,light:Light):Event|undefined {
    this.time+=dt
    if(this.phase==='done')return
    if(this.phase==='idle') {
      if(p.x<23 || light.mode!=='held')return
      this.warn(p,light)
      return 'round'
    }
    if(this.phase==='ride') {
      const u=Math.min(1,this.time/t.ride)
      this.x=mix(this.from.x,42,ease(u))
      this.z=mix(this.from.z,0,ease(u))
      this.y=mix(this.from.y,t.arena,u)+1.55*Math.sin(Math.PI*u)
      p.x=this.x
      p.y=this.y+.48
      p.z=this.z
      p.vy=0
      if(u>=1-1e-9){
        this.enter('done')
        p.reset({x:42,z:0},t.arena)
        light.take(p)
        return 'finish'
      }
      light.take(p)
      return
    }
    if(this.phase==='rest'){
      this.y=mix(this.from.y,t.arena+1.8,ease(Math.min(1,this.time/rest)))
      light.take(p)
      if(this.time>=rest){
        this.warn(p,light)
        return 'round'
      }
      return
    }

    if(this.phase==='warning'){
      const u=ease(Math.min(1,this.time/t.warnings[this.round]))
      const side=this.round%2 ? -1 : 1
      this.x=mix(this.from.x,this.target.x+side*1.7,u)
      this.y=mix(this.from.y,t.arena+2.8,u)
      this.z=mix(this.from.z,this.target.z-1,u)
      if(this.remaining<1e-9)this.enter('dive')
    } else if(this.phase==='dive'){
      const u=Math.min(1,this.time/t.dive)**2
      this.x=mix(this.from.x,this.target.x,u)
      this.y=mix(this.from.y,t.arena+.23,u)
      this.z=mix(this.from.z,this.target.z,u)
      if(u>=1-1e-9){
        this.enter('stuck')
        if(distance(this,p)<1.1)return 'hit'
      }
    } else if(this.phase==='stuck'){
      if(p.vy<0 && p.y>t.arena+.45 && distance(p,this)<1.1){
        light.take(p)
        this.round++
        if(this.round===t.warnings.length){
          this.enter('ride')
          return 'calm'
        }
        this.enter('rest')
        return
      }
      if(this.time>=t.stuck-1e-9)this.warn(p,light)
    }
    light.pos={x:this.x,y:this.y+.45,z:this.z}
  }
}
