import {Journey} from './journey'
import {distance,type Position} from './player'
import {fragments,scripts,spans,type Script} from '../levels/meadow-15'
import {pos} from '../levels/types'
import type {Controls} from './run'
import type {TapDistance} from './aim'

// Only a desk and its allowed node IDs survive a lap. Echoes have no
// Player, collision shape, reward methods or access to ordinary receivers.
export class Recording {
  mode:'idle'|'writing'|'playing'='idle'
  readonly route:number[]=[]
  readonly ghost=pos(0)
  leg=0
  elapsed=0
  received=false
  constructor(readonly station:Script){}
  clear(){
    this.mode='idle'
    this.route.length=0
    this.leg=this.elapsed=0
    this.received=false
  }
  start(){
    this.clear()
    this.mode='writing'
    this.route.push(0)
  }
  accepts(id:number){
    return this.mode==='writing' && this.station.paths.some(path=>
      path[this.route.length]===id && this.route.every((n,i)=>path[i]===n))
  }
  visit(id:number){
    if(!this.accepts(id))return false
    this.route.push(id)
    return true
  }
  get ready(){
    return this.mode==='writing' && this.station.paths.some(path=>
      path.length===this.route.length && this.route.every((n,i)=>path[i]===n))
  }
  confirm(){
    if(!this.ready)return false
    this.mode='playing'
    Object.assign(this.ghost,this.station.nodes[0])
    return true
  }
  advance(dt:number){
    if(this.mode!=='playing')return false
    const nodes=this.station.nodes
    const a=nodes[this.route[this.leg]],b=nodes[this.route[(this.leg+1)%this.route.length]]
    const duration=distance(a,b)/3.15
    this.elapsed+=dt
    const t=Math.min(1,this.elapsed/duration)
    this.ghost.x=a.x+(b.x-a.x)*t
    this.ghost.z=a.z+(b.z-a.z)*t
    const arrives=t===1 && this.leg===this.route.length-2 && !this.received
    if(this.elapsed>=duration+.48){
      this.elapsed-=duration+.48
      this.leg=(this.leg+1)%this.route.length
    }
    if(arrives)this.received=true
    return arrives
  }
}

const names=['Rain','Seed','Moon']
const target=[1,2,1]
const finaleTime=5.6
export class Memory extends Journey {
  readonly posts=[pos(53.7,-1.45)]
  readonly desks=scripts.map(s=>new Recording(s))
  readonly forms=[0,0,0]
  readonly bridges=spans.map(()=>false)
  active?:Recording
  balcony=false
  phase=0
  private next=0
  private secured=false
  private retreat=0

  get finished(){return this.sunrise>=1}
  get choices(){return this.bridges[5]?[]:this.posts}
  get finale(){return this.secured && !this.finished}
  canCheckpoint(i:number){
    return i<=this.next && Math.abs(this.run.player.z)<=2.61
  }
  reset(stone:number){
    this.next=stone
    this.secured=stone>=6
    this.phase=this.secured?finaleTime:0
    this.sunrise=this.secured?1:0
    this.retreat=0
    for(const desk of this.desks)desk.clear()
    this.active=undefined
    this.balcony=false
    this.bridges.forEach((_,i)=>this.bridges[i]=i<stone || this.secured)
    for(let i=0;i<3;i++)this.forms[i]=stone>i+2?target[i]:0
  }
  private near(q:Position){const p=this.run.player;return p.grounded && Math.abs(p.y-q.y)<.2 && distance(p,q)<.95}
  private get desk(){return this.desks.find(d=>this.near(d.station.nodes[0]))}
  private get fragment(){return fragments.findIndex((p,i)=>!this.bridges[i+2] && this.near(p))}
  private get confirming(){
    const a=this.active
    return !!a?.ready && this.near(a.station.nodes[a.route.at(-1)!])
  }
  get hand(){
    return this.finale || this.run.light.mode==='held' && !!(this.desk||this.confirming||this.fragment>=0)
  }
  interact(input:Controls,tap?:TapDistance){
    if(this.finale){
      if(input.release || input.jump || tap)this.phase=finaleTime
      return true
    }
    if(!this.hand || (!tap && !input.release))return false
    const current=this.active
    const desk=this.desk
    const i=this.fragment
    const q=desk?.station.nodes[0]??fragments[i]??current?.station.nodes[current.route.at(-1)!]
    if(!q || (tap && !input.release && tap(q)>44))return false
    this.run.light.take(this.run.player)
    if(desk){
      const stop=desk===current
      current?.clear()
      this.active=stop?undefined:desk
      if(!stop)desk.start()
      this.run.sound(stop?'close':'record')
    }else if(i>=0){
      this.forms[i]=(this.forms[i]+1)%3
      this.run.sound((['route','grow','align'] as const)[i])
      if(this.forms[i]===target[i]){
        this.bridges[i+2]=true
        this.run.sound('open')
      }
    }else if(this.confirming && current?.confirm())this.run.sound('record')
    return true
  }

