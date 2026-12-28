import { expect,it } from 'vitest'
import { catalog } from '../src/levels/catalog'
import { homePlayer,homeSurface,interaction } from '../src/game/home'
import { gateView,restoreGates } from '../src/game/legacy'
import { fresh,isSave,merge,recordProgress,rememberFlower,type SaveData } from '../src/game/save'

const legacy:SaveData={
  v:1,unlockedLevel:2,checkpoint:{level:'meadow-1',stone:3},
  flowers:['meadow-1'],planted:[{spot:'mushroom-a',flower:'meadow-1'}],awakened:['mushroom-a']
}

it('accepts fresh and legacy v1 saves, including checkpoints during replay',()=>{
  expect(isSave(fresh())).toBe(true)
  expect(isSave(legacy)).toBe(true)
  expect(isSave({...fresh(),unlockedLevel:4})).toBe(true)
  for(const [i,last] of [6,7,5,4,4,5,3,2,2,2,2,3,4,5,6].entries()){
    const data={...fresh(),unlockedLevel:i+1,checkpoint:{level:'meadow-'+(i+1),stone:last}}
    expect(isSave(data)).toBe(true)
    data.checkpoint.stone++
    expect(isSave(data)).toBe(false)
  }
})

it('rejects invalid versions, ranges, identifiers, fields and duplicate placements',()=>{
  const planted=[{spot:'mushroom-a',flower:'meadow-1'},{spot:'leaf-b',flower:'meadow-2'}]
  const save={...legacy,flowers:['meadow-1','meadow-2'],awakened:['mushroom-a','leaf-b'],planted}
  expect(isSave(save)).toBe(true)
  for(const bad of [null,[],false,{},'save'])expect(isSave(bad)).toBe(false)
  for(const bad of [
    {v:2},{unknown:0},{unlockedLevel:0},{unlockedLevel:1.5},{unlockedLevel:17},
    {checkpoint:{}},{checkpoint:{level:'meadow-3',stone:0}},{checkpoint:{level:'meadow-2',stone:-1}},
    {plantedAt:-2},{plantedAt:Infinity},{plantedAt:'now'},{flowers:['meadow-3']},
    {flowers:['meadow-1','meadow-1']},{awakened:['alien']},{awakened:[]},{planted:[null]},
    {planted:[planted[0],{...planted[1],flower:'meadow-1'}]},
    {planted:[planted[0],{...planted[1],spot:'mushroom-a'}]}
  ])expect(isSave({...save,...bad})).toBe(false)
})

it('unions permanent discoveries and chooses the last complete placement list',()=>{
  const local={...fresh(),unlockedLevel:3,flowers:['meadow-2'],awakened:['leaf-a'],plantedAt:2}
  const remote={...legacy,plantedAt:1}
  const result=merge(local,remote)
  expect(isSave(result)).toBe(true)
  expect(result).toEqual({...local,flowers:['meadow-1','meadow-2'],awakened:['leaf-a','mushroom-a']})
  expect(merge(remote,local)).toEqual(result)
  expect(merge({...local,plantedAt:1},remote).planted).toEqual([])
  expect(merge(legacy,fresh()).planted).toEqual(legacy.planted)
})

it('keeps the furthest checkpoint until the gate for that level is cleared',()=>{
  const early={...legacy,checkpoint:{level:'meadow-1',stone:6}}
  const later={...legacy,checkpoint:{level:'meadow-2',stone:2}}
  const last={...legacy,checkpoint:{level:'meadow-2',stone:5}}
  expect(merge(early,later).checkpoint).toEqual(later.checkpoint)
  expect(merge(last,later).checkpoint).toEqual(last.checkpoint)
  expect(merge(fresh(),last).checkpoint).toEqual(last.checkpoint)
  expect(merge(last,{...fresh(),unlockedLevel:3}).checkpoint).toBeNull()
})

it('does not erase a later stone when replaying a previous gate',()=>{
  const data={...fresh(),unlockedLevel:3}
  recordProgress(data,'meadow-3',4)
  recordProgress(data,'meadow-3',2)
  recordProgress(data,'meadow-1',6)
  recordProgress(data,'meadow-1',null)
  expect(data.checkpoint).toEqual({level:'meadow-3',stone:4})
  recordProgress(data,'meadow-3',null)
  expect(data.checkpoint).toBeNull()
  expect(data.unlockedLevel).toBe(4)
})

it('continues a Dawn Summit clear through every new gate and preserves the completed journey',()=>{
  const data={...legacy,unlockedLevel:12,checkpoint:null,flowers:[...legacy.flowers,'meadow-11']}
  expect(catalog.slice(11).map(c=>c.name)).toEqual([
    'Rain Gardens','Amber Conservatory','Moonshadow Observatory','Sea of Memories'
  ])
  const player=homePlayer()
  for(const [i,{gate,level}] of catalog.entries()){
    expect(level.id).toBe('meadow-'+(i+1))
    player.reset(gate)
    expect(homeSurface(player,data)).toBe(0)
    expect(interaction(player,data).gate).toBe(i)
    if(i<11)continue
    expect(data.unlockedLevel).toBe(i+1)
    if(i+1<catalog.length){
      player.reset(catalog[i+1].gate)
      expect(interaction(player,data).gate).toBe(-1)
    }
    recordProgress(data,level.id,level.stones.length-1)
    recordProgress(data,'meadow-11',null)
    expect(data.checkpoint).toEqual({level:level.id,stone:level.stones.length-1})
    expect(rememberFlower(data,level.id,true)).toBe(true)
    expect(rememberFlower(data,level.id,true)).toBe(false)
    expect(isSave(data)).toBe(true)
    const projected=gateView(data,11)
    expect(projected.unlockedLevel).toBe(12)
    expect(projected.checkpoint).toBeNull()
    expect(projected.flowers).toEqual(['meadow-1','meadow-11'])
    expect(restoreGates(data,projected,11)).toEqual(data)
    recordProgress(data,level.id,null)
    recordProgress(data,level.id,null)
    expect(data.checkpoint).toBeNull()
    expect(data.unlockedLevel).toBe(i+2)
  }
  expect(data.unlockedLevel).toBe(16)
  expect(isSave(JSON.parse(JSON.stringify(data)))).toBe(true)
  const full={...data,flowers:catalog.map(c=>c.level.id)}
  expect(isSave(full)).toBe(true)
  expect(new TextEncoder().encode(JSON.stringify(full)).length).toBeLessThan(8192)
})
