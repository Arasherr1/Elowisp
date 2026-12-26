import type { Circuit, Mirror, PuzzleMap, PuzzleStep } from '../levels/types'
import { pos } from '../levels/types'
import type { TapDistance } from './aim'
import { clamp,distance,type Position } from './player'
import type { Controls,Run } from './run'
import { tuning as t } from './tuning'

export const directions=[{x:1,z:0},{x:0,z:1},{x:-1,z:0},{x:0,z:-1}]
const near=(a:Position,b:Position,r:number)=>distance(a,b)<r && Math.abs(a.y-b.y)<.42

// Each facet sends a ray along one cardinal axis. The nearest intercept
// wins, including a previous mirror. A cycle ends at its first repeated node.
export function trace(source:Position,circuit:Circuit,mirrors:Mirror[]){
  const nodes=[...mirrors,circuit.receiver]
  if(circuit.vault)nodes.push(circuit.vault)
  const beam=[source]
  const visited=new Set<Position>()
  let start=source, direction=0
  for(;;){
    const d=directions[direction]
    let end:Position|undefined
    let gap=Infinity
    for(const node of nodes){
      const x=node.x-start.x,z=node.z-start.z
      const along=x*d.x+z*d.z
      if(along>.01 && Math.abs(x*d.z-z*d.x)<.01 && along<gap){
        end=node
        gap=along
      }
    }
    if(!end){
      beam.push(pos(start.x+d.x*2,start.z+d.z*2,start.y))
      break
    }
    beam.push(end)
    if(end===circuit.receiver || end===circuit.vault || visited.has(end))break
    visited.add(end)
    start=end
    direction=(end as Mirror).direction
  }
  return {beam,hit:beam.at(-1)===circuit.receiver && visited.size===mirrors.length,
    vault:beam.at(-1)===circuit.vault}
}

export class Relay {
  mirrors:Mirror[]=[]
  beam:Position[]=[]
  solved=false
  lit=false
  growth=0
  warmth=0
  remaining=0
  private charged=false

  constructor(public spec:PuzzleStep){
    this.restore(false)
  }

  get warning(){
    return this.remaining>0 && this.remaining<t.warning
  }

  // The last roots part only when the entire bridge can carry the player.
  get passable(){
    return this.solved || (this.spec.wallKind==='roots' ? this.growth===1 : this.warmth===1)
  }

  get phase(){
    if(this.passable)return this.warning?'warning':'open'
    if(this.warmth===1)return 'opening'
    if(this.lit)return 'activation'
    return this.warmth>0 || this.growth>0?'closing':'dormant'
  }

  restore(cleared:boolean){
    this.mirrors=this.spec.circuit?.mirrors.map(m=>({...m}))??[]
    this.lit=this.charged=false
    this.beam=[]
    this.remaining=0
    this.solved=cleared
    this.warmth=this.growth=cleared?1:0
  }

  update(dt:number,run:Run,waterfall=false){
    const {circuit,wall,wallKind,bridge,socket}=this.spec
    const {light,player}=run
    const enabled=!this.spec.root || run.stone>=this.spec.root-1
    const lit=enabled && light.mode==='ground' && near(light.pos,socket,t.socketRadius)
    const placed=lit && !this.lit
    this.lit=lit
    const wasOpen=this.growth===1
    if(circuit){
      if(lit){
        const result=trace(socket,circuit,this.mirrors)
        this.beam=result.beam
        if(result.hit)this.solved=true
        if(result.vault)run.revealed=true
      }else if(this.beam.length)this.beam=[]
    }
    if(bridge?.kind==='spirit' && lit)this.solved=true
    if(wall && !this.solved){
      if(lit){
        this.warmth=Math.min(1,this.warmth+dt/t.defrost)
        if(this.warmth===1 && !this.charged){
          run.sound(wallKind==='roots'?'roots':'melt')
          this.charged=true
          if(waterfall)run.revealed=true
        }
        this.remaining=t.refreeze
      }else{
        // A recall during the crossing must leave the floor intact in either
        // direction. Include the strip between the roots and the bridge.
        const clear=waterfall ? player.z>wall.z+.66 :
          wallKind==='roots' && bridge ? player.x<wall.x-.64 || player.x>bridge.to.x+.64 :
          Math.abs(player.x-wall.x)>.64
        if(wallKind==='roots' && this.warmth<1)this.remaining=0
        if(clear)this.remaining=Math.max(0,this.remaining-dt)
        if(!this.remaining){
          this.warmth=Math.max(0,this.warmth-dt/t.defrost)
          this.charged=false
        }
      }
    }else if(bridge?.kind==='vine' && !this.solved){
      if(placed)this.remaining=t.vineTime
      if(!lit)this.remaining=Math.min(this.remaining,t.afterglow)
      this.remaining=Math.max(0,this.remaining-dt)
    }
    const active=this.solved || (wall ? this.warmth===1 : this.remaining>0)
    this.growth=clamp(this.growth+(active?1:-1)*dt/t.grow,0,1)
    if(bridge && wasOpen!==(this.growth===1))run.sound(wasOpen?'close':'open')
  }

