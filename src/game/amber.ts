import { pos } from '../levels/types'
import { Journey } from './journey'
import { distance, type Position } from './player'
import type { Controls } from './run'
import type { TapDistance } from './aim'

const forms=['Sprout','Vine','Canopy'] as const
type Form=typeof forms[number]
export const rise=.9, radius=.88, breadth=1.04
const maturation=.43

// The planter determines the direction of growth. Against a wall the
// canopy spreads across the sill, at a gap it extends toward the far bank.
export class Seed {
  form:Form
  previous:Form
  private age=1
  constructor(readonly root:Position,readonly start:Form,readonly solution:Form,
    readonly span=0,readonly linked=false){
    this.form=this.previous=start
  }
  get fraction(){return this.age*this.age*(3-2*this.age)}
  get mature(){return this.age===1}
  get solved(){return this.mature && this.form===this.solution}
  amount(form:Form){
    return (this.form===form?this.fraction:0)+(this.previous===form?1-this.fraction:0)
  }
  reset(solved:boolean){
    this.form=this.previous=solved?this.solution:this.start
    this.age=1
  }
  next(){
    this.previous=this.form
    this.form=forms[(forms.indexOf(this.form)+1)%forms.length]
    this.age=0
  }
  grow(dt:number){this.age=Math.min(1,this.age+dt/maturation)}
  floor(q:Position){
    const {x,y,z}=this.root
    if(this.form==='Vine' && this.mature && distance(q,this.root)<=radius && q.y>=y+rise-.1)return y+rise
    if(this.form==='Canopy' && this.span && q.x>=x && q.x<=x+this.span*this.fraction &&
      Math.abs(q.z-z)<=breadth && q.y>=y-.1)return y
    return -Infinity
  }
  supports(q:Position){
    if(this.form==='Vine')return q.y>this.root.y+.4 && distance(q,this.root)<radius+.18
    return this.span>0 && this.form==='Canopy' && q.x>this.root.x+.2 &&
      q.x<this.root.x+this.span && Math.abs(q.z-this.root.z)<=breadth+.18
  }
}

const ledges=[[5.8,1.8],[12.2,3.6],[39.8,3.6],[47.7,5.4]]
const inactive:Position[]=[]
export class Amber extends Journey {
  readonly posts=[pos(30.35,-1.4,1.8)]
  readonly latch=pos(40.55,0,3.6)
  readonly seeds=[
    new Seed(pos(4.16),'Sprout','Vine'),
    new Seed(pos(10.55,0,1.8),'Canopy','Vine'),
    new Seed(pos(14.68,-.56,3.6),'Sprout','Canopy',5.48),
    new Seed(pos(26.12,-1.11,1.8),'Canopy','Sprout'),
    new Seed(pos(31.6,0,1.8),'Sprout','Canopy',5.46,true),
    new Seed(pos(38.19,0,1.8),'Sprout','Vine',0,true),
    new Seed(pos(43.1,-1.11,3.6),'Vine','Sprout'),
    new Seed(pos(46.03,0,3.6),'Canopy','Vine'),
    new Seed(pos(50.2,0,5.4),'Sprout','Canopy',5.46)
  ]
  shutter=false
  geared=false
  awakening=0
  private notice=''
  private noticeTime=0
  get tether(){return 14}
  get finished(){return this.awakening>=2.5}
  get circuit(){return this.friend.powers(this.posts[0])}
  get clear(){return this.shutter || this.seeds[3].solved}
  get choices(){return this.shutter && !this.geared?this.posts:inactive}
  get cameraTarget(){
    const {x}=this.run.player
    if(x>12.3 && x<16)return 20.3
    if(x>29 && x<33)return 37
    if(x>47.8 && x<51)return 55.7
  }

  reset(stone:number){
    const milestones=[1,2,2,3,4,4,5,5,5]
    this.seeds.forEach((s,i)=>s.reset(stone>=milestones[i]))
    this.shutter=stone>=3
    this.geared=stone>=4
    this.awakening=this.noticeTime=0
  }
  canCheckpoint(index:number){
    const s=this.seeds
    if(index===1)return s[0].solved
    if(index===2)return s[1].solved && s[2].solved
    if(index===3)return this.shutter
    return index===4 && this.geared
  }
  floor(q:Position){
    let y=-Infinity
    for(const seed of this.seeds)y=Math.max(y,seed.floor(q))
    return y
  }
  block(){
    const p=this.run.player
    for(const [x,y] of ledges){
      if(p.x>=x && p.x<x+.3 && p.y<y-.1)p.x=x-.01
    }
    if(!this.clear && p.x>27.55 && p.x<28.7)p.x=27.55
    if(!this.geared && p.x>41.2)p.x=41.2
  }

