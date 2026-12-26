import { Optics,project,type Ray } from './optics'
import { clamp,distance,type Position } from './player'
import { mirror,pos } from '../levels/types'
import type { Controls } from './run'

const launch=4.53,dock=10.51
const thawTime=1.06, crossingTime=6.8, iceTime=4.9

export class Dawn extends Optics {
  readonly posts=[pos(5.48,-1.83),pos(13.12,-1.55),pos(13.18,1.52),pos(30,-1.14)]
  readonly boat=pos(launch)
  readonly mirrors=[mirror(15.85,-1.55,0),mirror(15.85,1.36,3)]
  readonly receiver=pos(23.96,1.36)
  readonly root=pos(33.26,.42)
  readonly sapling=pos(42.86,-.81,1.12)
  clock=0
  heat=0
  ride=0
  melt=0
  ice=0
  roots=0
  crossed=false
  over=false
  private slide={x:0,z:0}
  private blown=0
  private ready=false

  get twin(){return this.roots===1}
  get finished(){return this.twin}
  get turning(){return this.run.stone===1?this.mirrors:[]}
  get gust(){return this.run.stone===1 && this.clock%4.5>2.38}
  get choices(){
    const [leaf,lee,rim,root]=this.posts
    if(this.run.stone===0)return [leaf]
    if(this.run.stone===1)return this.run.player.z>.66?[rim,lee]:[lee,rim]
    return [root]
  }
  get rays():Ray[]{
    if(!this.friend.powers(this.posts[1]))return []
    const [a,b]=this.mirrors
    const rays=[{a:this.posts[1],b:a as Position},{a,b:project(a,2.91)}]
    if(a.direction===1)rays.push({a:b,b:b.direction===0?this.receiver:project(b,2.56)})
    return rays
  }
  get focused(){
    return this.friend.powers(this.posts[1]) && this.mirrors[0].direction===1 && this.mirrors[1].direction===0
  }
  get iceEdge(){return this.over?24.5:17.9+Math.min(6.6,(iceTime-this.ice)*5.6)}
  get cue(){
    if(this.ride && !this.crossed)return 'Thaw · '+Math.ceil(this.ride)+'s'
    if(this.ice && !this.over)return 'Ice · '+Math.ceil(this.ice)+'s'
    if(this.run.stone===1)return this.gust?'← Gust':'· Calm ·'
    return ''
  }
  get cameraTarget(){
    const x=this.run.player.x
    if(this.run.stone===1 && x<15)return 17.53
    if(this.run.stone===2 && x<29)return 32.49
    if(this.run.stone===2 && this.friend.away && x>32.04)return this.posts[3].x
  }
  reset(stone:number){
    this.clock=this.heat=this.ride=this.melt=this.ice=this.roots=this.blown=0
    this.crossed=stone>0
    this.over=stone>1
    this.sunrise=stone*.27
    this.ready=false
    this.boat.x=this.crossed?dock:launch
    this.slide.x=this.slide.z=0
    this.mirrors[0].direction=0
    this.mirrors[1].direction=3
  }

  floor(q:Position){
    if(distance(q,this.boat)<1.11)return 0
    if((this.ice || this.over) && q.x>=17.85 && q.x<=this.iceEdge && Math.abs(q.z)<1.19)return 0
    if(this.twin && q.x>=35.1 && q.x<=37.57 && Math.abs(q.z)<1.79)
      return clamp((q.x-35.1)/2.4,0,1)*1.12
    return -Infinity
  }
  block(){
    const p=this.run.player
    if(!this.twin && p.x>34.73)p.x=34.73
    if(!this.crossed && p.x>11.72)p.x=11.72
    if(!this.over && !this.ice && p.x>17.58)p.x=17.58
  }
  motion(dt:number,input:Controls){
    this.clock+=dt
    const p=this.run.player
    if(!this.over && this.ice && p.x>17.78 && p.x<24.3 && p.grounded){
      for(const axis of ['x','z'] as const){
        this.slide[axis]+=(input[axis]-this.slide[axis])*(1-Math.exp(-dt*5.4))
        p[axis]+=this.slide[axis]*dt*4.64
      }
      return {...input,x:0,z:0}
    }
    this.slide.x=this.slide.z=0
    return input
  }

