import { Vector3, MathUtils } from 'three'
import type { Depths } from '../../../game/depths'
import { flight, watch, still } from './flight'

export interface PhoenixPose {
  x:number; y:number; z:number
  yaw:number; pitch:number; roll:number
  scale:number; beat:number; flap:number; fold:number
  bow:number; gaze:number; feet:number; glow:number; ash:number; time:number
}
export interface EmberLight {
  dawn:{value:number}
  pulse:{value:number}
  fire:{value:number}
  altar:{value:number}
  bird:{value:Vector3}
}

const ramp=MathUtils.smoothstep
export const actBoundaries=[0,4,9,16,22,28,34] as const
export const actAt=(t:number)=>t<4?'awakening':t<9?'rebirth':t<16?'flight':t<22?'dance':t<28?'gift':'departure'

// Render state only. The gate has already awarded the last Hearth when
// begin() runs. Everything from here on is a seekable function of seconds.
export class EmberDirector {
  readonly power:EmberLight={dawn:{value:0},pulse:{value:0},fire:{value:0},altar:{value:0},bird:{value:new Vector3()}}
  readonly pose=still()
  private readonly start=still()
  readonly age={value:-1}
  calm=false
  gift=0
  constructor(readonly tier:number){}
  get duration(){return this.calm?6:actBoundaries[6]}
  begin(reduced:boolean){
    this.calm=reduced
    Object.assign(this.start,this.pose)
    this.seek(0)
  }
  seek(seconds:number){
    const t=this.age.value=MathUtils.clamp(seconds,0,this.duration)
    const p=this.pose,a=this.power
    a.fire.value=1
    if(this.calm){
      flight(25.6,p)
      // The normal flight accumulates two full turns before landing.
      // Use the equivalent local heading for the short settling motion.
      p.yaw=MathUtils.euclideanModulo(p.yaw+Math.PI,Math.PI*2)-Math.PI
      p.time=0
      p.beat=0
      p.bow=.65*ramp(t,0,2.3)
      p.gaze=0
      p.glow=.37
      this.gift=ramp(t,1.4,4.9)
      a.altar.value=ramp(t,0,2)
      a.pulse.value=0
      a.dawn.value=ramp(t,2,5.7)
    }else{
      flight(t,p)
      this.gift=ramp(t,25.45,27.96)
      a.altar.value=ramp(t,0,4)
      a.pulse.value=ramp(t,7.08,7.82)*(1-ramp(t,7.82,9.8))+
        ramp(t,18,20.5)*(1-ramp(t,20.5,23.2))+.4*ramp(t,27,28)*(1-ramp(t,28,29.4))
      a.dawn.value=ramp(t,28,33.9)
    }
    // Match the exact approach pose, even when the player entered while
    // banking. Freeze idle motion on the reduced, single-tableau ending.
    const u=ramp(t,0,this.calm?1.6:2.9)
    if(u<1){
      for(const name in p){
        const k=name as keyof PhoenixPose
        if(k==='beat'||k==='time')continue
        p[k]=MathUtils.lerp(this.start[k],p[k],u)
      }
      p.beat+=(MathUtils.euclideanModulo(this.start.beat+Math.PI,Math.PI*2)-Math.PI)*(1-u)
    }
    if(!this.calm)p.time+=this.start.time
    a.bird.value.set(p.x,p.y,p.z)
  }
  play(d:Depths,clock:number){
    if(this.age.value>=0)return
    watch(d,clock,this.pose)
    const {x,y,z}=this.pose
    this.power.bird.value.set(x,y,z)
    this.power.fire.value=.12+.22*d.progress
    this.power.altar.value=d.finished?.16:0
  }
}
