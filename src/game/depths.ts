import { Journey } from './journey'
import { clamp,distance,type Position } from './player'
import type { Controls } from './run'
import type { TapDistance } from './aim'
import { lips,realms,shores } from '../levels/depths'
import { pos } from '../levels/types'

const sections=24
export class Crossing {
  readonly points:Position[]=[]
  readonly wing:Position
  readonly launch:Position
  readonly switches:Position[]=[]
  readonly width:number
  readonly lift:boolean
  readonly kind:number
  readonly chargeTime:number
  readonly duration:number
  pressure=0
  remaining=0
  keys=0
  secured=false
  active=false
  constructor(readonly index:number,number:number){
    const kind=this.kind=number-12,i=index,side=i===4
    const {height:h,bend}=realms[kind]
    this.lift=!side && (kind===2 || kind===3 && i===3)
    this.width=side?1.03:kind===1?1.12:1.24
    this.chargeTime=[.55,.85,.4,1][kind]
    this.duration=this.reservoir?10-i:kind===3?i===0?7:5:kind===1?3.6:2.2
    this.wing=side?pos(13,-1.94,h[1]):pos(lips[i]-1.05,1.1,h[i])
    this.launch=side?this.wing:pos(lips[i]-.41,0,h[i])
    if(!side && i>0){
      const sign=kind===1?1:-1
      if(i===2)this.switches.push(pos(lips[i]-3.6,-1.28*sign,h[i]))
      this.switches.push(pos(lips[i]-1.74,1.45*sign,h[i]))
    }
    for(let j=0;j<=sections;j++){
      const u=j/sections,s=Math.sin(u*Math.PI)
      if(side){
        this.points.push(pos(13+.31*s,-2.55-u*4.05,h[1]+.53*u))
        continue
      }
      const x=lips[i]-.08+(shores[i]-lips[i]+.16)*u
      const crest=this.lift?2.35:kind===0?.29:kind===1?i===1?-.52:-.34:.08
      this.points.push(pos(x,bend[i]*s,h[i]*(1-u)+h[i+1]*u+crest*s))
    }
  }
  get ready(){return this.keys===this.switches.length}
  get side(){return this.index===4}
  get next(){return this.switches[this.keys]}
  get supporting(){return !this.lift && (this.secured || this.active)}
  get reservoir(){return this.kind===0 && (this.index===2 || this.index===3)}
  get cooling(){return this.kind===3 && !this.secured && !this.lift && !this.side}
  get warning(){return this.active && !this.secured && this.remaining<=1.6}
  reset(secured=false){
    this.pressure=this.keys=this.remaining=0
    this.active=this.secured=secured
    if(secured){this.pressure=1;this.keys=this.switches.length}
  }
  sample(u:number,out:Position){
    const t=clamp(u,0,1)*sections,j=Math.min(sections-1,Math.floor(t))
    const a=this.points[j],b=this.points[j+1]
    out.x=a.x+(b.x-a.x)*(t-j)
    out.y=a.y+(b.y-a.y)*(t-j)
    out.z=a.z+(b.z-a.z)*(t-j)
    return out
  }
  project(p:Position,out:Position,offset=0){
    const a=this.points[0],b=this.points[sections]
    const u=this.side?(p.z-a.z)/(b.z-a.z):(p.x-a.x)/(b.x-a.x)
    if(u<0 || u>1)return false
    this.sample(u,out)
    out.z+=offset
    return Math.abs(this.side?out.x-p.x:out.z-p.z)<=this.width
  }
  advance(dt:number,powered:boolean){
    if(this.secured)return
    if(this.active){
      if(!powered || this.cooling || this.reservoir)this.remaining=Math.max(0,this.remaining-dt)
      if(!powered && this.reservoir)this.remaining=Math.min(this.remaining,2.2)
      if(!powered && this.cooling)this.remaining=Math.min(this.remaining,1.58)
      if(this.remaining<=0)this.reset()
    }else{
      this.pressure=clamp(this.pressure+(powered && this.ready?dt/this.chargeTime:-dt*1.8),0,1)
      if(this.pressure>=1-1e-8){
        this.active=true
        this.remaining=this.duration
        if(this.side)this.secured=true
      }
    }
  }
}

