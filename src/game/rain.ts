import { Journey } from './journey'
import { distance, type Position } from './player'
import type { Controls } from './run'
import type { TapDistance } from './aim'
import { pos } from '../levels/types'
import { tuning } from './tuning'

type Outlet={leaf:number}|{bed:number}|{spill:Position}
type Valve={point:Position,branches:[Outlet,Outlet]}

// A leaf feeds exactly one canal. The two beds in the middle share a
// catchment, while the last pair run back downhill from the raised perch.
export const beds=[
  pos(4.17,-1,0),pos(16.94,-1.58,.65),pos(16.94,1.54,.65),
  pos(29.48,1.58,1.3),pos(11.8,-5.32,1.28)
]
export const valves:Valve[]=[
  {point:pos(2.17,-.68),branches:[{spill:pos(.5,-1.62)},{bed:0}]},
  {point:pos(11.8,-1,.65),branches:[{bed:4},{leaf:2}]},
  {point:pos(14.85,0,.65),branches:[{bed:1},{bed:2}]},
  {point:pos(28.28,-1.29,1.3),branches:[{leaf:4},{spill:pos(30.14,-1.42,1.3)}]},
  {point:pos(25.79,.85,1.3),branches:[{spill:pos(24.5,1.8,1.3)},{bed:3}]}
]
export function outletPoint(outlet:Outlet){
  return 'leaf' in outlet ? valves[outlet.leaf].point : 'bed' in outlet ? beds[outlet.bed] : outlet.spill
}

export const terraceSeal=pos(35.99,0,1.95)
export const rootSeal=pos(42.23,.58,1.95)
export const rainflower=pos(42.66,-3.08,4.55)

// Support disks double as the canopy outlines in the renderer. Each new
// terrace starts with a small jump and can be descended on the way back.
const pad=(x:number,z:number,y:number,r=1.27)=>({...pos(x,z,y),r})
export const gardens=[
  [pad(5.87,0,.65),pad(7.51,-.48,.65),pad(9.11,0,.65)],
  [pad(19.38,0,1.3),pad(21.21,.67,1.3),pad(23.09,0,1.3)],
  [pad(31.29,0,1.95),pad(33,-.47,1.95),pad(34.69,0,1.95)],
  [pad(11.8,-3.82,1.28,1.43)],
  [pad(45,0,2.55),pad(47,0,3.15),pad(49,0,3.75)]
]

export class Rain extends Journey {
  readonly posts=[pos(30,-2.1,2.7),pos(39.31,-1.98,3.25)]
  readonly fill=beds.map(()=>0)
  readonly selected=valves.map(()=>0)
  readonly tilt=valves.map(()=>0)
  readonly flowing=valves.map(()=>false)
  readonly filling=beds.map(()=>false)
  readonly growth=gardens.map(()=>0)
  joined=false
  roots=0
  bloom=0

  get choices(){return this.joined?[this.posts[1]]:[this.posts[0]]}
  get finished(){return this.growth[4]===1}
  get terraces(){return Number(this.fill[0]===1)+Number(this.fill[1]===1 && this.fill[2]===1)+Number(this.joined)}
  canCheckpoint(i:number){return i<=this.terraces}

  reset(stone:number){
    this.selected.fill(0)
    for(let i=0;i<this.fill.length;i++)this.fill[i]=Number(stone>=[1,2,2,3,4][i])
    for(let i=0;i<this.growth.length;i++)this.growth[i]=Number(i<stone)
    if(stone>=1)this.selected[0]=1
    if(stone>=2)this.selected[1]=this.selected[2]=1
    if(stone>=3){
      this.selected[3]=-1
      this.selected[4]=1
    }
    for(let i=0;i<this.selected.length;i++)this.tilt[i]=this.selected[i]
    this.joined=stone>=3
    this.bloom=this.roots=0
    this.distribute()
  }

  private closest(tap?:TapDistance){
    const {player,light}=this.run
    if(!player.grounded || light.mode!=='held' || this.friend.away || light.finishingRecall)return -1
    return valves.findIndex(({point:q})=>distance(q,player)<1.54 && Math.abs(q.y-player.y)<.24 &&
      (!tap || Math.min(tap(q),tap({...q,y:q.y+.64}))<=tuning.mirrorTap))
  }
  get hand(){return this.closest()>=0}
  interact(input:Controls,tap?:TapDistance){
    if(input.companion || (!input.release && !tap) || this.run.light.charge>tuning.hold)return false
    const i=this.closest(tap)
    if(i<0)return false
    this.selected[i]=this.selected[i]===1?-1:1
    this.run.light.take(this.run.player)
    this.run.sound('route')
    return true
  }

