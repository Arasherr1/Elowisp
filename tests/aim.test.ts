import { expect, it } from 'vitest'
import { Run, type Controls } from '../src/game/run'
import { tuning as t } from '../src/game/tuning'
import { river } from '../src/levels/meadow-1'
import { wind } from '../src/levels/meadow-2'
import { summit } from '../src/levels/meadow-3'

const idle={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
const frames=(run:Run,n:number,keys:Partial<Controls>={})=>{
  for(let frame=0;frame<n;frame++)run.update(1/t.fps,{...idle,...keys})
}
const tap={...idle,tap:{x:250,y:370}}

it.each([[1,10.2],[2,16],[4,25.7]])('keeps the preview locked through a long hold at stone %i',(stone,x)=>{
  const r=new Run(river,stone)
  r.player.facing={x:0,z:1}
  frames(r,17,{light:true})
  const target=r.light.path.at(-1)
  expect(r.light.assisted).toBe(true)
  expect(target?.x).toBe(x)
  frames(r,80,{light:true})
  expect(r.light.path.at(-1)).toEqual(target)
  frames(r,1,{release:true})
  frames(r,40)
  expect(r.light.mode).toBe('ground')
  expect(r.light.pos.x).toBeCloseTo(x,0)
  expect(r.light.pos.z).toBe(target?.z)
})

it('keeps quick presses for placement and pickup and lets a drag override assistance',()=>{
  const r=new Run(river,1)
  frames(r,10,{light:true})
  frames(r,1,{release:true})
  expect(r.light.pos).toEqual({x:4.65,y:0,z:0})
  frames(r,1,{release:true})
  frames(r,20,{light:true,aimX:.92,aimZ:.392})
  expect(r.light.assisted).toBe(true)
  frames(r,1,{light:true,aimZ:1})
  expect(r.light.assisted).toBe(false)
  expect(r.light.path.at(-1)?.z).toBeGreaterThan(2)
  frames(r,1)
  expect(r.light.mode).toBe('held')
  expect(r.light.path).toHaveLength(0)
})

it('accepts a nearby tap only on a reachable target and flies the full arc',()=>{
  const r=new Run(river,1)
  r.update(1/60,tap,()=>52)
  expect(r.light.mode).toBe('held')
  r.update(1/60,tap,p=>p.x===16?0:99)
  expect(r.light.mode).toBe('held')
  r.update(1/60,tap,()=>25)
  frames(r,20)
  expect(r.light.mode).toBe('flight')
  expect(r.light.pos.y).toBeGreaterThan(1)
  frames(r,20)
  expect(r.light.pos.x).toBe(10.2)
})

it('keeps the wind timing, secret charge and boss lock for direct taps',()=>{
  const tail=new Run(wind,1)
  tail.time=3
  tail.update(1/60,tap,()=>1)
  expect(tail.light.mode).toBe('held')
  tail.time=1
  tail.update(1/60,tap,()=>1)
  expect(tail.light.mode).toBe('flight')
  frames(tail,40)
  expect(tail.light.pos.x).toBe(14)
  const head=new Run(wind,2)
  head.time=1
  head.update(1/60,tap,()=>1)
  expect(head.light.mode).toBe('held')
  const hidden=new Run(wind,5)
  hidden.player.z=-1.45
  hidden.time=1
  hidden.update(1/60,tap,()=>1)
  expect(hidden.light.mode).toBe('held')
  const fight=new Run(summit,3)
  frames(fight,10)
  expect(fight.light.mode).toBe('stolen')
  fight.update(1/60,tap,()=>0)
  expect(fight.light.mode).toBe('stolen')
})

it('lets the player select the side stone rather than the ferry',()=>{
  const r=new Run(river,4)
  r.player.x=20
  frames(r,20,{light:true,aimZ:-1})
  expect(r.light.path.at(-1)).toEqual(river.secret)
  frames(r,1,{release:true,aimZ:-1})
  frames(r,40)
  expect(r.revealed).toBe(true)
})
