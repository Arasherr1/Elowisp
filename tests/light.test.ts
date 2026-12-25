import { expect, it } from 'vitest'
import { Light, Bud } from '../src/game/light'
import { Player, type Position } from '../src/game/player'
import { tuning as t } from '../src/game/tuning'

const origin = {x:0,y:0,z:0}
const idle = {x:0,z:0,jump:false,aimX:0,aimZ:0,light:false,release:false}
const hold = {...idle,light:true}
const tap = {...idle,release:true}
const floor = (target:Position) => target
const dt = 1/60

it('picks up only in reach, cancels without throwing, and places at the player',()=>{
  const p = new Player(origin), light = new Light({x:2,y:0,z:0})
  expect(light.update(dt,p,tap,0,floor)).toBeUndefined()
  p.x = 1
  expect(light.update(dt,p,tap,0,floor)).toBe('pickup')
  light.update(.4,p,hold,0,floor)
  expect(light.path.length).toBeGreaterThan(1)
  light.update(dt,p,idle,0,floor)
  expect(light.path).toHaveLength(0)
  expect(light.mode).toBe('held')
  expect(light.update(dt,p,tap,0,floor)).toBe('place')
  expect(light.pos).toEqual({...origin,x:1})
})

it('locks wind and aim on release and lands along the displayed trajectory',()=>{
  const p = new Player(origin), light = new Light(origin)
  light.take(p)
  const aim = {aimX:0,aimZ:-1}
  light.update(2,p,{...hold,...aim},2,floor)
  const halfway = light.path[light.path.length/2 - 1]
  expect(light.path.at(-1)).toEqual({x:2,y:0,z:-7})
  expect(light.update(dt,p,{...tap,...aim},2,floor)).toBe('throw')
  light.update(t.flight/2,p,idle,-2,floor)
  expect(light.pos).toEqual(halfway)
  expect(light.update(t.flight/2,p,idle,-2,floor)).toBe('land')
  expect(light.pos).toEqual({x:2,y:0,z:-7})
})

it('recalls a missed throw to the current player location after one second',()=>{
  const p = new Player(origin), light = new Light(origin)
  light.take(p)
  light.update(t.hold+.01,p,hold,0,()=>null)
  expect(light.path.at(-1)?.x).toBeCloseTo(2.05)
  light.update(dt,p,tap,0,()=>null)
  light.update(t.flight,p,idle,0,()=>null)
  light.update(.9,p,idle,0,()=>null)
  expect(light.mode).toBe('lost')
  p.x = 2
  expect(light.update(.1,p,idle,0,floor)).toBe('pickup')
  expect(light.pos).toEqual({x:2,y:1.49,z:0})
})

it('opens only for grounded light, warns before closing and resets the warning on relight',()=>{
  const p = new Player(origin), light = new Light(origin), bud = new Bud(3)
  light.take(p)
  bud.update(2,light)
  expect(bud.openness).toBe(0)
  light.drop(p)
  expect(bud.update(dt,light)).toBe('open')
  for(let i=1;i<18;i++) bud.update(dt,light)
  expect(bud.active).toBe(true)
  light.mode='stolen'
  for(let i=0;i<60;i++) bud.update(dt,light)
  expect(bud.blinking).toBe(true)
  light.drop(p)
  bud.update(dt,light)
  expect(bud.blinking).toBe(false)
  light.pos.x=-.01
  for(let i=0;i<89;i++) bud.update(dt,light)
  expect(bud.active).toBe(true)
  expect(bud.update(dt,light)).toBe('close')
  expect(bud.active).toBe(false)
})
