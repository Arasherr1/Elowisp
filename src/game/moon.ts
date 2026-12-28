import { Journey } from './journey'
import type { Controls } from './run'
import type { TapDistance } from './aim'
import { distance,type Position } from './player'
import { pos } from '../levels/types'
import { balcony,projections } from '../levels/meadow-14'

const fade=1.35

function surface(index:number,q:Position){
  const {half,path}=projections[index]
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    if(q.x<a.x || q.x>b.x)continue
    const t=(q.x-a.x)/(b.x-a.x)
    if(Math.abs(q.z-a.z-(b.z-a.z)*t)<=half)return a.y+(b.y-a.y)*t
  }
  return -Infinity
}

// A shadow belongs to a marked receiver. Its light source, alignment and
// occupied grace period are independent of the camera and the shadow art.
export class Moon extends Journey {
  readonly posts=[
    pos(2.68,-1.14), pos(13.61,1.52), pos(26.6,-1.79),
    pos(34.45,.62,1.46),pos(42.35,-1.98,2.62),pos(50.1,-1.66,1.1),
    pos(13.61,-1.59),pos(26.6,1.64)
  ]
  readonly dials=[
    {at:pos(25.3,-.42),target:1,angle:0},
    {at:pos(32.26,-2.08,.8),target:2,angle:0},
    {at:pos(51.46,-.89,1.1),target:0,angle:1}
  ]
  readonly seal=pos(52.16,1.23,1.1)
  readonly shadows=projections.map(()=>({live:false,locked:false,age:0,grace:0}))
  private front=[this.posts[1],this.posts[balcony]]
  private rear=[this.posts[balcony],this.posts[1]]
  private high=[this.posts[2],this.posts[7]]
  private low=[this.posts[7],this.posts[2]]
  private single=this.posts.map(q=>[q])
  private none:Position[]=[]
  reached=0
  lightTime=0
  ascent=0

  get finished(){return this.reached===5}
  canCheckpoint(index:number){return index<=this.reached}

  reset(stone:number){
    this.reached=stone
    this.ascent=this.finished?5:0
    this.lightTime=0
    this.shadows.forEach((s,i)=>{
      s.locked=s.live=i<stone || i===5 && this.finished
      s.age=s.locked?1:0
      s.grace=0
    })
    this.dials.forEach((d,i)=>d.angle=stone>i+2?d.target:i===2?1:0)
  }

  get choices(){
    const {x,z}=this.run.player
    // Even after a later stone, walking back can light the lunar balcony.
    if(x>9 && x<21)return z<-.55?this.rear:this.front
    if(this.finished)return this.none
    if(this.reached===2)return z>.57?this.low:this.high
    return this.single[this.reached===4 && this.shadows[4].locked?5:this.reached]
  }

  private get dial(){
    if(this.reached===2)return this.dials[0]
    if(this.reached===3)return this.dials[1]
    if(this.shadows[4].locked && !this.finished)return this.dials[2]
  }

  get hand(){return !!this.dial && distance(this.run.player,this.dial.at)<1.53}
  interact(input:Controls,tap?:TapDistance){
    const dial=this.dial
    if(!dial || (!input.release && !tap))return false
    const hit=tap && Math.min(tap(dial.at),tap({...dial.at,y:dial.at.y+.84}))<=25
    if(!hit && !(this.hand && input.release))return false
    if(this.run.light.mode==='held')this.run.light.take(this.run.player)
    dial.angle=(dial.angle+1)%3
    this.run.sound(dial.angle===dial.target?'align':'crystal')
    return true
  }

  floor(q:Position){
    let y=-Infinity
    for(let i=0;i<this.shadows.length;i++){
      if(this.shadows[i].live)y=Math.max(y,surface(i,q))
    }
    return y
  }

  private powered(i:number){
    if(i===5 || !this.friend.powers(this.posts[i]))return false
    if(i===2 || i===3){
      const d=this.dials[i-2]
      return d.angle===d.target
    }
    return true
  }

  private project(i:number,dt:number){
    const s=this.shadows[i]
    if(s.locked)return
    if(this.powered(i)){
      if(!s.live)this.run.sound('align')
      s.live=true
      s.grace=0
    }else if(s.live){
      if(!s.grace){
        this.run.sound('dissolve')
        s.grace=fade
      }
      // A foot or jump above the path holds the last sliver indefinitely.
      const occupied=!this.run.player.grounded || Number.isFinite(surface(i,this.run.player))
      s.grace=Math.max(occupied?.18:0,s.grace-dt)
      if(!s.grace)s.live=false
    }
    s.age=s.live?Math.min(1,s.age+dt*2):0
  }

