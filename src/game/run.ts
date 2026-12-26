import { aimTarget, type TapDistance } from './aim'
import { Summit } from './summit'
import { gust,landingAllowed } from './wind'
import { Thief } from './thief'
import type { Level } from '../levels/types'
import type { Input } from './input'
import { Light,Bud } from './light'
import { clamp,distance,Player,type Position } from './player'
import { tuning as t } from './tuning'
import { Eclipse } from './enemies'

export type Controls=ReturnType<Input['read']>
export type Sound='jump'|'pickup'|'throw'|'place'|'land'|'open'|'close'|'hurt'|'gate'
const point=(x:number,z=0,y=0)=>({x,y,z})

export class Run {
  player=new Player(point(0))
  light=new Light(point(.95))
  buds:Bud[]
  eclipse:Eclipse
  ferry?:Position
  time=0
  flower=false
  revealed=false
  complete=false
  stone=0
  summit?:Summit
  wind=0
  thief?:Thief
  secretLit=false
  sound:(id:Sound)=>void=()=>{}
  checkpoint:()=>void=()=>{}

  constructor(public level:Level,stone=0){
    this.buds=level.buds.map(x=>new Bud(x))
    this.eclipse=new Eclipse(level.clouds)
    if(level.ferry)this.ferry=point(level.ferry.start,level.ferry.z)
    if(level.summit)this.summit=new Summit(this)
    if(level.weather)this.thief=new Thief(level.weather.thief)
    if(stone>0){
      this.stone=clamp(stone,0,level.stones.length-1)
      this.restart()
      this.player.shieldTime=0
    }
  }

  get canPick(){
    return this.light.mode==='ground' && distance(this.player,this.light.pos)<=t.grab
  }

  restart(){
    const x=this.level.stones[this.stone]
    this.summit?.restore()
    this.player.reset(point(x),this.floor(point(x,0,Infinity)))
    this.light.take(this.player)
    this.player.shieldTime=t.invulnerability
    if(this.level.weather){
      this.thief=new Thief(this.level.weather.thief)
      if(x>=this.thief.start)this.thief.state='gone'
    }
    if(this.ferry)this.ferry.x=this.level.ferry!.start
    this.eclipse=new Eclipse(this.level.clouds)
    this.eclipse.next=this.level.clouds.filter(e=>e.x<x).length
  }

  hit(){
    if(this.player.shieldTime>0)return
    this.sound('hurt')
    if(this.light.mode==='held'){
      this.light.drop(this.player)
      this.player.shieldTime=t.invulnerability
    } else this.restart()
  }

  floor(pos:Position) {
    let y=this.summit?.ramp.floor(pos)??-Infinity
    for(const land of this.level.lands){
      if(land.y>pos.y+.1) continue
      const over=land.stone ? distance(pos,land)<=land.w/2 :
        Math.abs(pos.x-land.x)<=land.w/2 && Math.abs(pos.z-land.z)<=land.d/2
      if(over)y=Math.max(y,land.y)
    }
    for(const b of this.buds) if(b.openness>=.999 && distance(pos,b)<t.budRadius)y=Math.max(y,b.y)
    if(this.ferry && distance(pos,this.ferry)<.78)y=Math.max(y,0)
    return y
  }

  land(p:Position) {
    const aimed=this.summit?.aim(p.x,p.z)
    if(aimed)return aimed
    // Forgive near misses on small stones. The preview uses this same landing.
    if(this.ferry && distance(p,this.ferry)<1.35)return {...this.ferry}
    const target=this.level.lands.find(l=>l.stone && distance(p,l)<l.w*.72)
    if(target){
      const power=(this.light.charge-t.hold)/t.charge
      if(!landingAllowed(this.level,this.player,target,this.wind,power)){
        if(target.x===this.level.secret.x)return point(p.x,p.z)
        return null
      }
      return point(target.x,target.z,target.y)
    }
    const y=this.floor({...p,y:Infinity})
    return Number.isFinite(y)?point(p.x,p.z,y):null
  }

  update(dt:number,input:Controls,tapDistance?:TapDistance) {
    if(this.complete)return
    this.time+=dt
    const {player:p,light,level}=this
    if(this.summit?.boss.phase==='ride') {
      this.summit.update(dt)
      return
    }
    if(p.update(dt,input,q=>{
      this.summit?.ram.block(p)
      return this.floor(q)
    }))this.sound('jump')
    if(p.y<-.62){
      this.sound('hurt')
      this.restart()
      return
    }
    this.wind=level.weather?gust(this.time,p.x,level.weather):0
    const boss=this.summit?.boss
    const locked=boss && boss.phase!=='idle'
    const event=light.update(dt,p,locked?{...input,light:false,release:false,tap:undefined}:input,
      this.wind,q=>this.land(q),(power,direct)=>direct && !tapDistance ? undefined :
        aimTarget(this,input,power,direct?tapDistance:undefined))
    if(event==='throw' && level.weather){
      this.secretLit=light.power>=.995 && p.x<=level.weather.secretFrom+.25 && this.wind>=t.drift-.01
    }
    if(event)this.sound(event)
    if(this.thief?.update(dt,p,light)==='pickup')this.sound('pickup')
    if(light.mode==='ground'){
      if(this.ferry && distance(this.ferry,light.pos)<.8) {
        this.ferry.x=Math.min(level.ferry!.end,this.ferry.x+t.ferrySpeed*dt)
        Object.assign(light.pos,this.ferry)
      }
      if(!this.summit && event==='land' && distance(light.pos,level.secret)<.01 &&
        (!level.weather || this.secretLit))this.revealed=true
    }
    for(const b of this.buds) {
      const sound=b.update(dt,light)
      if(sound)this.sound(sound)
    }
    this.summit?.update(dt)
    if(this.eclipse.update(dt,p,light,event==='land'))this.hit()
    if(this.revealed && !this.flower && distance(p,level.flower)<.82) {
      this.flower=true
      this.sound('pickup')
    }
    if(p.grounded && light.mode==='held' && (!this.thief || this.thief.state==='gone' || p.x<this.thief.start)){
      const index=level.stones.findIndex(x=>Math.abs(x-p.x)<.65 && Math.abs(p.z)<.95)
      if(index>this.stone && (!this.summit || index<3)){
        this.stone=index
        this.checkpoint()
      }
      if(!this.summit && distance(p,point(level.exit))<.9)this.complete=true
    }
  }
}