  private ferry(dt:number){
    const {player:p}=this.run
    if(this.friend.powers(this.posts[0])){
      const frozen=this.heat<1
      this.heat=Math.min(1,this.heat+dt/thawTime)
      if(frozen && this.heat===1)this.run.sound('melt')
    }else if(!this.ride)this.heat=Math.max(0,this.heat-dt)
    const aboard=p.grounded && distance(p,this.boat)<1.11
    if(!this.ride && this.heat===1 && aboard && p.x>=4.07)this.ride=crossingTime
    if(!this.ride)return
    if(p.x>=11 && p.grounded && this.friend.state==='return'){
      this.crossed=true
      this.run.sound('open')
      return
    }
    this.ride=Math.max(0,this.ride-dt)
    if(this.ride===0){
      this.run.sound('hurt')
      this.run.restart()
      return
    }
    const dx=Math.min(dock-this.boat.x,dt*1.72)
    this.boat.x+=dx
    if(aboard)p.x+=dx
  }
  private river(dt:number){
    this.run.wind=this.gust?-2:0
    this.blown=Math.max(0,this.blown-dt)
    if(this.gust && this.friend.stationed && this.friend.post===this.posts[2]){
      this.friend.come()
      this.blown=1.72
      this.run.sound('close')
    }
    if(this.focused){
      this.melt=Math.min(1,this.melt+dt/1.25)
      if(this.melt===1 && !this.ready){
        this.run.sound('melt')
        this.ready=true
      }
    }else if(!this.ice && this.ready && this.friend.state==='return'){
      // The cold follows the retreating beam. The sheet grows faster than
      // a running player, then the ice barrier reforms behind them.
      this.ice=iceTime
      this.ready=false
      this.run.sound('crystal')
    }else if(!this.ice){
      this.ready=false
      this.melt=Math.max(0,this.melt-dt)
    }
    if(this.ice){
      const p=this.run.player
      if(p.x>=24.3 && p.grounded){
        this.over=true
        this.run.wind=0
        this.run.sound('open')
        return
      }
      this.ice=Math.max(0,this.ice-dt)
      if(!this.ice){
        this.melt=0
        this.run.sound('close')
        if(p.x>17.9)this.run.restart()
      }
    }
  }
  update(dt:number){
    const {player:p}=this.run
    if(!this.crossed)this.ferry(dt)
    else if(this.run.stone===1 && !this.over)this.river(dt)
    else if(this.run.stone===2 && !this.twin){
      const both=this.friend.powers(this.posts[3]) && p.grounded && distance(p,this.root)<.97
      this.roots=both?Math.min(1,this.roots+dt/1.08):0
      if(this.twin){
        this.friend.reset()
        this.run.light.take(p)
        this.run.sound('roots')
      }
    }
    const day=this.twin?1:this.over?.54:this.crossed?.27:0
    this.sunrise=Math.min(day,this.sunrise+dt*.42)
    if(this.sunrise===1)this.run.revealed=true
  }
  get warning(){
    if(this.blown>0)return 'The gust found your friend. Try the shelter.'
    if(!this.crossed && this.ride && this.ride<2.6)return 'Come! Call from the far bank.'
    if(!this.over && this.ice && this.ice<1.45)return 'Ice closing! Run right.'
    return ''
  }
  get hint(){
    if(this.twin)return 'Two lights. Walk together to the sapling.'
    if(this.run.stone===0){
      if(this.crossed)return 'Carry the star to the stone.'
      if(this.ride)return this.boat.x===dock?'Step ashore and press Come.':'Ride the current. Call from shore.'
      if(this.heat===1)return 'Board the leaf  →'
      return this.friend.away?'Watch the ice melt.':'Stay to thaw the leaf.'
    }
    if(this.run.stone===1){
      if(this.over)return 'Follow the dawn to the stone.'
      if(this.ice)return 'Slide straight across the new ice  →'
      if(this.ready)return 'Press Come to freeze a path.'
      if(this.focused)return 'Keep the beam on the ice.'
      return this.friend.powers(this.posts[1])?'Turn both mirrors toward the ice.':'Shelter your friend from the wind.'
    }
    if(this.roots)return 'Hold still. The roots are waking.'
    return this.friend.powers(this.posts[3])?'Stand on the other root.':'Stay on the first root.'
  }
  get help(){
    if(!this.run.stone)return 'Thaw the leaf. Board it and stop moving. Step onto the bank and call before time runs out.'
    if(this.run.stone===1)return 'Light the back ring. Point the rear arrow forward and the near one right. Call once the ice melts.'
    return 'Give the first root the star. Stand on the second until your friend shines too.'
  }
}
