import { expect,it } from 'vitest'
import { GardenVisit,active,gates,homePlayer,homeSurface,interaction,plant,spots,spring } from '../src/game/home'
import { fresh } from '../src/game/save'
import { tuning as t } from '../src/game/tuning'

it('opens only the earned gates and only after landing',()=>{
  const p=homePlayer(), data=fresh()
  expect(interaction(p,data).gate).toBe(-1)
  for(const unlocked of [1,2,3,4,5,6,7,8]){
    data.unlockedLevel=unlocked
    gates.forEach((gate,i)=>{
      p.reset(gate)
      expect(interaction(p,data).gate).toBe(i<unlocked?i:-1)
      p.jump()
      expect(interaction(p,data).gate).toBe(-1)
    })
  }
})

it('moves one flower without duplicating it or undoing permanent awakenings',()=>{
  const p=homePlayer(), data=fresh()
  const mushroom=spots[0], leaf=spots[2]
  p.reset(mushroom)
  expect(plant(p,data)).toBe(false)
  data.flowers.push('meadow-1')
  expect(interaction(p,data)).toMatchObject({plantable:true,hand:false})
  expect(plant(p,data,100)).toBe(true)
  expect(interaction(p,data).hand).toBe(true)
  p.reset(leaf)
  expect(plant(p,data,100)).toBe(false)
  expect(data.plantedAt).toBe(100)
  p.reset(mushroom)
  expect(plant(p,data,99)).toBe(true)
  expect(data.plantedAt).toBe(101)
  expect(spring(p,data)).toBe(false)
  p.reset(leaf)
  expect(plant(p,data,100)).toBe(true)
  expect(data.planted).toEqual([{spot:leaf.id,flower:'meadow-1'}])
  expect(data.awakened).toEqual([mushroom.id,leaf.id])
  expect(active(data,mushroom.id)).toBe(false)
  expect(active(data,leaf.id)).toBe(true)
  plant(p,data)
  plant(p,data)
  expect(data.awakened).toEqual([mushroom.id,leaf.id])
})

it.each(spots.filter(s=>s.id.startsWith('leaf-')))('allows safe crossings and blocks unsafe removal at $id',spot=>{
  const p=homePlayer(), data=fresh()
  data.flowers.push('meadow-1')
  const side=Math.sign(spot.x)
  p.reset(spot)
  expect(plant(p,data)).toBe(true)
  p.jump()
  expect(plant(p,data)).toBe(false)
  p.reset(spot)
  function walk(x:number,n:number){
    for(let i=0;i<n;i++){
      p.update(1/t.fps,{x,z:0,jump:false},()=>homeSurface(p,data))
      expect(p.grounded).toBe(true)
    }
  }
  walk(side,14)
  expect(Math.abs(p.x)).toBeGreaterThan(4.65)
  expect(plant(p,data)).toBe(false)
  expect(interaction(p,data).hand).toBe(false)
  walk(side,55)
  expect(Math.abs(p.x)).toBeCloseTo(8,1)
  expect(plant(p,data)).toBe(false)
  walk(-side,69)
  expect(plant(p,data)).toBe(true)
  p.reset({x:side*6,z:spot.z})
  expect(homeSurface(p,data)).toBe(-Infinity)
  expect(data.awakened).toContain(spot.id)
})

it.each(spots.slice(0,2))('reaches a secret ledge by springing from $id',spot=>{
  const p=homePlayer(), data=fresh()
  data.flowers.push('meadow-1')
  p.reset(spot)
  expect(spring(p,data)).toBe(false)
  expect(plant(p,data)).toBe(true)
  expect(spring(p,data)).toBe(true)
  expect(plant(p,data)).toBe(false)
  expect(spring(p,data)).toBe(false)
  for(let i=0;i<2*t.fps && !p.grounded;i++){
    p.update(1/t.fps,{x:0,z:p.z>-1.6?-1:0,jump:false},()=>homeSurface(p,data))
  }
  expect(p.grounded).toBe(true)
  expect(p.y).toBe(t.ledge)
  expect(plant(p,data)).toBe(false)
  for(let i=0;i<t.fps;i++){
    p.update(1/t.fps,{x:0,z:1,jump:i===0},()=>homeSurface(p,data))
  }
  expect(p.grounded).toBe(true)
  expect(p.y).toBe(0)
})

it('connects both wings by ground and allows a bloom in each new clearing',()=>{
  const p=homePlayer(),data=fresh()
  data.unlockedLevel=8
  for(const side of [-1,1]){
    for(let x=4;x<15;x+=.04){
      p.reset({x:x*side,z:1.54})
      expect(homeSurface(p,data)).toBe(0)
    }
  }
  for(const spot of spots.slice(4)){
    p.reset(spot)
    data.flowers.push('meadow-'+(data.flowers.length+1))
    expect(homeSurface(p,data)).toBe(0)
    expect(plant(p,data)).toBe(true)
    expect(active(data,spot.id)).toBe(true)
  }
  for(const gate of gates){
    p.reset(gate)
    expect(homeSurface(p,data)).toBe(0)
  }
})

it.each(spots)('greets a returning visitor once at $id, even after lifting the flower',spot=>{
  const data=fresh(),p=homePlayer(),visit=new GardenVisit()
  p.reset(spot)
  data.unlockedLevel=7
  data.flowers.push('meadow-1')
  expect(plant(p,data,100)).toBe(true)
  expect(visit.update(p,data,.1)).toBe(false)
  data.unlockedLevel=8
  expect(plant(p,data,200)).toBe(true)
  const before=JSON.stringify(data)
  expect(visit.update(p,data,.1)).toBe(true)
  expect(visit.spot?.id).toBe(spot.id)
  p.x+=1.41
  expect(visit.update(p,data,.1)).toBe(false)
  expect(visit.age).toBeCloseTo(.1)
  p.x+=.4
  visit.update(p,data,.1)
  expect(visit.spot).toBeUndefined()
  p.reset(spot)
  expect(visit.update(p,data,.1)).toBe(true)
  expect(JSON.stringify(data)).toBe(before)
})
