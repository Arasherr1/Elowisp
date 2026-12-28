import type { Position } from '../game/player'

export type Land=Position & {w:number,d:number,stone?:boolean,foothold?:boolean}
export type Cloud={x:number,duration:number,spawns:number[]}
export type Level={
  id:string
  number:number
  journey?:'marsh'|'dawn'|'echo'|'cliffs'|'rain'|'amber'|'moon'|'memory'|'depths'
  lands:Land[]
  buds:number[]
  stones:number[]
  checkpoints?:Position[]
  exitPoint?:Position
  puzzle?:PuzzleMap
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

// Puzzle geometry is separate from permanent land. A bridge only supports a
// player while its corresponding lantern, receiver or spirit is awake.
export type Bridge = { from:Position, to:Position, kind:'vine'|'prism'|'spirit' }
export type Mirror = Position & {direction:number}
export type Circuit = {
  mirrors:Mirror[], receiver:Position, vault?:Position
}
export type PuzzleStep = {
  socket:Position
  bridge?:Bridge
  circuit?:Circuit
  wall?:Position
  wallKind?:'ice'|'roots'
  root?:number
}
export type PuzzleMap = {
  steps:PuzzleStep[]
  springs?:Position[]
  ice?:Land[]
  waterfall?:Position
  heart?:Position
}

export function pos(x:number,z=0,y=0):Position {return {x,y,z}}
export function mirror(x:number,z:number,direction:number,y=0):Mirror {return {x,y,z,direction}}

// Keep the v1 checkpoint indices independent of world coordinates.
export function route(level:Omit<Level,'stones'|'exit'> & {checkpoints:Position[], exitPoint:Position}):Level{
  return {...level,stones:level.checkpoints.map(p=>p.x),exit:level.exitPoint.x}
}