  floor(p:Position){
    const b=this.spec.bridge
    if(!b || this.growth<1)return -Infinity
    const u=(p.x-b.from.x)/(b.to.x-b.from.x)
    if(u<0 || u>1 || Math.abs(p.z-b.from.z-u*(b.to.z-b.from.z))>t.bridgeWidth/2)return -Infinity
    const y=b.from.y+u*(b.to.y-b.from.y)
    return y<=p.y+.1?y:-Infinity
  }
}

export class Puzzle {
  relays:Relay[]
  waterfall?:Relay
  heart=0
  private speed={x:0,z:0}
  private previous=pos(0)
  private arcHeight=0
  constructor(private run:Run,public map:PuzzleMap){
    this.relays=map.steps.map(s=>new Relay(s))
    if(map.waterfall){
      const w=map.waterfall
      this.waterfall=new Relay({wall:w,socket:pos(w.x,w.z+1.15,w.y)})
      this.relays.push(this.waterfall)
    }
  }

  get roots(){return this.map.heart?this.run.stone:0}
  get cameraY(){return this.arcHeight}

  get targets(){
    const points:Position[]=[]
    const {player,stone}=this.run
    for(const s of this.map.springs??[])if(s.z>=-1 || !this.run.flower)points.push(s)
    for(const relay of this.relays){
      const {root,socket}=relay.spec
      if(root && root>stone+1)continue
      if(relay.solved && socket.x<player.x && !relay.spec.circuit?.vault)continue
      points.push(socket)
    }
    if(this.map.heart && this.roots===3)points.push(this.map.heart)
    return points
  }

  get nearby(){
    const p=this.run.player
    if(!p.grounded || this.run.canPick)return
    for(const r of this.relays)
      for(const m of r.mirrors)if(near(p,m,t.prismReach))return m
  }

  get canInteract(){return !!this.nearby}

  get passageHint(){
    const active=this.relays.find(r=>r.lit)
    if(!active)return ''
    const {wall,wallKind,bridge}=active.spec
    if(wall && !active.passable){
      if(wallKind!=='roots')return 'Wait for the ice to melt.'
      return active.phase==='activation'?'Let the light reach the roots.':'Wait for the roots to part.'
    }
    if(bridge && active.growth===1 && this.run.player.x<bridge.to.x)return 'Cross the glowing path  →'
    return ''
  }

