import { Journey } from './journey'
import { distance,type Position } from './player'
import { pos } from '../levels/types'
import type { Controls } from './run'

export class Cliffs extends Journey {
  readonly posts=[pos(3,-1.31),pos(2.22,1.23),pos(13.34,-1.4),pos(24,-1.39)]
  readonly cap=pos(25.42)
  readonly thief=pos(17.42)
  clock=0
  chase=0
  escaped=false
  flight=0
  private blown=0
  private landed=false

  reset(stone:number){
    this.clock=this.chase=this.blown=this.flight=0
    this.escaped=stone>=2
    this.landed=false
    Object.assign(this.thief,pos(17.42))
  }
  get choices(){
    const [lee,rim,bait,spring]=this.posts
    if(!this.run.stone)return this.run.player.z>.73?[rim,lee]:[lee,rim]
    return this.run.stone===1?[bait]:[spring]
  }
  get bridge(){return this.friend.powers(this.posts[0]) || this.friend.powers(this.posts[1])}
  get awake(){return this.friend.powers(this.posts[3])}
  get finished(){return this.landed}
  get gust(){
    const t=this.clock%10
    return t<3.25?0:t<5?1:t<8.25?0:-1
  }
  get soon(){return !this.gust && this.clock%5>2.39}
  get cue(){return this.gust>0?'→ Gust':this.gust<0?'← Gust':this.soon?this.clock%10<5?'→ Soon':'← Soon':'· Calm ·'}
  get cameraTarget(){
    if(this.run.stone===1 && !this.escaped && this.run.player.x<13.5)return 17.73
    if(this.run.stone===2 && this.run.player.x<26.6 && !this.flight && this.gust>0)return 31.5
  }
  get warning(){
    if(this.blown>0)return 'Blown back! Use the shelter stone.'
    if(this.chase>0 && !this.escaped)return this.run.player.x>18.42?'Come! Call before the thief arrives.':'Thief approaching  →'
    if(this.run.player.x>3.7 && this.run.player.x<10.2 && (this.soon || this.gust))return 'Gust on the bridge!'
    return ''
  }

  floor(p:Position){
    if(this.bridge && p.x>=3.95 && p.x<=10.3 && Math.abs(p.z)<.91)return 0
    if(p.x>=14.35 && p.x<=20.45 && Math.abs(p.z)<.88)return 0
    return -Infinity
  }

  block(){
    const p=this.run.player
    if(!this.escaped && p.x>16.56 && p.x<20 && !this.chase)p.x=16.56
  }

  motion(dt:number,input:Controls){
    this.clock+=dt
    const p=this.run.player
    if(this.bridge && p.x>4 && p.x<10.2 && this.gust)p.x=Math.max(3.91,p.x-dt*4.85)
    if(this.awake && this.gust && input.jump && p.grounded && distance(p,this.cap)<.97){
      this.flight=this.gust
      p.jump(4.6)
      this.run.sound('spring')
    }
    if(this.flight){
      // Capture the wind at launch, including the last frame of the cue.
      p.x+=this.flight*5.82*dt
      if(this.flight<0)p.z-=2.47*dt
      return {...input,x:input.x*.26,z:input.z*.26,jump:false}
    }
    return input
  }

  update(dt:number){
    const {player:p}=this.run
    this.run.wind=this.gust*2
    this.blown=Math.max(0,this.blown-dt)
    if(this.gust && this.friend.stationed && this.friend.post===this.posts[1]){
      this.friend.come()
      this.blown=1.5
      this.run.sound('close')
    }
    if(!this.escaped){
      if(this.friend.powers(this.posts[2])){
        if(!this.chase)this.run.sound('open')
        this.chase=Math.min(1,this.chase+dt/4.1)
        if(this.chase===1){
          // Return the stolen light and reset this encounter at the same stone.
          this.run.sound('hurt')
          this.run.restart()
          return
        }
      }else if(this.chase>0){
        if(p.x>18.42 && this.friend.state==='return'){
          this.escaped=true
          this.run.sound('open')
        }else{
          this.chase=0
          if(p.x>16.56)p.x=16.56
        }
      }
    }else this.chase=Math.max(0,this.chase-dt*.54)
    this.thief.x=17.42-4.08*this.chase
    this.thief.z=-1.4*this.chase
    if(this.flight && p.grounded){
      if(this.flight<0 && p.y===2.35)this.run.revealed=true
      if(this.flight>0 && p.y===2.1)this.landed=true
      this.flight=0
    }
  }
  get hint(){
    if(!this.run.stone)return this.run.player.x>=10.2?'Come · C  —  meet at the stone':
      this.bridge?'Cross while the flags hang still.':'Stay behind the tall stone.'
    if(this.run.stone===1)return this.escaped?'Carry the star to the next stone.':'Stay to lure the thief off its branch.'
    if(this.landed)return 'Come · C  —  follow the flags.'
    if(this.run.player.y===2.35)return 'Drop back to the mushroom.'
    if(!this.awake)return 'Stay to wake the mushroom.'
    return 'Jump on the cap when the flags point right.'
  }
  get help(){
    if(!this.run.stone)return 'Send the star to the back ring. Wait for calm, then run straight across.'
    if(this.run.stone===1)return 'Lure the thief, run past the gold stripe, then call your friend at once.'
    return 'Jump on the lit cap with a right gust to cross or a left gust to find the flower.'
  }
}
