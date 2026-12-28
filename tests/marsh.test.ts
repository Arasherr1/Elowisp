import { expect,it } from 'vitest'
import { walk } from './journey'
import type { Marsh } from '../src/game/marsh'
import { catalog,levels } from '../src/levels/catalog'
import { fresh,isSave,recordProgress } from '../src/game/save'
import { gateView,restoreGates } from '../src/game/legacy'
import { spots } from '../src/game/home'

it('keeps v1 progress inside the byte limit and protects hidden plants and checkpoints',()=>{
  const data={...fresh(),unlockedLevel:8}
  expect(levels.slice(0,7).every(l=>!l.journey)).toBe(true)
  expect(catalog.slice(7).map(c=>c.name)).toEqual([
    'Still Marsh','Wind Cliffs','Echo Cavern','Dawn Summit',
    'Rain Gardens','Amber Conservatory','Moonshadow Observatory','Sea of Memories'
  ])
  data.flowers=levels.map(l=>l.id)
  data.awakened=spots.map(s=>s.id)
  data.planted=spots.map((s,i)=>({spot:s.id,flower:data.flowers.at(-1-i)!}))
  data.plantedAt=Number.MAX_SAFE_INTEGER
  for(const level of levels.slice(7)){
    const count=[3,3,3,3,4,5,6,7][level.number-8]
    expect(level.stones).toHaveLength(count)
    expect(level.number).toBe(data.unlockedLevel)
    recordProgress(data,level.id,count-1)
    expect(isSave({...data,flowers:data.flowers.slice(0,level.number),planted:[]})).toBe(true)
    expect(new TextEncoder().encode(JSON.stringify(data)).length).toBeLessThan(8192)
    const old=gateView(data,7)
    expect(isSave(old)).toBe(true)
    expect(restoreGates(data,old,7)).toMatchObject({checkpoint:data.checkpoint,flowers:data.flowers})
    expect(restoreGates(data,{...old,planted:[{flower:'meadow-1',spot:spots[0].id}]},7)).toBeNull()
    recordProgress(data,level.id,null)
  }
  expect(isSave(data)).toBe(true)
  expect(data.unlockedLevel).toBe(16)
})

it('only posts safely, exchanges the single light and resets on a fall, distance or restart',()=>{
  const {run,friend,order,ticks,p,go}=walk(8)
  order()
  expect(friend.stationed && friend.carries).toBe(true)
  expect(run.light.mode).toBe('ground')
  ticks(1,{release:true})
  expect(friend.carries).toBe(false)
  expect(run.light.mode).toBe('held')
  ticks(1,{release:true})
  expect(friend.carries).toBe(true)
  order()
  expect(friend.away).toBe(false)
  expect(run.light.mode).toBe('held')
  go(-1.8)
  order()
  expect(friend.away).toBe(false)
  go(1)
  order()
  p.x=24.5
  ticks(200)
  expect(friend.away).toBe(false)
  expect(run.light.mode).toBe('held')
  const journey=run.journey as Marsh
  run.stone=0
  run.restart()
  order()
  ticks(55,{z:1})
  expect(friend.away).toBe(false)
  expect(run.light.mode).toBe('held')
  expect(journey.timers.every(t=>!t)).toBe(true)
})

it('crosses three lilies, finds the reed flower, calls on the short path and rides both legs',()=>{
  const {go,order,run,ticks,until}=walk(8)
  const marsh=run.journey as Marsh
  order()
  go(11.5)
  order()
  expect(run.stone).toBe(1)
  go(11.55,-1.55)
  order()
  go(11.55,-3.9,true)
  go(11.55,-6.8,true)
  expect(run.flower).toBe(true)
  go(11.55,-6.22)
  go(11.55,-3.9,true)
  go(11.55,-1.35,true)
  go(11.55)
  order()
  order()
  go(17.55)
  order(17)
  expect(marsh.timers[3]).toBeGreaterThan(2)
  go(19.19,.23)
  go(21,1)
  go(25)
  expect(run.stone).toBe(2)
  order()
  go(28.52)
  until(()=>marsh.boat.x===32)
  order()
  order()
  until(()=>marsh.finished)
  go(38,2)
  order()
  go(40,2)
  ticks()
  expect(run.complete).toBe(true)
})

it('a distant call misses the relay and lilies sink in three seconds',()=>{
  const {run,order,ticks}=walk(8,1)
  const m=run.journey as Marsh
  order()
  order(1)
  expect(m.timers[2]).toBeCloseTo(3,1)
  expect(m.timers[3]).toBe(0)
  ticks(181)
  expect(m.floor(m.rows[2][0])).toBe(-Infinity)
})
