import { batch,oval } from '../src/render/art'
import { stone } from '../src/render/models/stone'
import { expect,it } from 'vitest'
import { Mesh, Vector3 } from 'three'
import { mushroom, rock } from '../src/render/models/props'
import { wisp } from '../src/render/models/wisp'
import { gate,gateKit } from '../src/render/models/gate'
import { leaf } from '../src/render/models/leaf'
import { ground,View,at } from '../src/game/camera'
import { Group,ShaderMaterial } from 'three'
import { Grove } from '../src/render/biomes/mesh'
import { landmarks } from '../src/render/biomes/landmarks'
import { breeze } from '../src/render/foliage'

it.each([leaf,mushroom,rock,wisp,gate])('uses a single silhouette across brightness modes for %s', build=>{
  const positions = (brightness:number) => {
    const result:number[]=[]
    build(brightness).traverse(o=>{
      if(o instanceof Mesh) result.push(...o.geometry.attributes.position.array)
    })
    return result
  }
  expect(positions(.4)).toEqual(positions(1))
})

it('keeps the gate still and moves the upper canopy by about 34 pixels',()=>{
  const view=new View()
  view.resize(360,640)
  const shift=(p:Vector3)=>{
    function screen(t:number){
      view.orbit(t)
      view.updateMatrixWorld()
      return p.clone().project(view).x*180
    }
    return screen(6)-screen(0)
  }
  expect(Math.abs(shift(ground(236,407)))).toBeLessThan(2)
  expect(shift(at(158,209,-7.4))).toBeCloseTo(34,-1)
})

it('closes the broken marker and grows two leaves without rebuilding it',()=>{
  const marker=stone({x:1,y:2,z:3})
  const g=marker.ring.geometry
  marker.update(false)
  const broken=g.drawRange.count
  marker.update(true)
  expect(g.drawRange.count).toEqual(g.attributes.position.count)
  expect(g.drawRange.count).toBeGreaterThan(broken)
  marker.update(false)
  expect(g.drawRange.count).toBe(broken)
})

it('flattens indexed and pigmented shapes into a single world-space buffer in order',()=>{
  const a=oval(1,2,3,.8,.9,1,0x183540),b=leaf(.72)
  a.rotation.z=.43
  b.position.z=5
  const mesh=batch([a,b])
  const n=a.geometry.index!.count
  const {position,color}=mesh.geometry.attributes
  expect(position.count).toBe(n+b.geometry.attributes.position.count)
  const p=new Vector3().fromBufferAttribute(a.geometry.attributes.position,a.geometry.index!.getX(0))
  expect(p.applyMatrix4(a.matrix).distanceTo(new Vector3().fromBufferAttribute(position,0))).toBeLessThan(.00001)
  expect(color.getX(0)).toBeCloseTo(a.material.color.r)
  expect(position.getZ(n)).toBeCloseTo(b.geometry.attributes.position.getZ(0)+5)
  expect(color.getZ(n)).toBeCloseTo(b.geometry.attributes.color.getZ(0))
})

it('shares portal buffers without lighting the locked threshold',()=>{
  const kit=gateKit()
  const [locked,available,completed]=[0,1,.85].map(power=>gate(power,0xffffff,kit))
  for(const portal of [locked,available,completed]){
    const [stone,pool]=portal.children as Mesh[]
    expect(stone.geometry).toBe(kit.geometry)
    expect(pool.geometry).toBe(kit.pool)
    expect(pool.visible).toBe(portal!==locked)
  }
})


it.each([0,1,2] as const)('batches cave water surfaces and respects detail %s',detail=>{
  const group=new Group()
  landmarks(new Grove(5,detail,20),group)
  const water=group.getObjectByName('cave-waterfalls') as Mesh
  const {position,flow}=water.geometry.attributes
  expect(position.count).toBe(flow.count)
  expect(Array.from(position.array).every(Number.isFinite)).toBe(true)
  expect(Array.from(flow.array).every(Number.isFinite)).toBe(true)
  const kinds=new Set(Array.from({length:flow.count},(_,i)=>flow.getZ(i)))
  expect([...kinds]).toEqual(detail===0?[0,1]:[0,1,2])
  const {uniforms}=water.material as ShaderMaterial
  expect(uniforms.time).toBe(breeze.time)
  expect(uniforms.decorations).toBe(breeze.decorations)
})
