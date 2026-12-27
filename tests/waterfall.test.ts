import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { levels } from '../src/levels/catalog'
import { dispose } from '../src/render/art'
import { landmarks } from '../src/render/biomes/landmarks'
import { Grove } from '../src/render/biomes/mesh'
import { palettes } from '../src/render/biomes/palette'
import { Riverbed } from '../src/render/biomes/water'
import { breeze } from '../src/render/foliage'
import type { Detail } from '../src/render/quality'

function cave(stage:number,quality:Detail){
  const lands=levels[stage-1].lands
  const end=Math.max(...lands.map(land=>land.x+land.w/2))
  const g=new Grove(5,quality,end,palettes[stage-1])
  g.bed=new Riverbed(end,lands)
  const root=new T.Group()
  landmarks(g,root,stage)
  g.finish(root,true)
  const falls=root.getObjectByName('cave-falls') as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  const spray=root.getObjectByName('cave-spray') as T.Points<T.BufferGeometry,T.ShaderMaterial>
  return {g,root,falls,spray}
}

// Mouth positions and first bank RNG sample after building all landmarks
// from the original 6bccd48 layout, independent of surrounding plant density.
describe.each([
  {stage:5,xs:[3,19,45,62],heights:[4.01480,5.42470,5.71739,5.88884],next:1142501714},
  {stage:10,xs:[6,31],heights:[3.11181,2.39553],next:1791278255}
])('cave falls in stage $stage',({stage,xs,heights,next})=>{
  it('keeps each lip, its impact, and the downstream shore in place',()=>{
    const {g,root,falls}=cave(stage,2)
    const {position,kind,flow}=falls.geometry.attributes
    const lips:number[]=[],feet:number[]=[]
    for(let i=0;i<position.count;i++){
      if(kind.getX(i)!==0 || flow.getX(i)!==0)continue
      if(flow.getY(i)===0)lips.push(i)
      if(flow.getY(i)===1)feet.push(i)
    }
    expect(lips).toHaveLength(xs.length)
    expect(feet).toHaveLength(xs.length)
    for(const [n,x] of xs.entries()){
      expect(position.getY(lips[n])).toBeCloseTo(heights[n],4)
      expect(Math.abs(position.getX(lips[n])-x)).toBeLessThan(.3)
      expect(Math.abs(position.getX(feet[n])-x)).toBeLessThan(.1)
      expect(position.getZ(lips[n])).toBeCloseTo(-9.1,0)
      expect(position.getZ(feet[n])).toBeGreaterThan(position.getZ(lips[n])+.85)
      expect(position.getY(feet[n])).toBeLessThan(0)
    }
    expect(g.rand()*4294967296).toBe(next)
    dispose(root)
  })

  it('emits finite surfaces with nondegenerate triangles and no open seam inside the pool',()=>{
    const {root,falls,spray}=cave(stage,2)
    for(const obj of [falls,spray]){
      for(const a of Object.values(obj.geometry.attributes)){
        expect(a.count).toBe(obj.geometry.attributes.position.count)
        expect(a.array.every(Number.isFinite)).toBe(true)
      }
    }
    const {position,kind,flow}=falls.geometry.attributes
    const indices=falls.geometry.index!.array
    const poolEdges=new Map<number,number>()
    const p=(i:number)=>new T.Vector3().fromBufferAttribute(position,i)
    const tri=new T.Triangle()
    let minimum=Infinity
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2]
      minimum=Math.min(minimum,tri.set(p(a),p(b),p(c)).getArea())
      if(kind.getX(a)===3){
        for(const [u,v] of [[a,b],[b,c],[c,a]]){
          const key=Math.min(u,v)*position.count+Math.max(u,v)
          poolEdges.set(key,1+(poolEdges.get(key)??0))
        }
      }
    }
    expect(indices.every(i=>i<position.count)).toBe(true)
    expect(minimum).toBeGreaterThan(0)
    expect(poolEdges.size).toBeGreaterThan(0)
    for(const [key,n] of poolEdges){
      if(n===2)continue
      expect(n).toBe(1)
      for(const i of [Math.floor(key/position.count),key%position.count])
        expect(Math.hypot(flow.getX(i),flow.getY(i))).toBeGreaterThan(1)
    }
    dispose(root)
  })

  it('preserves silhouettes, site phases and early spray paths across rebuilds and detail tiers',()=>{
    const high=cave(stage,2)
    for(const detail of [0,1,2] as const){
      const {g,root,falls,spray}=cave(stage,detail)
      expect(falls.material.defines.DETAIL).toBe(detail)
      expect(falls.material.defines.ECHO).toBe(Number(stage===10))
      for(const [name,a] of Object.entries(falls.geometry.attributes))
        expect(a.array).toEqual(high.falls.geometry.getAttribute(name).array)
      const attrs=spray.geometry.attributes
      expect(attrs.position.count).toBe(xs.length*[5,19,48][detail])
      expect(attrs.launch.array.some((v,i)=>i%4===3 && v===1)).toBe(detail===2)
      for(const [name,a] of Object.entries(attrs)){
        const ref=high.spray.geometry.getAttribute(name).array
        expect(a.array.every((v,i)=>v===ref[i])).toBe(true)
      }
      expect(g.bed!.field.every((v,i)=>high.g.bed!.field[i]===v)).toBe(true)
      dispose(root)
    }
    dispose(high.root)
  })

  it('shares the fixed accessibility clock and particle switch and releases both batches once',()=>{
    const {root,falls,spray}=cave(stage,2)
    const released:number[]=[]
    for(const object of [falls,spray]){
      expect(object.material.uniforms.time).toBe(breeze.time)
      expect(object.material.uniforms.decorations).toBe(breeze.decorations)
      for(const resource of [object.material,object.geometry]){
        const i=released.push(0)-1
        resource.addEventListener('dispose',()=>released[i]++)
      }
    }
    dispose(root)
    expect(released).toEqual([1,1,1,1])
  })
})