  private near(tap?:TapDistance){
    const p=this.run.player
    let result:Seed|undefined
    let best=tap?35:1.75
    for(const seed of this.seeds){
      const q=seed.root,d=distance(p,q)
      if(d>4.35 || Math.abs(q.y-p.y)>1.36)continue
      const score=tap?Math.min(tap(q),tap({...q,y:q.y+.7})):d
      if(score<best){best=score;result=seed}
    }
    return result
  }
  get hand(){return !!this.near()}
  private explain(text:string){
    this.notice=text
    this.noticeTime=2.25
    return true
  }
  interact(input:Controls,tap?:TapDistance){
    if(!input.release && !tap)return false
    const seed=this.near(tap)
    if(!seed)return false
    const {player,light}=this.run
    if(light.mode!=='held' && !this.friend.carries)return false
    if(this.awakening && seed.root.x>42)return true
    if(!seed.mature || !player.grounded)return true
    if(seed.supports(player))return this.explain('Step off the leaf first.')
    if(seed.linked && !this.geared){
      if(!this.circuit){
        if(this.friend.stationed && !this.friend.carries)return false
        return this.explain('Stay on the wing ring to feed both pots.')
      }
    }else if(light.mode!=='held')return false
    seed.next()
    if(light.mode==='held')light.take(player)
    this.noticeTime=0
    this.run.sound('grow')
    return true
  }
  update(dt:number){
    const {player:p}=this.run
    const s=this.seeds
    this.noticeTime=Math.max(0,this.noticeTime-dt)
    for(const seed of s)seed.grow(dt)
    if(!this.run.revealed && s[1].solved && s[2].form==='Vine' && s[2].mature){
      this.run.revealed=true
      this.run.sound('crystal')
    }
    if(!this.shutter && this.clear && p.x>=27.55){
      this.shutter=true
      this.run.sound('open')
    }
    if(!this.geared && this.circuit && p.grounded && s[4].solved && s[5].solved &&
        distance(p,this.latch)<1.02 && p.y===this.latch.y){
      this.geared=true
      this.run.sound('roots')
    }
    if(this.awakening || (this.geared && s[6].solved && s[7].solved && s[8].solved)){
      if(!this.awakening)this.run.sound('resolve')
      this.awakening=Math.min(8,this.awakening+dt)
    }
  }
  get warning(){return this.noticeTime?this.notice:''}
  get cue(){
    if(this.awakening)return this.finished?'Seed Tree · Awake':'The roof unfolds'
    const q=this.near()
    if(!q || q.supports(this.run.player))return ''
    return q.mature?q.form+' → '+forms[(forms.indexOf(q.form)+1)%3]:'Growing · '+q.form
  }
  get hint(){
    const s=this.seeds
    switch(this.run.stone){
      case 0:return s[0].solved?'Jump onto the vine, then up to the ledge.':'Carry the star. Tap the pot or use E beside it.'
      case 1:
        if(this.run.player.x<12)return 'Cycle the flat leaf through sprout to vine.'
        if(s[2].form==='Vine' && !this.run.flower)return 'Jump up and back for a flower. Then grow a canopy.'
        return 'Spread a canopy across the gap.'
      case 2:return this.clear?'Walk through the open shutter.':'Shrink the rear plant to clear the sunbeam.'
      case 3:
        if(this.geared)return 'Come · C to save the lifted gear.'
        if(!this.circuit)return 'Leave the light on the wing ring with Stay.'
        return 'Cross a canopy. Climb a vine. Stand on the gear.'
      default:
        if(this.finished)return 'Follow the seeds home.'
        if(this.awakening)return 'Sunlight returns to the Seed Tree.'
        if(!s[6].solved)return 'First, let the lower beam reach the tree.'
        return 'One vine up, then a canopy toward the sun.'
    }
  }
  get help(){
    if(this.run.stone===3)return 'Your friend feeds both pots from the wing ring. If called back, the plants keep their shapes. Walk back and send the light again.'
    return 'Tap a pot or press E nearby. Sprouts let light through. Jump onto a tall vine to climb. Broad leaves bridge gaps.'
  }
}
