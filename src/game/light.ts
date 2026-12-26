import type { Input } from './input'
import { clamp, distance, type Player, type Point, type Position } from './player'
import { tuning as t } from './tuning'

type Controls = ReturnType<Input['read']>
type Landing = (target:Position) => Position | null
type LightEvent = 'place' | 'pickup' | 'throw' | 'land'
type Mode = 'held' | 'ground' | 'flight' | 'lost' | 'stolen'

function held(p:Player):Position {
  return {x:p.x, y:p.y + 1.49, z:p.z}
}

// Sample the same parabola for the dotted guide and the moving light.
function arc(a:Position, b:Position, u:number):Position {
  return {
    x:a.x + (b.x - a.x)*u,
    y:a.y + (b.y - a.y)*u + 4*t.jumpHeight*u*(1-u),
    z:a.z + (b.z - a.z)*u
  }
}

export class Light {
  mode:Mode = 'ground'
  charge = 0
  power = 0
  recalling = 0
  private recalled = false
  get finishingRecall(){ return this.recalled || this.recalling>0 }
  valid = false
  assisted = false
  path:Position[] = []
  pos:Position
  private start:Position
  private end:Position
  private elapsed = 0
  private destination:Position|null = null

  constructor(spawn:Position) {
    this.pos = this.start = this.end = {...spawn}
  }

  get landing(){return this.mode==='flight'?this.end:this.path.at(-1)}

  private cancel() {
    this.assisted = false
    this.charge = 0
    this.path.length = 0
  }

  take(p:Player) {
    this.cancel()
    this.recalling=0
    this.recalled=false
    this.mode = 'held'
    this.pos = held(p)
  }

  drop(p:Player) {
    this.cancel()
    this.mode = 'ground'
    this.pos = {x:p.x, y:p.y, z:p.z}
  }

  private landAt(target:Position, land:Landing) {
    const floor = land(target)
    this.pos = floor ? {...floor} : target
    this.mode = floor ? 'ground' : 'lost'
    this.elapsed = 0
    return !!floor
  }

  update(dt:number,p:Player,input:Controls,wind:number,land:Landing,
    assist?:(power:number,direct:boolean)=>Position|undefined, canRecall=true):LightEvent | undefined {
    // Keep holding after recall without immediately rethrowing or dropping.
    if(this.recalled){
      if(!input.light)this.recalled=false
      if(this.mode==='held'){
        this.pos=held(p)
        return
      }
    }
    if (this.mode === 'ground' && canRecall && input.light && distance(p,this.pos)>t.grab) {
      this.recalling=Math.min(1,this.recalling + dt/t.recallHold)
      if (this.recalling>=1-1e-8) {
        this.take(p)
        this.recalled=true
        return 'pickup'
      }
    } else this.recalling=0
    if (this.mode === 'lost') {
      this.elapsed += dt
      if (this.elapsed >= t.recall) {
        this.take(p)
        return 'pickup'
      }
      return
    }
    if (this.mode === 'flight') {
      this.elapsed += dt
      if (this.elapsed >= t.flight) {
        if (this.landAt(this.end,()=>this.destination)) return 'land'
      } else this.pos = arc(this.start,this.end,this.elapsed/t.flight)
      return
    }
    if (this.mode !== 'held') {
      this.cancel()
      if (this.mode === 'ground' && input.release && distance(p,this.pos) <= t.grab) {
        this.take(p)
        return 'pickup'
      }
      return
    }

    this.pos = held(p)
    // A tap on a reachable socket is a single aimed throw, never a drop.
    const direct=input.tap && !input.light && !input.release
    const tapped=direct ? assist?.(0,true) : undefined
    if (!tapped && !input.release && !input.light) {
      this.cancel()
      return
    }
    if (input.light) this.charge += dt
    if (!tapped && this.charge <= t.hold) {
      if (input.release) {
        this.cancel()
        this.landAt({x:p.x, y:p.y, z:p.z},land)
        return 'place'
      }
      return
    }

    const power = clamp((this.charge - t.hold)/t.charge,0,1)
    this.power=power
    const range = t.rangeMin + power*(t.rangeMax - t.rangeMin)
    const aim:Point = input.aimX || input.aimZ ? {x:input.aimX,z:input.aimZ} : p.facing
    const target = {x:p.x + aim.x*range + wind, y:p.y, z:p.z + aim.z*range}
    this.start = this.pos
    const socket=tapped ?? assist?.(power,false)
    this.destination=land(socket ?? target)
    this.assisted=!!socket && !!this.destination
    this.valid=!!this.destination
    this.end = {...(this.destination ?? target)}
    if (input.release || tapped) {
      this.cancel()
      this.mode = 'flight'
      this.elapsed = 0
      return 'throw'
    }
    const dots = 16
    for (let i = 0; i < dots; i++) this.path[i] = arc(this.start,this.end,(i+1)/dots)
  }
}

export class Bud {
  openness = 0
  blinking = false
  private remaining = 0
  constructor(public x:number, public z=0, public y=0) {}

  get active() { return this.openness === 1 }

  update(dt:number, light:Light):'open' | 'close' | undefined {
    if (light.mode === 'ground' && distance(light.pos,this) <= t.radius) {
      this.remaining = t.close
      this.blinking = false
      const opening = this.openness === 0
      this.openness = Math.min(1,this.openness + dt/t.open)
      if (opening) return 'open'
    } else if (this.remaining > 0) {
      this.remaining = this.remaining > dt + 1e-9 ? this.remaining - dt : 0
      this.blinking = this.remaining > 0 && this.remaining <= t.blink + 1e-9
      if (this.remaining === 0) {
        this.openness = 0
        return 'close'
      }
    }
  }
}
