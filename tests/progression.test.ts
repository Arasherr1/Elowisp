import { expect,it } from 'vitest'
import { catalog,levels } from '../src/levels/catalog'
import { gates,homePlayer,interaction,plant,spots } from '../src/game/home'
import { fresh,isSave,merge,recordProgress } from '../src/game/save'

it('unlocks the original seven gates, retains a planted flower per stage and survives replay',()=>{
  const data=fresh(), p=homePlayer()
  expect(catalog).toHaveLength(11)
  expect(new Set(levels.map(l=>l.id)).size).toBe(11)
  expect(gates).toHaveLength(11)
  expect(spots).toHaveLength(7)
  for(const [index,{level,gate}] of catalog.slice(0,7).entries()){
    expect(level.number).toBe(index+1)
    expect(data.unlockedLevel).toBe(level.number)
    p.reset(gate)
    expect(interaction(p,data).gate).toBe(index)
    recordProgress(data,level.id,level.stones.length-1)
    data.flowers.push(level.id)
    expect(isSave(data)).toBe(true)
    recordProgress(data,level.id,null)
    p.reset(spots[index])
    expect(plant(p,data)).toBe(true)
    expect(isSave(data)).toBe(true)
  }
  expect(data.unlockedLevel).toBe(8)
  expect(data.planted).toHaveLength(7)
  expect(data.awakened).toHaveLength(7)
  recordProgress(data,levels[0].id,2)
  recordProgress(data,levels[0].id,null)
  expect(merge(fresh(),data)).toEqual({...data,awakened:[...data.awakened].sort()})
})