  get hint(){
    const {player:p,light}=this.run
    const passage=this.passageHint
    if(passage)return passage
    if(light.mode==='ground' && this.relays.some(r=>r.lit && r.spec.circuit && !r.solved) && !this.canInteract)
      return 'Follow the beam. Turn each crystal toward the receiver.'
    if(this.run.canPick)return 'Tap the star to pick up your light.'
    if(this.canInteract)return 'Tap the crystal or the star to turn it.'
    if(this.map.heart && this.roots===3)return 'Return your light to the heart of the tree.'
    if(light.mode==='ground') {
      if(this.map.springs?.some(s=>near(s,light.pos,t.socketRadius)))return 'Step onto the glowing mushroom.'
      return 'Hold the star to call your light back.'
    }
    // When pressed against the roots, the ring is just behind the player.
    const root=this.relays.find(r=>r.spec.wallKind==='roots' && r.spec.root===this.roots+1)
    if(root?.phase==='opening')return 'Wait for the roots to part.'
    if(root?.phase==='warning')return 'The roots are closing. Light the ring again.'
    if(root?.passable && root.spec.bridge)
      return p.x<root.spec.bridge.to.x?'Cross the glowing path  →':'Carry the light to the next stone.'
    const next=this.targets.filter(q=>q.x>=p.x-.6).sort((a,b)=>a.x-b.x)[0]
    const relay=root ?? this.relays.find(r=>r.spec.socket===next)
    if(relay?.spec.wallKind==='roots')return 'Light the gold ring to wake the roots.'
    if(this.map.springs?.includes(next))return 'Light the mushroom, then steer as you spring up.'
    if(relay?.spec.wall)return 'Leave the light by the ice to melt a passage.'
    if(relay?.spec.circuit)return 'Set the light on the gold ring to power the beam.'
    if(relay?.spec.bridge?.kind==='spirit')return 'Wake the sleeping spirit with your light.'
    if(relay?.spec.bridge)return 'Light the ring. Cross the roots before they fade.'
    return 'Carry the light to the gate.'
  }

  // Match a live checkpoint to the same cleared state as a restored save.
  confirmRoot(stone:number){
    for(const r of this.relays){
      if(r.spec.root===stone && !r.solved)r.restore(true)
    }
  }

  restore(spawn:Position){
    this.speed={x:0,z:0}
    this.arcHeight=spawn.y
    this.heart=0
    for(const r of this.relays){
      const end=r.spec.bridge?.to.x ?? r.spec.wall!.x
      r.restore(r!==this.waterfall && spawn.x>end)
    }
  }

  floor(p:Position){
    let y=-Infinity
    for(const r of this.relays)y=Math.max(y,r.floor(p))
    return y
  }

  // Camera taps and a short press by a mirror use precisely the same rotation.
  interact(input:Controls,tap?:TapDistance){
    const mirror=this.nearby
    if(!mirror)return false
    const touch=input.tap && tap && tap(pos(mirror.x,mirror.z,mirror.y+.57))<t.mirrorTap
    if(!touch && !(input.release && this.run.light.charge<=t.hold && !this.run.light.finishingRecall))return false
    mirror.direction=(mirror.direction+1)%4
    this.run.sound('crystal')
    return true
  }

  motion(dt:number,input:Controls){
    const p=this.run.player
    this.previous=pos(p.x,p.z,p.y)
    const icy=p.grounded && this.map.ice?.some(l=>Math.abs(p.x-l.x)<l.w/2 && Math.abs(p.z-l.z)<l.d/2)
    const fraction=icy?1-Math.exp(-dt/t.slide):1
    this.speed.x+=(input.x-this.speed.x)*fraction
    this.speed.z+=(input.z-this.speed.z)*fraction
    return icy ? {...input,...this.speed} : input
  }

  block(){
    const p=this.run.player
    for(const r of this.relays){
      const w=r.spec.wall
      if(!w || r.passable)continue
      if(r===this.waterfall){
        if(Math.abs(p.x-w.x)<1.9)p.z=Math.max(w.z+.45,p.z)
      }else if(Math.abs(p.x-w.x)<.45)p.x=w.x+(this.previous.x<w.x?-.45:.45)
    }
  }

  update(dt:number){
    const {run,map}=this
    const {player:p,light,level}=run
    if(p.grounded)this.arcHeight=p.y
    for(const r of this.relays)r.update(dt,run,r===this.waterfall)
    for(const s of map.springs??[]){
      if(p.grounded && near(s,p,.73) && light.mode==='ground' && near(s,light.pos,t.socketRadius)){
        light.take(p)
        p.jump(t.capHeight)
        run.sound('spring')
      }
    }
    if(!map.waterfall && !map.steps.some(s=>s.circuit?.vault) && p.grounded && near(p,level.flower,1.35))
      run.revealed=true
    if(map.heart){
      if(this.roots===3 && light.mode==='ground' && near(light.pos,map.heart,t.socketRadius)){
        this.heart=Math.min(1,this.heart+dt/t.heartTime)
        if(this.heart===1)run.complete=true
      }else this.heart=0
    }
  }
}
