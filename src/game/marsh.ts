import { Journey } from './journey'
import { distance,type Position } from './player'
import { pos } from '../levels/types'

export class Marsh extends Journey {
  readonly posts=[pos(6.65,-1.72),this.run.level.secret,pos(17.55,-1.42),pos(30.8,-2.85),pos(36.1,3.5)]
  readonly rows=[
    [pos(4.76),pos(6.8),pos(8.83)],
    [pos(11.55,-3.9)],
    [pos(15.85),pos(17.55),pos(19.19,.23)],
    [pos(20.86,.96),pos(22.65,.82)]
  ]
  readonly timers=[0,0,0,0]
  readonly boat=pos(28.55)
  readonly bend=pos(32,-1.35)
  private atBend=false
  private docked=false
  private wasLit=false
  private relay=false
  get cameraTarget(){
    const target=this.preferred
    if(target && target.x-this.run.player.x>5.5)return target.x
  }
  get finished(){return this.docked}
  get choices(){
    const [start,side,row,first,last]=this.posts
    if(this.run.stone===0)return [start]
    if(this.run.stone===1)return this.run.player.z<-.72?[side,row]:[row,side]
    return this.atBend?[last]:[first]
  }

  reset(stone:number){
    this.timers.fill(0)
    Object.assign(this.boat,pos(28.55))
    this.atBend=this.docked=this.wasLit=this.relay=false
    if(stone>0)this.timers[0]=3
  }

  floor(q:Position){
    if(distance(q,this.boat)<1.12)return 0
    return this.rows.some((row,i)=>this.timers[i]>0 && row.some(l=>distance(l,q)<1.04))?0:-Infinity
  }

  update(dt:number){
    const {player:p}=this.run
    const lit=this.friend.powers(this.posts[2])
    // The return path starts the second row only from the near, marked lily.
    if(this.wasLit && !lit && this.friend.state==='return' && distance(p,this.rows[2][1])<1.05 && p.grounded){
      this.relay=true
      this.run.sound('open')
    }
    this.wasLit=lit
    for(let i=0;i<4;i++){
      const on=i<3?this.friend.powers(this.posts[i]):this.relay
      this.timers[i]=on?3:Math.max(0,this.timers[i]-dt)
    }
    this.relay=false
    if(this.timers[1]>0)this.run.revealed=true
    if(this.docked)return
    const aboard=p.grounded && distance(p,this.boat)<1.12
    if(!aboard && p.x<27.8){
      // A missed launch cannot strand the boat at the bend.
      if(this.atBend)this.friend.come()
      this.atBend=false
      Object.assign(this.boat,pos(28.55))
      return
    }
    if(!this.friend.powers(this.posts[this.atBend?4:3]))return
    const dest=this.atBend?pos(36.67,2):this.bend
    const t=Math.min(1,dt*1.44/Math.max(.001,distance(this.boat,dest)))
    const dx=(dest.x-this.boat.x)*t,dz=(dest.z-this.boat.z)*t
    this.boat.x+=dx
    this.boat.z+=dz
    if(aboard){p.x+=dx;p.z+=dz}
    if(t===1){
      if(this.atBend)this.docked=true
      this.atBend=true
      this.run.sound('land')
    }
  }

  get warning(){
    const p=this.run.player
    return this.rows.some((row,i)=>this.timers[i]>0 && this.timers[i]<1.4 &&
      row.some(q=>distance(q,p)<1.2))?'Lily sinking!':''
  }
  get hint(){
    const {player:p,stone}=this.run
    if(this.docked)return 'Call your friend and walk to the gate.'
    if(this.friend.stationed && !this.friend.carries)return 'Tap the star to hand the light back.'
    if(stone===0)return p.x>9.9?'Come · C  —  call your friend':this.friend.away?
      'Cross the three lilies  →':'Stay · C  —  send the light to the stump'
    if(stone===1){
      if(p.x>=23.35)return 'Call your friend to the stone.'
      if(p.z<-.72 || this.friend.post===this.posts[1])return 'Light the back perch. Jump through the reeds.'
      if(this.timers[3])return 'Follow the second row  ↘'
      if(!this.friend.away)return 'Stay on the stump by the first row.'
      return 'Call from the lily with a gold ring.'
    }
    if(this.atBend)return this.friend.post===this.posts[3]?'Come · C  —  change perches':'Stay on the far perch  ↘'
    return this.friend.away?'Step to the center of the leaf.':'Send your friend ahead. Board the leaf.'
  }
  get help(){
    if(this.run.stone===1 && !this.timers[3] && this.run.player.z>=-.72)
      return 'Send the light. On the middle lily, press Come and cross diagonally right before the row sinks.'
    return this.hint
  }
}
