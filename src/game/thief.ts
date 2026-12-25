import type { Light } from './light'
import { clamp, distance, type Player } from './player'
import { tuning as t } from './tuning'

export class Thief {
  x:number
  z=0
  state:'waiting'|'steal'|'flee'|'gone'='waiting'
  private direction=1
  private headStart=0

  constructor(public start:number) {
    this.x=start+1
  }

  update(dt:number,p:Player,light:Light):'pickup'|undefined {
    if(this.state==='gone') return
    if(this.state==='flee') {
      // Patrol back and forth so even a missed chase is recoverable.
      const step=t.thiefSpeed*dt
      this.x=clamp(this.x+this.direction*step,this.start-2,this.start+9)
      if(this.x===this.start+9 || this.x===this.start-2)this.direction*=-1
      const lane=Math.sin((this.x-this.start)*Math.PI/4)
      this.z+=clamp(lane-this.z,-step,step)
      light.pos={x:this.x,y:.6,z:this.z}
      this.headStart-=dt
      if(this.headStart<=0 && distance(this,p)<.75) {
        this.state='gone'
        light.take(p)
        return 'pickup'
      }
      return
    }

    if(light.mode==='held' && p.grounded && p.x>=this.start-1.8 && p.x<=this.start+9) {
      // Startle the player into dropping the light before the grab.
      light.drop(p)
      this.state='steal'
    }
    if(light.mode!=='ground')return
    const gap=distance(this,light.pos)
    if(this.state==='waiting' && gap>2)return
    this.state='steal'
    const fraction=Math.min(1,t.thiefSpeed*dt/Math.max(.001,gap))
    this.x+=(light.pos.x-this.x)*fraction
    this.z+=(light.pos.z-this.z)*fraction
    if(distance(this,light.pos)<.3) {
      light.mode='stolen'
      this.state='flee'
      this.headStart=.7
    }
  }
}