  // Water levels only rise. A change of course stops the old stream without
  // emptying its receiver. The same graph drives both the solver and view.
  private route(i:number){
    this.flowing[i]=true
    const turn=this.selected[i]
    if(!turn || turn!==this.tilt[i])return
    const target=valves[i].branches[turn<0?0:1]
    if('leaf' in target)this.route(target.leaf)
    if('bed' in target)this.filling[target.bed]=true
  }
  private distribute(){
    this.flowing.fill(false)
    this.filling.fill(false)
    this.route(0)
    this.route(1)
    if(this.friend.powers(this.posts[0]))this.route(3)
  }

  floor(q:Position){
    let y=-Infinity
    for(let i=0;i<gardens.length;i++){
      if(this.growth[i]<1)continue
      for(const p of gardens[i])if(q.y+.1>=p.y && distance(q,p)<=p.r)y=Math.max(y,p.y)
    }
    return y
  }
  private onSeal(q:Position){
    const p=this.run.player
    return p.grounded && distance(p,q)<.87 && Math.abs(p.y-q.y)<.2
  }

  update(dt:number){
    for(let i=0;i<valves.length;i++){
      const diff=this.selected[i]-this.tilt[i]
      this.tilt[i]=Math.abs(diff)<=dt*5?this.selected[i]:this.tilt[i]+Math.sign(diff)*dt*5
    }
    this.distribute()
    for(let i=0;i<beds.length;i++)if(this.filling[i] && this.fill[i]<1){
      this.fill[i]=Math.min(1,this.fill[i]+dt*.86)
      if(this.fill[i]===1)this.run.sound('open')
    }
    if(this.fill[4]===1)this.run.revealed=true
    // On recall the grown pads remain rooted. The suspended post can be
    // reached again from the arrival seal, even before the next checkpoint.
    if(!this.joined && this.fill[3]===1 && this.friend.powers(this.posts[0]) && this.onSeal(terraceSeal)){
      this.joined=true
      this.run.sound('roots')
    }
    if(this.terraces===3 && this.roots<1 && this.friend.powers(this.posts[1]) && this.onSeal(rootSeal)){
      this.roots=Math.min(1,this.roots+dt*.91)
      if(this.roots===1)this.run.sound('resolve')
    }
    if(this.roots===1)this.bloom=Math.min(1,this.bloom+dt*.55)
    for(let i=0;i<gardens.length;i++){
      const ready=i===0?this.fill[0]:i===1?Math.min(this.fill[1],this.fill[2]):
        i===2?this.fill[3]:i===3?this.fill[4]:this.bloom
      if(ready===1)this.growth[i]=Math.min(1,this.growth[i]+dt*1.5)
    }
  }

  get cue(){
    if(this.finished)return 'Rainflower awake'
    if(this.bloom>0)return 'The garden opens'
    if(this.hand)return 'Turn leaf'
    return 'Terraces · '+this.terraces+' / 3'
  }
  get hint(){
    const {player:p}=this.run
    if(this.friend.stationed && !this.friend.carries)return 'Pass the light back or call your friend.'
    if(p.x<10)return this.fill[0]<1?'With light in hand, turn the leaf toward the dry bed.':'Jump onto the open leaves  →'
    if(p.x<24){
      if(this.run.flower && this.selected[1]===-1 && this.terraces<2)return 'Turn the first leaf back toward the fork.'
      if(this.selected[1]===-1 && !this.run.flower)return this.run.revealed?'Jump north through the falls for a bloom.':'Watch the hidden nursery fill.'
      if(!this.selected[1])return 'Turn the first leaf toward the fork.'
      if(this.fill[1]===1 && this.fill[2]===1)return 'Both pools are full. Jump across  →'
      return 'Turn the fork to fill both pools, one at a time.'
    }
    if(!this.joined){
      if(p.x>=35.5)return 'Light the high post and stand on the arrival seal.'
      if(this.fill[3]===1)return 'Keep the high post lit. Jump to the far seal.'
      if(this.selected[3]!==-1 || this.selected[4]!==1)return this.friend.away?
        'Call your friend to turn the leaves.':'Trace the high spout through both leaves to the pool.'
      return 'Stay · C  —  light the high reservoir.'
    }
    if(this.friend.away && this.friend.post===this.posts[0])return 'Come · C  —  bring the light to the stone.'
    if(this.roots<1)return this.friend.away?'Stand on the root seal beneath the flower.':'Send your friend to the last perch.'
    return this.friend.away?'Come · C  —  call your friend.':'Jump up the flowering stairs  →'
  }
  get help(){
    const x=this.run.player.x
    if(x>=24 && x<30.5 && this.fill[3]<1)return 'Call your friend. Aim the back leaf left and the front leaf right, then press Stay.'
    if(x>=10 && x<18.6 && this.terraces<2)return 'Aim the first leaf right. When one pool fills, turn the second leaf again.'
    return this.hint
  }
}
