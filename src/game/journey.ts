import { distance, type Position } from './player'
import type { Run, Controls } from './run'
import type { TapDistance } from './aim'

// Posts are permanent perches. A moving platform can carry the player but
// never becomes a destination for a Stay order.
export abstract class Journey {
  readonly friend=new Companion(this)
  abstract readonly posts:Position[]
  abstract reset(stone:number):void
  abstract update(dt:number):void
  abstract get hint():string
  get help(){return this.hint}
  get warning(){return ''}
  get cue(){return ''}
  get tether(){return 10}
  // New routes require both a completed puzzle and a safe bank.
  canCheckpoint(_index:number){return true}
  get finished(){return true}
  sunrise=0
  get twin(){return false}
  get hand(){return false}
  get choices(){return this.posts}
  get preferred(){return this.choices.find(q=>distance(q,this.run.player)<=7)}
  get cameraTarget():number|undefined{return undefined}
  floor(_q:Position){return -Infinity}
  block(){}
  motion(_dt:number,input:Controls){return input}
  interact(_input:Controls,_tap?:TapDistance){return false}

  constructor(readonly run:Run){}
  restore(){
    this.friend.reset()
    this.run.light.take(this.run.player)
    this.run.revealed=false
    this.run.wind=0
    this.reset(this.run.stone)
  }
}

class Companion {
  state:'follow'|'going'|'stay'|'return'='follow'
  pos={x:0,y:0,z:0}
  post?:Position
  carries=false
  constructor(private journey:Journey){}
  get run(){return this.journey.run}
  get away(){return this.state!=='follow'}
  get stationed(){return this.state==='stay'}
  powers(post:Position){return this.stationed && this.carries && this.post===post}
  reset(){
    this.state='follow'
    this.carries=false
    this.post=undefined
    this.copyPlayer()
  }
  private copyPlayer(){
    const {x,y,z}=this.run.player
    Object.assign(this.pos,{x,y,z})
  }
  come(){
    if(!this.away)return
    this.state='return'
  }

  private exchange(){
    const {player,light}=this.run
    if(this.carries){
      light.take(player)
      this.carries=false
      this.run.sound('pickup')
    }else if(light.mode==='held'){
      light.drop(player)
      this.carries=true
      this.run.sound('place')
    }
  }

  // Return true while the companion owns the one light. This also consumes
  // the exchange input so it cannot throw or drop the same star in this tick.
  step(dt:number,input:Controls,tap?:TapDistance){
    const {player:p,light}=this.run
    let handled=this.journey.interact(input,tap)
    if(!this.away)this.copyPlayer()
    if(!handled && !this.journey.twin){
      const pressed=input.companion
      if(this.away && pressed){
        this.come()
        handled=true
      }else if(this.stationed && input.release && (this.carries || light.mode==='held')){
        this.exchange()
        handled=true
      }else if(!this.away && (pressed || tap)){
        const target=pressed?this.journey.preferred:this.journey.choices
          .filter(q=>distance(p,q)<=7 && tap!(q)<=32).sort((a,b)=>tap!(a)-tap!(b))[0]
        if(target && light.mode==='held'){
          this.post=target
          this.state='going'
          this.exchange()
          handled=true
        }
      }
    }
    if(!this.away)return handled
    if(distance(p,this.pos)>this.journey.tether)this.come()
    const target=this.state==='return'?p:this.post!
    const length=Math.hypot(target.x-this.pos.x,target.y-this.pos.y,target.z-this.pos.z)
    const t=Math.min(1,dt*6/Math.max(length,.001))
    for(const k of ['x','y','z'] as const)this.pos[k]+=(target[k]-this.pos[k])*t
    if(t===1 && this.state==='return'){
      if(this.carries)this.exchange()
      this.reset()
      return true
    }
    if(t===1 && this.state==='going'){this.state='stay';this.run.sound('open')}
    if(this.carries)Object.assign(light.pos,this.pos)
    return this.carries || handled
  }
}