// Permanent banks, traversable seam, and the lift trajectory remain independent
// of art quality. The companion owns the same transferable star as gates 8–15.
export class Depths extends Journey {
  readonly kind=this.run.level.number-12
  readonly spans=[0,1,2,3,4].map(i=>new Crossing(i,this.run.level.number))
  readonly posts=this.spans.map(s=>s.wing)
  private readonly point=pos(0)
  private flight?:Crossing
  progress=0
  ride=0
  elapsed=0
  get current(){return this.finished?undefined:this.spans[this.progress]}
  get finished(){return this.progress===4}
  get airborne(){return !!this.flight}
  get tether(){return 12}
  get cameraTarget(){
    if(this.flight)return this.run.player.x+2.1
    if(this.finished)return this.run.exit.x
    return this.run.player.x+(this.run.player.x<2?2:3.24)
  }
  get choices(){
    if(this.finished)return []
    return this.progress===1?[this.posts[1],this.posts[4]]:[this.posts[this.progress]]
  }
  get preferred(){
    const p=this.run.player
    if(this.progress===1 && p.z< -1.05 && p.x<14.12 && !this.spans[4].secured)return this.posts[4]
    const q=this.current?.wing
    return q && distance(p,q)<=7?q:undefined
  }
  reset(stone:number){
    this.progress=stone
    this.ride=this.elapsed=0
    this.flight=undefined
    this.spans.forEach((s,i)=>s.reset(i<stone))
  }
  canCheckpoint(index:number){return !this.friend.away && index<=this.progress && !this.airborne}
  floor(p:Position){
    for(const span of this.spans){
      if(span.supporting && span.project(p,this.point,this.swing(p.x)) && this.point.y<=p.y+.15)return this.point.y
    }
    return -Infinity
  }
  private get reachable(){
    const span=this.current,p=this.run.player
    return span?.next && this.friend.powers(span.wing) && p.grounded &&
      Math.abs(p.y-span.next.y)<.2 && distance(p,span.next)<1.07?span:undefined
  }
  get hand(){return !!this.reachable}
  interact(input:Controls,tap?:TapDistance){
    const s=this.reachable
    if(!s || !(input.release || tap && tap(s.next)<40))return false
    s.keys++
    this.run.sound((['route','align','recallNote','melt'] as const)[this.kind])
    return true
  }
  private finishSpan(s:Crossing){
    s.reset(true)
    this.progress++
    this.run.sound(this.finished?'resolve':'grow')
  }
  motion(dt:number,input:Controls){
    const p=this.run.player,s=this.current
    if(!s)return input
    if(s.lift && s.active && !this.flight && p.grounded && distance(p,s.launch)<.94 &&
      (s.index===0 || this.kind===3 || input.jump)){
      this.flight=s
      this.ride=0
      this.run.sound('spring')
    }
    if(this.flight)return {...input,x:0,z:0,jump:false}
    if(s.supporting && p.grounded && s.project(p,this.point,this.swing(p.x))){
      // Water carries the walker. All seams permit active lateral steering.
      const steer=this.kind===0?3.6:1.65
      if(Math.abs(input.z)<.18)p.z+=(this.point.z-p.z)*Math.min(1,dt*steer)
      if(this.kind===0 && input.x>=0)p.x+=dt*1.08
      if(this.kind===1 && s.index===1){
        // A swinging sling locks to the nearest side on landing.
        p.z+=this.swingDelta(dt,p.x)
      }
    }
    return input
  }
  swing(x:number,t=this.elapsed){
    return this.kind===1 && this.spans[1].active && !this.spans[1].secured?
      .38*Math.sin(t*1.9)*Math.sin(Math.PI*clamp((x-16)/7,0,1)):0
  }
  private swingDelta(dt:number,x:number){return this.swing(x,this.elapsed+dt)-this.swing(x)}
  update(dt:number){
    const p=this.run.player,s=this.current
    this.elapsed+=dt
    for(const span of this.spans){
      const active=span.active
      if(span!==this.flight)span.advance(dt,this.friend.powers(span.wing))
      if(active!==span.active)this.run.sound(span.active?'open':'close')
    }
    if(this.spans[4].secured)this.run.revealed=true
    if(!s)return
    if(this.flight){
      this.ride=Math.min(1,this.ride+dt/(this.kind===3?2:2.55))
      s.sample(this.ride,this.point)
      p.x=this.point.x-.34+this.ride*.92
      p.y=this.point.y
      p.z=this.point.z
      p.vy=0
      p.grounded=false
      if(this.ride===1){
        this.flight=undefined
        p.grounded=true
        this.finishSpan(s)
      }
    }else if(!s.lift && s.active && p.grounded && p.x>=shores[s.index] && Math.abs(p.z)<2.36)this.finishSpan(s)
  }
  get cue(){
    const s=this.current
    if(this.flight)return this.kind===3?'Rising':'Riding the current'
    if(!s)return 'Restored'
    if(this.friend.powers(this.posts[4]))return 'Secret current'
    if(s.active && s.reservoir)return 'Flow · '+Math.ceil(s.remaining)+' s'
    if(s.active && s.cooling)return 'Cool · '+Math.ceil(s.remaining)+' s'
    if(!s.ready && this.friend.powers(s.wing))return ['Valve','Knot','Bell','Vent'][this.kind]+' '+(s.keys+1)+' / '+s.switches.length
    return ['Spring','Loom','Song','Hearth'][this.kind]+' · '+(s.index+1)+' / 4'
  }
  get warning(){
    const s=this.current
    if(s?.warning)return s.cooling?'Heat rising! Reach stone.':'The path is fading!'
    return ''
  }
  get hint(){
    const s=this.current
    if(this.airborne)return 'Follow the arc of light.'
    if(this.friend.away && (!s || this.friend.post!==s.wing))
      return this.friend.post===this.posts[4]?'Cross behind the wing.':'Come brings your star back.'
    if(!s)return 'Carry the star through the gate.'
    if(!this.friend.away)return this.preferred===this.posts[4]?'Stay to reveal the hidden path.':'Stay on the wing to send your star.'
    if(!this.friend.stationed)return 'Follow the wing.'
    if(!this.friend.carries)return 'Use the hand to return the star.'
    if(!s.ready)return this.hand?'Tap the hand on the striped seal.':s.next.z<0?'Walk up to the marked seal.':'Walk down to the marked seal.'
    if(!s.active)return ['Water rising…','Silk tightening…','Listen for the bell…','Cooling the rock…'][this.kind]
    if(s.lift)return this.kind===3?'Walk onto the updraft.':s.index===0?'Walk onto the glowing bell.':'Jump from the glowing bell.'
    return ['Walk right into the stream.','Follow the taut silk.','','Cross the stone before it heats.'][this.kind]
  }
  get help(){
    if(this.current?.next && !this.hand && this.friend.away)return this.hint+' Stand inside its ring.'
    if(!this.friend.away && this.progress===1 && !this.spans[4].secured)return 'The back wing hides a bloom. The front wing continues right.'
    return this.hint
  }
}
