import { distance,type Player,type Point } from './player'
import { tuning as t } from './tuning'
import type { Light } from './light'

const stall={x:1.4,z:.95}
const recoilDuration=.18
export class Ram {
  x=stall.x
  z=stall.z
  phase:'idle'|'windup'|'charge'|'return'='idle'
  target:Point=stall
  broken=false
  secret=false
  get threatening(){return this.phase==='windup'||this.phase==='charge'}
  private timer=0
  private recoil=0
  private side=1
  private wall:'secret'|'broken'|undefined

  constructor(private home:Point=stall){
    this.x=home.x
    this.z=home.z
    this.target=home
  }

  chargeAt(target:Point){
    this.wall=undefined
    this.target=target
    this.timer=t.ramDelay
    this.phase='windup'
  }

  block(p:Player) {
    if(this.home!==stall)return
    if(!this.broken && p.x>7.08)p.x=7.08
    if(!this.secret && p.z<-.77 && p.x>4.8 && p.x<6.55)p.z=-.77
  }

  update(dt:number,p:Player,light?:Light) {
    // Slide toward the open side of the bank, easing out without taking
    // control away from the player. Keep the impulse clear of the side wall.
    if(this.recoil>0){
      const previous=this.recoil
      this.recoil=Math.max(0,previous-dt)
      const step=(previous**2-this.recoil**2)/recoilDuration**2
      p.z+=this.side*.57*step
      const againstSideWall=!this.secret && p.z<-.77 && p.x>=6.55
      p.x=Math.max(againstSideWall?6.55:-Infinity,p.x-.48*step)
      this.block(p)
    }
    if(this.phase==='idle'){
      if(!light || light.mode!=='ground'||light.pos.x<2.1||light.pos.x>8.4)return false
      this.chargeAt({...light.pos})
      if(!this.secret && distance(light.pos,{x:5.3,z:-1.5})<=1.25){
        this.wall='secret'
        this.target={x:5.3,z:-1.5}
      }else if(!this.broken && light.pos.x>6){
        this.wall='broken'
        this.target={x:7.5,z:light.pos.z}
      }
      return false
    }
    if(this.phase==='windup'){
      this.timer-=dt
      if(this.timer<=0)this.phase='charge'
      return false
    }
    const charging=this.phase==='charge'
    const gap=distance(this,this.target)
    const d=Math.min(1,(charging?t.ramSpeed:t.speed)*dt/Math.max(.001,gap))
    this.x+=(this.target.x-this.x)*d
    this.z+=(this.target.z-this.z)*d
    if(d===1){
      if(charging && this.wall)this[this.wall]=true
      this.phase=charging?'return':'idle'
      this.target=this.home
    }
    // A bump never interrupts the charge or changes the lure, even if the
    // player has already picked it up again.
    if(!charging || p.shieldTime>0 || distance(this,p)>=.54 || p.y>=.62)return false
    p.shieldTime=t.invulnerability
    this.recoil=recoilDuration
    this.side=p.z>1.2 || (p.z>-.19 && p.z<this.z)?-1:1
    return true
  }
}

export class Ramp {
  lift=0
  remaining=0
  constructor(public x:number){}
  get tip(){return this.x+t.rampLength}
  floor(p:Point){
    if(p.x<this.x || p.x>this.tip || Math.abs(p.z)>.85)return -Infinity
    return (p.x-this.x)/t.rampLength*this.lift*t.arena
  }
  update(dt:number,light:Light){
    if(light.mode==='ground' && distance(light.pos,{x:this.tip,z:0})<.9){
      this.remaining=t.rampHold
      this.lift=Math.min(1,this.lift+dt/t.rampRaise)
      light.pos.y=t.arena*this.lift
    } else if(this.remaining>0)this.remaining-=dt
    else this.lift=Math.max(0,this.lift-dt/t.rampRaise)
  }
}
