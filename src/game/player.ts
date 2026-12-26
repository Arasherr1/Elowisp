import { tuning as t } from './tuning'

export type Point = { x:number, z:number }
export type Position = Point & { y:number }
export type Surface = (p:Position)=>number
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
const airtime=t.jumpLength/t.speed
const gravity=8*t.jumpHeight/(airtime*airtime)

export class Player {
  x=0; y=0; z=0; vy=0
  grounded=true
  facing:Point={x:1,z:0}
  shieldTime=0
  private pressure=0
  private grace=0
  private buffer=0

  constructor(spawn:Point) { this.reset(spawn) }

  reset(p:Point,y=0){
    this.x=p.x
    this.y=y
    this.z=p.z
    this.grounded=true
    this.pressure=this.vy=this.buffer=this.grace=this.shieldTime=0
    this.facing={x:1,z:0}
  }

  jump(height=t.jumpHeight){
    this.vy=Math.sqrt(2*gravity*height)
    this.grounded=false
    this.buffer=this.grace=0
  }

  update(dt:number,input:Point & {jump:boolean},surface:Surface) {
    this.shieldTime=Math.max(0,this.shieldTime-dt)
    this.grace=this.grounded?t.coyote:this.grace-dt
    this.buffer=input.jump?t.buffer:this.buffer-dt
    const jumping=this.grace>0 && this.buffer>0
    if(jumping)this.jump()
    const speed=Math.hypot(input.x,input.z)
    // Soften thumb adjustments without adding coast on a ledge or delaying a jump.
    this.pressure=speed<.05 || speed>.99?Math.min(speed,1):
      this.pressure+(speed-this.pressure)*(1-Math.exp(-dt*28))
    if(speed>.05){
      this.facing.x=input.x/speed
      this.facing.z=input.z/speed
      const step=this.pressure*t.speed*dt
      this.x+=this.facing.x*step
      this.z+=this.facing.z*step
    }
    const floor=surface(this)
    this.y+=this.vy*dt-gravity*dt*dt/2
    this.vy-=gravity*dt
    this.grounded=this.vy<=0 && this.y<=floor
    if(this.grounded){
      this.y=floor
      this.vy=0
    }
    return jumping
  }
}
