import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { Grove } from '../src/render/biomes/mesh'
import { landmarks } from '../src/render/biomes/landmarks'
import { HorizonMotion } from '../src/render/biomes/background/motion'
import { Run } from '../src/game/run'
import { levels } from '../src/levels/catalog'
import { View } from '../src/game/camera'
import { dispose } from '../src/render/art'
import { horizon } from '../src/render/biomes/background'
import { profiles } from '../src/render/biomes/background/profiles'
import { heightAt, terrainTile } from '../src/render/biomes/background/terrain'

const extents=levels.map(level=>Math.max(...level.lands.map(l=>l.x+l.w/2)))
const samples=profiles.map((profile,i)=>({profile,stage:i+1,end:extents[i]}))

it('gives every route an independent landform and atmospheric palette',()=>{
  expect(profiles).toHaveLength(15)
  for(const property of ['feature','seed','mist'] as const)
    expect(new Set(profiles.map(p=>p[property])).size).toBe(15)
  const peaks=profiles.map(p=>p.skyline.join())
  expect(new Set(peaks).size).toBe(15)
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
    const ranges=root.children.filter(m=>m.name.startsWith('Relief ')) as T.Mesh[]
    expect(new Set(ranges.map(m=>m.geometry.index)).size).toBe(1)
    for(const asset of assets)asset.addEventListener('dispose',()=>disposed++)
    dispose(root)
    expect(disposed).toBe(assets.size)
  })
})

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

it.each(samples)('retains the structural points of $stage through quality changes',({stage,end})=>{
  function pointsAt(quality:0|1|2){
    const root=new T.Group()
    horizon(root,stage,quality,end)
    const result=new Set<string>()
    for(const mesh of root.children) {
      if(!(mesh instanceof T.Mesh))continue
      const {position,pigment}=mesh.geometry.attributes
      if(!pigment)continue
      const {CROWN,MOSS}=mesh.material.defines
      for(let j=0;j<position.count;j++) {
        const surface=pigment.array[4*j+3]
        if(surface!==CROWN && surface!==MOSS)
          result.add([position.getX(j),position.getY(j),position.getZ(j)].join('/'))
      }
    }
    dispose(root)
    return result
  }
  const low=pointsAt(0)
  expect(low.size).toBeGreaterThan(100)
  for(const detail of [1,2] as const) {
    const higher=pointsAt(detail)
    expect([...low].filter(point=>!higher.has(point)).slice(0,4)).toEqual([])
  }
})

it.each([[4,4],[5,5],[6,6],[7,7],[10,5],[11,6]])(
  'keeps stage %i shoreline landmarks independent of vegetation density',(stage,form)=>{
    function positions(detail:0|1|2) {
      const grove=new Grove(form,detail,extents[stage-1])
      // The preceding shore pass consumes a different stream per detail.
      for(let n=0;n<detail*37;n++)grove.rand()
      const root=new T.Group()
      landmarks(grove,root,stage)
      grove.finish(root)
      const batches=new Map<string,Float32Array>()
      for(const mesh of root.children){
        if(mesh instanceof T.Mesh && mesh.name)
          batches.set(mesh.name,mesh.geometry.attributes.position.array)
      }
      dispose(root)
      return batches
    }
    const high=positions(2)
    expect(high.size).toBeGreaterThan(0)
    for(const tier of [0,1] as const){
      const other=positions(tier)
      expect(other.size).toBe(high.size)
      for(const [key,xyz] of high){
        const positions=other.get(key)
        expect(positions?.length).toBe(xyz.length)
        expect(xyz.every((v,i)=>v===positions?.[i])).toBe(true)
      }
    }
  })

it.each([[360,640],[390,844],[412,915],[430,932],[768,1024],[844,390],[1920,1080]])(
  'covers the view through takeoff, aiming and the final lift at %i × %i',(width,height)=>{
    const view=new View()
    view.resize(width,height)
    const root=new T.Group()
    horizon(root,7,0,61)
    const sky=root.getObjectByName('Distant air') as T.Mesh
    const bounds=new T.Box3().setFromObject(sky)
    const ray=new T.Raycaster()
    const corner=new T.Vector3()
    function check(){
      view.updateMatrixWorld()
      for(const x of [-1,1]){
        ray.setFromCamera(new T.Vector2(x,1),view)
        expect(ray.ray.intersectBox(bounds,corner)).toBeTruthy()
        expect(corner.project(view).z).toBeLessThan(1)
      }
    }
    for(const x of [0,30,61]){
      view.track(x,0,0,0,true)
      check()
      view.track(x,3.7,2,0,true,0,true,x,x+9)
      check()
    }
    view.position.set(57,22.3,28.2)
    view.rotation.set(-Math.PI/12,0,0)
    check()
    dispose(root)
  })

it.each(samples)('surveys distinct, ordered ridges through both ends of route $stage',({profile:p,end})=>{
  expect(p.peaks).toHaveLength(p.skyline.length)
  expect(p.peaks[0]).toBeLessThan(0)
  expect(p.peaks.at(-1)).toBeGreaterThan(end)
  for(let i=1;i<p.peaks.length;i++)expect(p.peaks[i]).toBeGreaterThan(p.peaks[i-1])
  for(let x=-60;x<=end+60;x+=.5){
    const y=heightAt(p,0,x)
    expect(Number.isFinite(y)).toBe(true)
    expect(Math.abs(heightAt(p,0,x+.01)-y)).toBeLessThan(.15)
  }
})
