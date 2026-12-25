import { expect,it } from 'vitest'
import { Light } from '../src/game/light'
import { Player } from '../src/game/player'
import { Thief } from '../src/game/thief'
import { tuning as t } from '../src/game/tuning'

const dt=1/t.fps

it('drops, snatches and gives the light back only after a chase',()=>{
  const thief=new Thief(10)
  const p=new Player({x:8,z:0})
  const light=new Light({x:0,y:0,z:0})
  light.take(p)
  thief.update(dt,p,light)
  expect(thief.state).toBe('waiting')
  p.x=8.3
  thief.update(dt,p,light)
  expect(light.mode).toBe('ground')
  expect(thief.state).toBe('steal')
  for(let i=0;i<75;i++)thief.update(dt,p,light)
  expect(light.mode).toBe('stolen')
  expect(thief.state).toBe('flee')
  for(let i=0;i<60;i++)thief.update(dt,p,light)
  expect(light.pos.x).toBe(thief.x)
  expect(light.mode).toBe('stolen')
  let pickups=0
  for(let i=0;i<360;i++) {
    p.update(dt,{x:thief.x-p.x,z:thief.z-p.z,jump:false},()=>0)
    if(thief.update(dt,p,light)==='pickup')pickups++
  }
  expect(pickups).toBe(1)
  expect(thief.state).toBe('gone')
  expect(light.mode).toBe('held')
})

it('snatches a nearby grounded light and returns along a bounded route',()=>{
  const thief=new Thief(10)
  const p=new Player({x:2,z:0})
  const light=new Light({x:12,y:0,z:0})
  const turns=new Set<number>()
  for(let i=0;i<15*t.fps;i++){
    thief.update(dt,p,light)
    expect(Math.abs(thief.z)).toBeLessThanOrEqual(1)
    if(thief.x===8 || thief.x===19)turns.add(thief.x)
  }
  expect(turns.size).toBe(2)
  expect(light.mode).toBe('stolen')
})
