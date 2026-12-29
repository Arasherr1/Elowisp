import { forestRadius,gateZone,type GateLatch } from './gates'
import { destinations } from '../levels/destinations'
import { canEnter } from './destinations'
import { clamp,distance,Player } from './player'
import type { SaveData } from './save'
import { tuning } from './tuning'

export const gates=destinations.map(c=>c.gate)
// Both sightlines and collision follow this outer bank. Leave the front
// walking lane clear so a player can pass an unlocked gate without entering.
export const bankEdge=(gate:{z:number})=>Math.min(-1.45,gate.z-1.28)
export const spots=[
  {id:'mushroom-a',x:-1.64,z:.81},
  {id:'mushroom-b',x:2.5,z:2.4},
  {id:'leaf-a',x:-4,z:3.6},
  {id:'leaf-b',x:4,z:3.6},
  {id:'lantern-a',x:-11.45,z:1.15},
  {id:'lantern-b',x:11.26,z:.28},
  {id:'lantern-c',x:14.25,z:2.12}
]

export const active=(data:SaveData,id:string)=>data.planted.some(p=>p.spot===id)
export const homePlayer=()=>new Player(tuning.homeSpawn)

function nearby(p:Player,data:SaveData){
  if(!p.grounded || p.y!==0 || p.z<.05)return
  if(Math.abs(p.x)>4.45 && Math.abs(p.x)<9)return
  const spot=spots.find(s=>distance(p,s)<tuning.grab)
  if(spot && (active(data,spot.id) || data.flowers.length>data.planted.length))return spot
}

export function plant(p:Player,data:SaveData,now=Date.now()) {
  const spot=nearby(p,data)
  if(!spot)return false
  if(active(data,spot.id)){
    data.planted=data.planted.filter(v=>v.spot!==spot.id)
  } else {
    const flower=data.flowers.find(f=>!data.planted.some(v=>v.flower===f))
    if(!flower)return false
    data.planted.push({spot:spot.id,flower})
    if(!data.awakened.includes(spot.id))data.awakened.push(spot.id)
  }
  data.plantedAt=Math.max(now,(data.plantedAt??0)+1)
  return true
}

export const trail=(x:number)=>1.52+.42*Math.sin((x-4.55)*1.52)
export const glade=(x:number,z:number)=>((x-11.72)/4.44)**2+((z-.64)/2.66)**2

export function homeSurface(p:Player,data:SaveData) {
  if(data.flowers.length){
    const side=p.x<0?-1:1
    const path=side<0?'leaf-a':'leaf-b'
    const end=distance(p,{x:side*8,z:3.6})
    if(end<1.22 || (Math.abs(p.x)<=8 && Math.abs(p.z-3.6)<.82 && active(data,path)))return 0
    for(const s of spots.slice(0,2)){
      if(!data.awakened.includes(s.id))continue
      const near=distance(p,{x:s.x,z:-1.6})<1.12
      if(near && p.y>=tuning.ledge-.1)return tuning.ledge
    }
  }
  // Side paths curve around the older secret leaf bridges, which remain optional.
  const x=Math.abs(p.x)
  if(x>4.28 && x<=8.4 && Math.abs(p.z-trail(x))<=.78)return 0
  if(gates.some((g,i)=>i>=7 && Math.sign(g.x)===Math.sign(p.x) && x>=Math.abs(g.x)-3.5 && x<=Math.abs(g.x)+2 && p.z>=bankEdge(g) && p.z<=3.1))return 0
  if(glade(x,p.z)<=1)return 0
  if(p.y>.01 && (Math.abs(p.x)>4.55 || p.z<0 || p.z>4.7))return -Infinity
  if(Math.abs(p.x)>4.65 || p.z<-.1 || p.z>4.8)return -Infinity
  p.x=clamp(p.x,-4.55,4.55)
  p.z=clamp(p.z,.05,4.7)
  return 0
}

export function interaction(p:Player,data:SaveData,latch?:GateLatch){
  const spot=nearby(p,data)
  const zone=gateZone(p,gates,forestRadius)
  const crossed=latch?latch.cross(zone,p):p.grounded && p.y===0
  const gate=crossed && zone>=0 && canEnter(data,destinations[zone]) ? zone : -1
  return {hand:!!spot && active(data,spot.id),plantable:!!spot,gate}
}

export function spring(p:Player,data:SaveData){
  if(!p.grounded || p.y!==0)return false
  const spot=spots.slice(0,2).find(s=>active(data,s.id) && distance(p,s)<.57)
  if(!spot)return false
  p.jump(tuning.spring)
  return true
}

// A visit is a local reaction, independent of the saved plant/lift action.
// A wider exit radius keeps thumb jitter from replaying the arrival cue.
export class GardenVisit {
  spot?:typeof spots[number]
  age=0

  update(p:Player,data:SaveData,dt:number){
    if(data.unlockedLevel<=7){
      this.spot=undefined
      return false
    }
    if(this.spot && data.awakened.includes(this.spot.id) && distance(p,this.spot)<1.65){
      this.age+=dt
      return false
    }
    this.spot=p.grounded && p.y===0 ? spots.find(s=>data.awakened.includes(s.id) && distance(p,s)<1.25) : undefined
    this.age=0
    return !!this.spot
  }
}