  private lock(i:number){
    const s=this.shadows[i]
    s.locked=s.live=true
    s.grace=0
    this.friend.come()
    this.run.sound('open')
  }

  update(dt:number){
    const {player:p}=this.run
    const secret=this.shadows[balcony]
    for(let i=0;i<this.shadows.length;i++)this.project(i,dt)
    if(secret.live){
      this.run.revealed=true
      if(!secret.locked && p.grounded && distance(p,this.run.level.flower)<1.42)this.lock(balcony)
    }
    if(this.finished){
      this.ascent=Math.min(5,this.ascent+dt)
      return
    }
    const i=this.reached
    const s=this.shadows[i]
    const end=projections[i].path.at(-1)!
    if(!s.locked && s.live && p.grounded && p.x>=end.x-.12 && Math.abs(p.y-end.y)<.1){
      this.lock(i)
      if(i<4)this.reached++
    }
    if(!this.shadows[4].locked)return
    const d=this.dials[2]
    const together=this.friend.powers(this.posts[5]) && d.angle===d.target &&
      p.grounded && distance(p,this.seal)<.94
    this.lightTime=together?Math.min(1,this.lightTime+dt):0
    if(this.lightTime===1){
      this.lock(5)
      this.reached=5
      this.run.sound('resolve')
    }
  }

  get warning(){
    return this.shadows.some(s=>s.grace>0)?'Shadow fading · walk to shore':''
  }
  get cue(){
    if(this.finished)return this.ascent<4?'Follow the moths':''
    const d=this.dial
    if(d)return ['Horizon','Rising','Setting'][d.angle]+(d.angle===d.target?' ✓':'')
    return ''
  }
  get cameraTarget(){
    if(this.finished && this.ascent<4)return 51.85
    if(this.dial && distance(this.dial.at,this.run.player)<6)return this.dial.at.x+2.3
    if(this.reached===1 && this.run.player.x>10 && this.run.player.x<16)return 17.9
  }
  get hint(){
    if(this.friend.stationed && !this.friend.carries)return 'Use Come to bring your friend back.'
    if(this.run.player.x>9 && this.run.player.x<21 && this.reached>1){
      if(this.run.flower)return 'Return along the silver path.  →'
      return this.shadows[balcony].live?'Take the far shadow to the flower.':'Use Stay at the back wing for the balcony.'
    }
    if(this.finished)return 'The moths know the way home.  →'
    if(this.friend.powers(this.posts[balcony]))return 'Take the far shadow to the flower.'
    if(this.shadows[4].locked){
      if(!this.friend.powers(this.posts[5]))return 'Stay on the lantern perch.'
      if(this.dials[2].angle!==0)return 'Turn the dial to Horizon.'
      return 'Stand in the silver sun below the lantern.'
    }
    if(this.shadows[this.reached].live)return 'Walk between the silver edges.  →'
    if(this.reached===0)return 'Stay at the wing to cast a path.'
    if(this.reached===1)return 'Near wing for the crossing. Far wing for a secret.'
    if(this.reached===4)return 'Send the light up the tower.'
    if(this.friend.powers(this.posts[7]))return 'Come, then Stay on the far wing.'
    if(this.dial && this.dial.angle!==this.dial.target){
      return this.reached===2?'Turn the dial to Rising.':'Turn the dial to Setting.'
    }
    return this.reached===2?'Stay at the far wing.':'Light the lower wing.  →'
  }
  get help(){
    if(this.finished)return this.hint
    if(this.reached===0)return 'Press Stay to give your friend the light. Follow the dark path. It holds under your feet even if you call.'
    if(this.reached===1)return 'Tap a wing or move toward it and press Stay. The near wing leads around the crescent. Call to switch wings.'
    if(this.reached===2)return 'Tap the dial or use the hand until the pointer rises. Send the star to the back wing to climb.'
    if(this.reached===3)return 'Turn the island dial twice. Match the falling arrow and send the star to the next wing.'
    return 'Cross from the tower. Use Stay again by the lantern, turn the pointer level and stand in the silver sun.'
  }
}
