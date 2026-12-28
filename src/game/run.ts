import { Depths } from './depths'
import { Rain } from './rain'
import { Amber } from './amber'
import { Moon } from './moon'
import { Memory } from './memory'
import type { Journey } from './journey'
import { Cliffs } from './cliffs'
import { Echo } from './echo'
import { Dawn } from './dawn'
import { Marsh } from './marsh'
import { entry,entryRadius,GateLatch } from './gates'
import { aimTarget, type TapDistance } from './aim'
import { Puzzle } from './puzzle'
import { Summit } from './summit'
import { gust,landingAllowed } from './wind'
import { Thief } from './thief'
import type { Level } from '../levels/types'
import type { Input } from './input'
import { Light,Bud } from './light'
import { clamp,distance,Player,type Position } from './player'
import { tuning as t } from './tuning'
import { Eclipse } from './enemies'

const chapters={depths:Depths,rain:Rain,amber:Amber,moon:Moon,memory:Memory,dawn:Dawn,echo:Echo,cliffs:Cliffs,marsh:Marsh}

export type Controls=ReturnType<Input['read']>
export type Sound='jump'|'pickup'|'throw'|'place'|'land'|'open'|'close'|'hurt'|'gate'|'spring'|'melt'|'roots'|'crystal'
  |'route'|'grow'|'align'|'dissolve'|'record'|'recallNote'|'resolve'
const point=(x:number,z=0,y=0)=>({x,y,z})

export class Run {
  player=new Player(point(0))
  light:Light
  buds:Bud[]
  eclipse:Eclipse
  ferry?:Position
  time=0
  flower=false
  revealed=false
  complete=false
  returning=false
  private entryGate=new GateLatch()
  stone=0
  summit?:Summit
  assist=true
  puzzle?:Puzzle
  journey?:Journey
  checkpoints:Position[]
  exit:Position
  wind=0
  thief?:Thief
  secretLit=false
  sound:(id:Sound)=>void=()=>{}
  checkpoint:()=>void=()=>{}

  constructor(public level:Level,stone=0){
    // Leave the pickup visible above the ram’s shoulder, inside grabbing distance.
    this.light=new Light(level.summit?point(.56,-.79):point(.95))
    this.buds=level.buds.map(x=>new Bud(x))
    this.eclipse=new Eclipse(level.clouds)
    if(level.ferry)this.ferry=point(level.ferry.start,level.ferry.z)
    if(level.summit)this.summit=new Summit(this)
    if(level.weather)this.thief=new Thief(level.weather.thief)
    if(level.puzzle)this.puzzle=new Puzzle(this,level.puzzle)
    this.checkpoints=level.checkpoints ?? level.stones.map(x=>point(x,0,this.floor(point(x,0,Infinity))))
    this.exit=level.exitPoint ?? point(level.exit,0,level.lands.at(-1)!.y)
    if(level.journey)this.journey=new chapters[level.journey](this)
    if(stone>0 || this.journey){
      this.stone=clamp(stone,0,level.stones.length-1)
      this.restart()
      this.player.shieldTime=0
    }
  }

  get canRecall(){
    return !this.journey?.friend.carries && this.light.mode==='ground' && !this.canPick &&
      this.thief?.state!=='steal' && this.thief?.state!=='flee' &&
      (!this.summit || this.summit.boss.phase==='idle')
  }

  get canPick(){
    return !this.journey?.friend.carries && this.light.mode==='ground' && distance(this.player,this.light.pos)<=t.grab
  }

  restart(){
    this.entryGate.reset()
    this.returning=false
    const spawn=this.checkpoints[this.stone]
    const x=spawn.x
    this.puzzle?.restore(spawn)
    this.buds=this.level.buds.map(x=>new Bud(x))
    this.summit?.restore()
    this.player.reset(spawn,spawn.y)
    this.light.take(this.player)
    this.journey?.restore()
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
    let y=this.summit?.ramp.floor(pos)??this.puzzle?.floor(pos)??this.journey?.floor(pos)??-Infinity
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
    const socket=this.puzzle?.targets.find(s=>distance(p,s)<t.socketRadius)
    if(socket)return {...socket}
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
    if(this.complete || this.returning)return
    this.time+=dt
    const {player:p,light,level}=this
    if(this.summit?.boss.phase==='ride') {
      this.summit.update(dt)
      return
    }
    const motion=this.journey?.motion(dt,input)??this.puzzle?.motion(dt,input)??input
    if(p.update(dt,motion,q=>{
      this.journey?.block()
      this.puzzle?.block()
      this.summit?.ram.block(p)
      return this.floor(q)
    }))this.sound('jump')
    if(p.y<-.62){
      this.sound('hurt')
      this.restart()
      return
    }
    if(this.entryGate.cross(distance(p,entry)<entryRadius?0:-1,p)){
      this.returning=true
      return
    }
    this.wind=level.weather?gust(this.time,p.x,level.weather):0
    const boss=this.summit?.boss
    const locked=(boss && boss.phase!=='idle') || this.puzzle?.interact(input,tapDistance)
    const event=this.journey?.friend.step(dt,input,tapDistance)?undefined:light.update(dt,p,locked?{...input,light:false,release:false,tap:undefined}:input,
      this.wind,q=>this.land(q),(power,direct)=>direct && !tapDistance ? undefined :
        aimTarget(this,input,power,direct?tapDistance:undefined),this.canRecall)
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
      if(!this.journey && !this.summit && !this.puzzle && event==='land' && distance(light.pos,level.secret)<.01 &&
        (!level.weather || this.secretLit))this.revealed=true
    }
    for(const b of this.buds) {
      const sound=b.update(dt,light)
      if(sound)this.sound(sound)
    }
    this.journey?.update(dt)
    this.puzzle?.update(dt)
    this.summit?.update(dt)
    if(this.eclipse.update(dt,p,light,event==='land'))this.hit()
    if(this.revealed && !this.flower && distance(p,level.flower)<.82 && Math.abs(p.y-level.flower.y)<.85) {
      this.flower=true
      this.sound('pickup')
    }
    if(p.grounded && light.mode==='held' && (!this.thief || this.thief.state==='gone' || p.x<this.thief.start)){
      // New routes award stones on crossing the marker's lane, even
      // when a detour or a delayed recall brought the player in from a side.
      const index=this.puzzle || this.journey
        ? this.checkpoints.reduce((i,q,j)=>p.x>=q.x-.49 && Math.abs(p.y-q.y)<.25 &&
          (!this.journey || this.journey.canCheckpoint(j)) ? j : i,-1)
        : level.stones.findIndex(x=>Math.abs(x-p.x)<.65 && Math.abs(p.z)<.95)
      if(index>this.stone && (!this.summit || index<3)){
        this.stone=index
        this.puzzle?.confirmRoot(index)
        this.checkpoint()
      }
      if((!this.journey || (this.journey.finished && !this.journey.friend.away)) &&
        !this.summit && !this.puzzle?.map.heart && distance(p,this.exit)<.9)this.complete=true
    }
  }
}
