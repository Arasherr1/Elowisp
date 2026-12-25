import { distance, type Player } from './player'
import { tuning as t } from './tuning'
import type { Light } from './light'
import type { Cloud } from '../levels/types'

export class Crawler {
  stun=0
  constructor(public x:number,public z:number){}
  update(dt:number,p:Player,light:Light) {
    if(this.stun>0){
      this.stun-=dt
      return false
    }
    const r=light.mode==='held'?t.shield:light.mode==='ground'?t.radius:0
    const gap=distance(this,light.pos)
    const flee=r>0 && gap<r+.14
    const target=flee?light.pos:p
    const delta=Math.max(.001,distance(this,target))
    const scale=(flee?-1:1)*t.crawl*dt/delta
    this.x+=(target.x-this.x)*scale
    this.z+=(target.z-this.z)*scale
    if(r>0 && gap>=r && distance(this,light.pos)<r){
      this.x-=(target.x-this.x)*scale
      this.z-=(target.z-this.z)*scale
    }
    return !flee && distance(this,p)<.46 && p.y<.57
  }
}

export class Eclipse {
  elapsed=0
  crawlers:Crawler[]=[]
  next=0
  active?:Cloud
  constructor(private clouds:Cloud[]){}
  get warning(){return !!this.active && this.elapsed<t.dangerWarning}
  get shade(){
    if(!this.active)return 0
    return Math.min(1,this.elapsed/t.dangerWarning,(this.active.duration+t.dangerWarning-this.elapsed)*2)
  }
  update(dt:number,player:Player,light:Light,landed:boolean){
    if(!this.active){
      const event=this.clouds[this.next]
      if(!event || player.x<event.x)return false
      this.active=event
      this.next++
      this.elapsed=0
    }
    this.elapsed+=dt
    if(this.warning)return false
    if(this.elapsed>=t.dangerWarning+this.active.duration){
      this.active=undefined
      this.crawlers=[]
      return false
    }
    if(!this.crawlers.length)this.crawlers=this.active.spawns.map((x,i)=>new Crawler(x,i%2?.5:-.5))
    let hit=false
    for(const enemy of this.crawlers){
      if(landed && distance(enemy,light.pos)<.93)enemy.stun=t.stun
      if(enemy.update(dt,player,light))hit=true
    }
    return hit
  }
}
