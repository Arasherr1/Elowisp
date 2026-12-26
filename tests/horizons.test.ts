import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { levels } from '../src/levels/catalog'
import { View } from '../src/game/camera'
import { dispose } from '../src/render/art'
import { horizon } from '../src/render/biomes/background'
import { profiles } from '../src/render/biomes/background/profiles'
import { heightAt, terrainTile } from '../src/render/biomes/background/terrain'

const extents=levels.map(level=>Math.max(...level.lands.map(l=>l.x+l.w/2)))
const samples=profiles.map((profile,i)=>({profile,stage:i+1,end:extents[i]}))

it('gives every route an independent landform and atmospheric palette',()=>{
  expect(profiles).toHaveLength(11)
  for(const property of ['feature','seed','mist'] as const)
    expect(new Set(profiles.map(p=>p[property])).size).toBe(11)
  const peaks=profiles.map(p=>p.skyline.join())
  expect(new Set(peaks).size).toBe(11)
  expect(profiles.filter(p=>!p.clouds).map(p=>p.feature)).toEqual(['cathedral','vault'])
})

describe.each(samples)('horizon $stage',({profile,stage,end})=>{
  it('has deterministic continuous tile edges and shared survey points at all qualities',()=>{
    for(const band of [0,1,2] as const){
      const low=terrainTile(profile,band,0,0)
      const high=terrainTile(profile,band,0,2)
      const again=terrainTile(profile,band,0,2)
      const next=terrainTile(profile,band,20,2)
      const xyz=high.attributes.position.array
      expect(xyz).toEqual(again.attributes.position.array)
      expect(xyz.slice(-15)).toEqual(next.attributes.position.array.slice(0,15))
      for(let i=0;i<33;i++)
        expect(low.attributes.position.getY(i*3)).toBe(high.attributes.position.getY(i*20))
      expect(xyz[1]).toBeCloseTo(heightAt(profile,band,0),4)
      for(const mesh of [low,high,again,next])mesh.dispose()
    }
  })

  it('builds finite buffers within the stage budget and releases shared resources once',()=>{
    const root=new T.Group()
    const light=horizon(root,stage,2,end)
    let disposed=0,triangles=0
    const assets=new Set<T.BufferGeometry|T.Material|T.Texture>([light.field.value])
    root.traverse(obj=>{
      if(!(obj instanceof T.Mesh))return
      assets.add(obj.material)
      assets.add(obj.geometry)
      for(const buffer of Object.values(obj.geometry.attributes) as T.BufferAttribute[])
        expect(buffer.array.every(Number.isFinite)).toBe(true)
      const {index,attributes}=obj.geometry
      if(index)expect(index.array.every((n:number)=>n<attributes.position.count)).toBe(true)
      triangles+=(index?.count??attributes.position.count)/3
    })
    expect(triangles).toBeLessThan(100000)
    for(const asset of assets)asset.addEventListener('dispose',()=>disposed++)
    dispose(root)
    expect(disposed).toBe(assets.size)
  })
})

import { HorizonMotion } from '../src/render/biomes/background/motion'
import { Run } from '../src/game/run'

it('advances distant light only with the simulation clock and follows the gust',()=>{
  const motion=new HorizonMotion(2)
  const run=new Run(levels[1])
  motion.update(run,false)
  run.time=1
  run.stone=3
  run.wind=1.86
  motion.update(run,false)
  const value=motion.progress.value
  expect(value).toBeGreaterThan(0)
  expect(value).toBeLessThan(3/7)
  expect(motion.gust.value).toBe(1.86)
  motion.update(run,false)
  expect(motion.time.value).toBe(1)
  expect(motion.progress.value).toBe(value)
  run.complete=true
  run.time+=4
  motion.update(run,false)
  expect(motion.progress.value).toBeGreaterThan(.99)
})

it('freezes optional motion at low detail or with either visual reduction and retains dawn',()=>{
  const run=new Run(levels[10],2)
  const dawn={value:run.journey!.sunrise}
  const root=new T.Group()
  const motion=new HorizonMotion(2)
  const light=horizon(root,11,2,44.6,dawn,motion)
  for(const clock of [motion,new HorizonMotion(0)]){
    run.time+=3
    clock.update(run,clock===motion)
    expect(clock.decorations.value).toBe(0)
    expect(clock.time.value).toBe(0)
  }
  dawn.value=1
  expect(light.dawn.value).toBe(1)
  dispose(root)
})
