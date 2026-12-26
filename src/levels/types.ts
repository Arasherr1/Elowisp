import type { Position } from '../game/player'

export type Land=Position & {w:number,d:number,stone?:boolean,foothold?:boolean}
export type Cloud={x:number,duration:number,spawns:number[]}
export type Level={
  id:string
  number:number
  lands:Land[]
  buds:number[]
  stones:number[]
  clouds:Cloud[]
  exit:number
  secret:Position
  flower:Position
  summit?:{ramp:number,arenaStart:number}
  weather?:{tail:number,head:number,secretFrom:number,thief:number}
  ferry?:{start:number,end:number,z:number}
}

export function bank(left:number,right:number,d=4,y=0,z=0):Land {
  return {x:(left+right)/2,y,z,w:right-left,d}
}

export function target(x:number,z=0,w=1.6):Land {
  return {x,y:0,z,w,d:w,stone:true}
}
