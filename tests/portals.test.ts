import { describe, expect, it } from 'vitest'
import { Mesh, ShaderMaterial, Vector3, type BufferGeometry } from 'three'
import { entry } from '../src/game/gates'
import { Run } from '../src/game/run'
import { fresh } from '../src/game/save'
import { destinations } from '../src/levels/destinations'
import { masks } from '../src/levels/depths'
import { catalog } from '../src/levels/catalog'
import { dispose } from '../src/render/art'
import { breeze } from '../src/render/foliage'
import { home } from '../src/render/home'
import { gate,gateFamily,gateKit } from '../src/render/models/gate'
import { seals } from '../src/render/models/gateSeals'
import { world } from '../src/render/world'

const frame=(g:ReturnType<typeof gate>)=>g.children[0] as Mesh<BufferGeometry,ShaderMaterial>
const state=(g:ReturnType<typeof gate>)=>frame(g).material.uniforms

// Vertex extrema in main 90eb3ee. A world-space size alone cannot detect a
// shift of the pivot or loss of the sunken end of a jamb.
function extents(geometry:BufferGeometry){
  geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox!
  return [...min.toArray(),...max.toArray()].map(n=>+n.toFixed(7))
}
const bounds=[-1.0383493,-.0945331,-.3141216,1.4586017,3.3287532,.398]
const spill=[-1.24,.061,-.245,1.24,.061,1.605]

describe.each([0,1,2])('portal detail %i',detail=>{
  it('retains the exact outer stone, ground pool and recessed opening',()=>{
    const kit=gateKit(new Vector3(),detail)
    const shapes=new Set<string>()
    for(const family of ['solar','tide','bloom'] as const){
      const g=kit.frame(family)
      expect(extents(g)).toEqual(bounds)
      expect(g.attributes.position.count/3).toBeLessThanOrEqual(2291)
      const {surface,position}=g.attributes
      expect(Array.from(position.array).every(Number.isFinite)).toBe(true)
      const back:number[][]=[]
      for(let i=0;i<position.count;i++){
        if(surface.getX(i)===2)back.push(new Vector3().fromBufferAttribute(position,i).toArray().map(n=>+n.toFixed(5)))
      }
      const a=[-.76408,-.018,-.2],b=[.75592,-.018,-.2],c=[1.04152,2.782,-.2],d=[-.47848,2.782,-.2]
      expect(back).toEqual([a,b,c,a,c,d])
      shapes.add(JSON.stringify(position.array))
      const copy=gateKit(new Vector3(),detail).frame(family)
      expect(position.array.every((v,i)=>v===copy.attributes.position.array[i])).toBe(true)
      copy.dispose()
      g.dispose()
    }
    expect(shapes.size).toBe(3)
    expect(extents(kit.pool)).toEqual(spill)
    kit.pool.dispose()
  })
})

it('allocates one 15 by 15 stamp per destination without duplicate glyphs',()=>{
  expect(seals).toHaveLength(catalog.length)
  expect(new Set(seals.map(s=>s.join(','))).size).toBe(catalog.length)
  for(const s of seals){
    expect(s.length).toBe(15)
    expect(s.every(row=>row>=0 && row<1<<15)).toBe(true)
    expect(s.some(Boolean)).toBe(true)
  }
  expect(catalog.map(c=>gateFamily(c.level.number))).toEqual([
    'tide','solar','bloom','tide','bloom','tide','solar','tide','solar','bloom','solar','tide','solar','bloom','tide'
  ])
})

it('places the nineteen forest frames and marks, then disposes shared buffers once',()=>{
  const data={...fresh(),unlockedLevel:3,flowers:[catalog[0].level.id]}
  const {scene,portals}=home(data,2,true)
  expect(portals.length).toBe(19)
  const geometries=new Set<BufferGeometry>()
  portals.forEach((g,i)=>{
    const origin=destinations[i].gate
    expect(g.name).toBe(destinations[i].id)
    expect(g.position.toArray()).toEqual([origin.x,0,origin.z])
    expect(g.rotation.y).toBe(i===0?-.48:i%2?.27:-.33)
    expect(state(g).brightness.value).toBe(i<2?.85:i===2?1:0)
    expect(state(g).seal.value).toBe(i<15?seals[i]:masks[i-15])
    expect(g.children[1].visible).toBe(i<3)
    expect(g.children.length).toBe(i<11?3:4)
    geometries.add(frame(g).geometry)
    geometries.add((g.children[1] as Mesh).geometry)
  })
  expect(geometries.size).toBe(4)
  const freed:BufferGeometry[]=[]
  for(const geometry of geometries)geometry.addEventListener('dispose',()=>freed.push(geometry))
  dispose(scene)
  expect(freed.length).toBe(4)
  expect(new Set(freed)).toEqual(geometries)
})

it.each(catalog)('links $name to its exact return and completion models',({level})=>{
  const run=new Run(level)
  const view=world(run,0)
  const model=view.entry
  expect(model.position.toArray()).toEqual([entry.x,entry.y,entry.z])
  expect(model.rotation.y).toBe(-.48)
  expect(state(model).seal.value).toBe(seals[level.number-1])
  expect(state(model).brightness.value).toBe(1)
  expect(state(model).activated.value).toBe(-1)
  if(level.number===7||level.number===11)expect(view.exit).toBeUndefined()
  else{
    expect(view.exit!.position.toArray()).toEqual([run.exit.x,run.exit.y,run.exit.z-.28])
    expect(frame(view.exit!).geometry).toBe(frame(model).geometry)
    expect(state(view.exit!).seal.value).toBe(state(model).seal.value)
    expect(state(view.exit!).activated).not.toBe(state(model).activated)
  }
  dispose(view.scene)
})

it('ignores locked and reduced arrivals and never moves the frame during a cue',()=>{
  const time=breeze.time.value,decorations=breeze.decorations.value
  const open=gate(),locked=gate(0)
  try{
    breeze.time.value=3
    breeze.decorations.value=0
    open.flash()
    expect(state(open).activated.value).toBe(-1)
    breeze.decorations.value=1
    open.flash()
    expect(state(open).activated.value).toBe(3)
    locked.flash()
    locked.depart(.5)
    expect(state(locked).activated.value).toBe(-1)
    expect(state(locked).departure.value).toBe(0)
    for(const age of [0,.11,.6,1]){
      open.depart(age)
      expect(state(open).departure.value).toBe(age)
      expect(extents(frame(open).geometry)).toEqual(bounds)
    }
  }finally{
    breeze.time.value=time
    breeze.decorations.value=decorations
    dispose(open)
    dispose(locked)
  }
})
