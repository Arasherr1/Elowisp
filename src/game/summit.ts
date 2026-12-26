import { Boss } from './boss'
import { Ram,Ramp } from './ram'
import type { Run } from './run'
import { clamp } from './player'
import { tuning as t } from './tuning'

export class Summit {
  ram=new Ram()
  ramp:Ramp
  boss=new Boss()
  constructor(private run:Run){
    this.ramp=new Ramp(run.level.summit!.ramp)
  }

  restore(){
    const {stone}=this.run
    this.ram=new Ram()
    this.ram.broken=stone>=1
    this.ram.secret=this.run.revealed
    this.boss=new Boss(Math.max(0,stone-3))
    this.ramp.lift=this.ramp.remaining=0
  }

  update(dt:number){
    const run=this.run
    const {player:p,light}=run
    if(this.ram.update(dt,p,light))run.sound('hurt')
    if(this.ram.secret)run.revealed=true
    this.ramp.update(dt,light)
    if(this.boss.phase!=='idle' && this.boss.phase!=='ride' && this.boss.phase!=='done'){
      p.x=clamp(p.x,18,32.6)
    }
    const event=this.boss.update(dt,p,light)
    if(event==='round'){
      run.stone=3+this.boss.round
      run.checkpoint()
    }
    if(event==='hit'){
      run.sound('hurt')
      run.restart()
    }
    if(event==='calm')run.sound('gate')
    if(event==='finish')run.complete=true
  }

  aim(x:number,z:number){
    if(Math.abs(x-this.ramp.tip)<1.05 && Math.abs(z)<1)
      return {x:this.ramp.tip,z:0,y:this.ramp.lift*t.arena}
    if(!this.ram.broken && x>=7.08 && x<8.7 && Math.abs(z)<=2)return {x:6.85,z,y:0}
    if(!this.ram.secret && Math.abs(x-5.3)<1 && z<-.85 && z>-2.4)return {x:4.7,z:-1.4,y:0}
  }
}
