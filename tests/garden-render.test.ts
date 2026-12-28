import { expect,it } from 'vitest'
import { Frustum,Group,Matrix4,Mesh,Scene } from 'three'
import { View } from '../src/game/camera'
import type { Rain } from '../src/game/rain'
import { Run } from '../src/game/run'
import { rain } from '../src/levels/meadow-12'
import { dispose } from '../src/render/art'
import { lighting } from '../src/render/biomes/background/materials'
import { profiles } from '../src/render/biomes/background/profiles'
import { Scenery } from '../src/render/biomes/background/scenery'
import { rainView } from '../src/render/rain'
import { showers } from '../src/render/rain/showers'

it('culls distant banks at the first Rain checkpoint and releases the shared surface once',()=>{
  const run=new Run(rain,1)
  const scene=new Scene()
  rainView(run.journey as Rain,scene,2)(false)
  scene.updateMatrixWorld()
  const banks=scene.children.filter((o):o is Mesh=>o instanceof Mesh && o.name.startsWith('rain-bank-'))
  expect(banks.length).toBe(rain.lands.length)
  expect(new Set(banks.map(b=>b.material)).size).toBe(1)
  const camera=new View()
  camera.resize(360,800)
  const {x,y,z}=run.player
  camera.track(x,y,z,.1,true)
  camera.updateMatrixWorld()
  const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(
    camera.projectionMatrix,camera.matrixWorldInverse))
  const visible=banks.filter(b=>!b.frustumCulled || frustum.intersectsObject(b))
  expect(visible).toContain(banks[1])
  expect(visible).not.toContain(banks[banks.length-1])
  const vertices=(list:Mesh[])=>list.reduce((n,b)=>n+b.geometry.attributes.position.count,0)
  expect(vertices(visible)).toBeLessThan(vertices(banks)*.6)
  let released=0
  const surface=banks[0].material
  if(Array.isArray(surface))throw new Error('Expected one shared bank surface')
  surface.addEventListener('dispose',()=>released++)
  dispose(scene)
  expect(released).toBe(1)
})

it.each([12,13])('orders opaque garden faces at gate %i and preserves coplanar inlays',gate=>{
  const root=new Group(),profile=profiles[gate-1]
  const scene=new Scenery(profile,2,72)
  for(const z of [-14,-9,-18,-9])scene.plane(z,0x405050,[[1,1],[2,0],[2,1]])
  scene.finish(root,lighting(profile,gate,2))
  expect(root.children).toHaveLength(1)
  const {index}=(root.children[0] as Mesh).geometry
  expect(Array.from(index!.array)).toEqual([3,4,5,9,10,11,0,1,2,6,7,8])
  dispose(root)
})

it('shares rain ribbon corners without changing density or reduced-motion visibility',()=>{
  for(const detail of [0,1,2] as const){
    const scene=new Scene(),draw=showers(scene,detail)
    const mesh=scene.children[0] as Mesh
    const n=[420,1040,1700][detail]
    const ids=mesh.geometry.index!
    expect(mesh.geometry.attributes.position.count).toBe(n*4)
    expect(ids.count).toBe(n*6)
    for(let i=0;i<n;i++){
      const corners=Array.from(ids.array.slice(i*6,i*6+6),v=>v-4*i)
      expect(corners).toEqual([0,1,2,1,3,2])
    }
    draw(1,.1,true)
    expect(mesh.visible).toBe(false)
    draw(2,.2,false)
    expect(mesh.visible).toBe(true)
    dispose(scene)
  }
})