  floor(p:Position){
    if(p.y<-.1)return -Infinity
    if(this.balcony && Math.abs(p.x-17.4)<=1 && p.z>=2.7 && p.z<=6.5)return 0
    for(let i=0;i<spans.length;i++){
      if(!this.bridges[i])continue
      const [l,r]=spans[i]
      if(p.x>=l && p.x<=r && Math.abs(p.z)<=1.05)return 0
    }
    return -Infinity
  }
  motion(_dt:number,input:Controls){
    return this.finale?{...input,x:0,z:0,jump:false}:input
  }
  update(dt:number){
    const a=this.active,p=this.run.player
    if(a?.mode==='writing'){
      const node=a.station.nodes.findIndex(q=>this.near(q))
      if(node>=0 && a.visit(node))this.run.sound('recallNote')
    }
    if(a?.advance(dt)){
      if(a.station===scripts[1] && a.route.at(-1)===4){
        this.balcony=this.run.revealed=true
      }else if(a.station.stone<5)this.bridges[a.station.stone]=true
      this.run.sound('open')
    }
    // Only the final receiver needs a second input. The sanctuary itself
    // holds the bridge once reached, including during return visits.
    if(!this.secured){
      const power=!!this.desks[2].received && this.friend.powers(this.posts[0])
      if(power){
        this.bridges[5]=true
        this.retreat=0
      }else if(this.bridges[5]){
        if(!this.retreat)this.run.sound('dissolve')
        this.retreat+=dt
        if(this.retreat>=1.25 && p.x<=54.49){
          this.bridges[5]=false
          this.retreat=0
        }
      }
      if(this.bridges[5] && p.grounded && p.x>=59.27){
        this.secured=true
        this.retreat=0
        this.friend.come()
        this.run.sound('resolve')
      }
    }
    if(this.finale){
      this.phase=Math.min(finaleTime,this.phase+dt)
      this.sunrise=this.phase/finaleTime
      if(this.finished){
        this.bridges[6]=true
        a?.clear()
        this.active=undefined
      }
    }
    while(this.next<5 && this.bridges[this.next])this.next++
    if(this.finished)this.next=6
  }
  get warning(){return this.retreat?'The shadow is fading · Reach a shore':''}
  // A premature Stay leaves the shell or confirmation pearl without the
  // star. Ask for it back before showing an unavailable record action.
  private get needsStar(){
    return this.friend.carries && !this.desks[2].received && !!(this.desk || this.confirming)
  }
  get cue(){
    if(this.needsStar)return 'Come · Return the light'
    if(this.finale)return 'First dawn · Tap to skip'
    if(this.desk)return this.active===this.desk?this.active.mode==='writing'?'Cancel':'Erase echo':'Record'
    if(this.confirming)return 'Play echo'
    if(this.active?.mode==='writing')return 'Record · '+this.active.route.map(n=>n+1).join(' › ')
    if(this.fragment>=0)return names[this.fragment]+' · Turn'
    return ''
  }
  get hint(){
    if(this.needsStar)return 'Use Come to bring the light back for recording.'
    if(this.friend.stationed && !this.friend.carries)return 'Use Come to bring your friend back.'
    if(this.desk && this.active!==this.desk)return 'Tap the hand to start a new recording.'
    if(this.finale)return 'We remember.'
    if(this.confirming)return 'Tap the hand to send your echo.'
    if(this.active?.mode==='writing')return this.active.ready?'Return to the last pearl.':'Walk through the outlined pearls.'
    if(this.desk && this.active===this.desk)return 'Tap the hand to erase. Record again here.'
    if(this.active?.mode==='playing' && !this.active.received)return 'Watch your echo reach the last pearl.'
    if(this.run.player.x<21 && this.balcony && !this.run.flower)return 'A flower waits across the near water.'
    if(this.finished)return 'Carry the first dawn home.'
    if(this.run.player.x>46 && this.desks[2].received)return this.bridges[5]?
      'Cross the moonlit path.  →':'Send your friend to the wing with Stay.'
    if(this.next>=2 && this.next<5)return ['Turn the leaf to catch the rain.','Unfold the amber branch.','Turn the moon to its reflection.'][this.next-2]
    if(this.next===1 && this.balcony)return 'Record the far route from the shell.'
    if(this.next===1)return 'The far pearls remember the way onward.'
    if(this.next===5)return this.friend.away?'Come back with the light to record.':'Record the last path, then use Stay.'
    return 'Tap the hand on the shell to record.'
  }
  get help(){return !this.needsStar && this.active?.mode==='writing'?'Finish at the last pearl or cancel at the shell.':this.hint}
}
