import { Optics,project,type Ray } from './optics'
import { distance,type Position } from './player'
import { mirror,pos } from '../levels/types'
import { Ram } from './ram'

export class Echo extends Optics {
  readonly posts=[pos(2,1.44),pos(2,-1.38),pos(9.55,-1.58),pos(30,-1.91)]
  readonly mirrors=[mirror(4.4,-1.38,0),mirror(12,1.48,3),mirror(14.4,-1.58,0)]
  readonly receivers=[pos(4.4,1.24),pos(13.57,1.48),pos(14.4,-.41),pos(32.6)]
  readonly splitter=pos(12,-1.58)
  readonly heavy=pos(28.5)
  readonly track=pos(31.2)
  readonly doors=[6.58,21.31,33.85]
  passed=[false,false,false]
  ram=new Ram(pos(24.9))
  private pushing=false
  private retreat=false
  get aligned(){return this.heavy.x===30}
  // Keep both rays alive until the far door has latched.
  get tether(){return this.run.stone===1?13.6:10}
  get finished(){return this.passed[2]}
  get source(){return this.friend.stationed && this.friend.carries?this.friend.post:undefined}
  get split(){return this.source===this.posts[2]}
  get bridge(){return this.retreat || this.passed[1] || (this.split && this.mirrors[1].direction===0)}
  get open(){
    return [this.passed[0] || (this.source===this.posts[1] && this.mirrors[0].direction===1),
      this.passed[1] || (this.split && this.mirrors[2].direction===1),
      this.finished || (this.aligned && this.source===this.posts[3])]
  }
  get turning(){return this.run.stone===0?[this.mirrors[0]]:this.run.stone===1?this.mirrors.slice(1):[]}
  get choices(){
    const [front,back,split,ram]=this.posts
    if(!this.run.stone)return this.run.player.z<-.5?[back,front]:[front,back]
    return this.run.stone===1?[split]:[ram]
  }

  get rays():Ray[]{
    const q=this.source
    if(!q)return []
    const [first,left,right]=this.mirrors
    if(q===this.posts[0])return [{a:q,b:pos(3.85,q.z)}]
    if(q===this.posts[1])return [{a:q,b:first},{a:first,b:project(first,2.62)}]
    if(this.split)return [{a:q,b:this.splitter},{a:this.splitter,b:left},{a:this.splitter,b:right},
      {a:left,b:left.direction===1?this.run.level.secret:left.direction===0?this.receivers[1]:project(left,2.4)},
      {a:right,b:right.direction===1?this.receivers[2]:project(right,2.05)}]
    const rays=[{a:q,b:pos(30,this.aligned?0:1.94)}]
    if(this.aligned)rays.push({a:this.heavy,b:this.receivers[3]})
    return rays
  }
  reset(stone:number){
    this.passed=this.doors.map((_,i)=>i<stone)
    this.mirrors.forEach((m,i)=>m.direction=i===1?3:0)
    this.heavy.x=28.5
    this.pushing=this.retreat=false
    this.ram=new Ram(pos(24.9))
  }
  floor(q:Position){return this.bridge && q.x>=15 && q.x<=20.51 && Math.abs(q.z)<1.06?0:-Infinity}
  block(){
    const p=this.run.player
    const open=this.open
    for(const [i,x] of this.doors.entries()){
      if(!open[i] && p.x>x-.49 && p.x<x+.54)p.x=x-.49
    }
  }
  update(dt:number){
    const {player:p}=this.run
    // A one-branch solve can reach the locked door. Keep a way back to
    // the controls if the player calls the source from the far bank.
    if(!this.passed[1] && p.grounded && p.x>=20.35)this.retreat=true
    if(p.x<=15.15)this.retreat=false
    const open=this.open
    for(const [i,x] of this.doors.entries()){
      if(!this.passed[i] && open[i] && p.x>x+.29){
        this.passed[i]=true
        this.run.sound('open')
      }
    }
    if(!this.run.revealed && this.split && this.mirrors[1].direction===1){
      this.run.revealed=true
      this.run.sound('crystal')
    }
    if(this.run.stone!==2)return
    const {ram}=this
    if(this.source===this.posts[3] && !this.aligned && ram.phase==='idle' && p.grounded && p.x>30.36 && p.x<32.46){
      ram.chargeAt(pos(p.x,p.z))
      this.run.sound('close')
    }
    if(ram.update(dt,p))this.run.sound('hurt')
    if(ram.phase==='charge' && distance(ram,this.heavy)<.54)this.pushing=true
    if(this.pushing){
      this.heavy.x=Math.min(30,Math.max(this.heavy.x,ram.x+.49))
      if(this.aligned){this.run.sound('crystal');this.pushing=false}
    }
    if(ram.phase==='return')this.pushing=false
  }
  get warning(){return this.ram.threatening?'Step out of the ram’s path':''}
  get cameraTarget(){
    if(this.ram.threatening)return this.ram.x
    if(this.run.stone===2 && this.run.player.x<25)return 30.22
    if(this.run.stone===1 && this.run.player.x<12)return 14.56
  }
  get hint(){
    const i=this.run.stone
    if(this.passed[i])return 'Come · C  —  meet beyond the door.'
    if(i===0){
      if(!this.source)return 'Choose a ring in line with the mirror.'
      if(this.source===this.posts[0])return 'Come, then try the rear ring.'
      return this.open[0]?'Follow the beam through the door.':'Tap the mirror or turn it nearby with E.'
    }
    if(i===1){
      if(this.retreat && !this.open[1])return 'Return across the bridge to turn the far mirror.'
      if(!this.split)return 'Stay to send two beams from the prism.'
      if(this.open[1] && this.bridge)return 'Keep both stars lit and cross.'
      return 'Turn both arrows toward the stars.'
    }
    if(this.source!==this.posts[3])return 'Stay behind the charge lane.'
    return this.aligned?'Follow the beam to the gate.':'Stand in the hoof ring beyond the heavy mirror.'
  }
  get help(){
    if(!this.run.stone)return 'Walk toward the back ring and press Stay. Turn the crystal to face the star.'
    if(this.run.stone===1)return 'Point the near arrow right and the far arrow toward you. Look for one more star in the water.'
    return 'Leave the light on the back ring. Stand on the track to line up the ram, then move aside.'
  }
}
