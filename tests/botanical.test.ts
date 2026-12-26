import { Run } from '../src/game/run'
import { world } from '../src/render/world'
import { expect,it } from 'vitest'
import * as T from 'three'
import { blossom } from '../src/render/models/blossom'
import { river } from '../src/levels/meadow-1'
import { Canopy, foliageAtlas } from '../src/render/biomes/canopy'
import { dispose } from '../src/render/art'

function fixture(revealed=false,flower=false){
  const state={level:river,time:1,revealed,flower}
  const {root,update}=blossom(state)
  const [mesh,dust]=root.children as [T.Mesh<T.BufferGeometry,T.ShaderMaterial>,T.Points]
  update(false)
  return {state,root,update,mesh,dust,u:mesh.material.uniforms}
}

it('keeps petals, highlights and pollen hidden until discovery and through a reset',()=>{
  const {state,root,update,mesh,dust,u}=fixture()
  const position=mesh.geometry.attributes.position
  expect(root.position.toArray()).toEqual([20,0,-1.45])
  expect(root.visible || dust.visible).toBe(false)
  state.revealed=true
  update(false)
  expect(u.opening.value).toBe(0)
  state.time+=.6
  update(false)
  expect(u.opening.value).toBe(1)
  expect(root.visible && dust.visible).toBe(true)
  state.flower=true
  update(false)
  state.time+=.34
  update(false)
  expect(u.scatter.value).toBeCloseTo(.4)
  expect(mesh.geometry.attributes.position).toBe(position)
  state.revealed=false
  update(false)
  expect(root.visible || dust.visible).toBe(false)
  state.time+=1
  state.revealed=true
  update(false)
  expect(root.visible || dust.visible).toBe(false)
  dispose(root)
})

it('restores an already open flower without replay, and omits motion and dust when reduced',()=>{
  const {root,state,u,update,dust}=fixture(true)
  expect(u.opening.value).toBe(1)
  update(true)
  expect([root.visible,dust.visible,u.age.value]).toEqual([true,false,0])
  state.flower=true
  update(true)
  expect(root.visible).toBe(false)
  const saved=fixture(true,true)
  expect(saved.root.visible || saved.dust.visible).toBe(false)
  dispose(root)
  dispose(saved.root)
})

it('shares one deterministic nearest-filtered canopy sheet and frees it once',()=>{
  expect(foliageAtlas()).toEqual(foliageAtlas())
  const scene=new T.Group()
  for(let i=0;i<2;i++){
    const canopy=new Canopy()
    canopy.add(i*30,1,0,1,1,[0,1,2,3,4])
    canopy.finish(scene,2,0)
  }
  const sheets=scene.children.map(obj=>(obj as T.Mesh<T.BufferGeometry,T.ShaderMaterial>).material.uniforms.relief.value)
  expect(sheets[1]).toBe(sheets[0])
  expect(sheets[0].minFilter).toBe(T.NearestFilter)
  let count=0
  sheets[0].addEventListener('dispose',()=>count++)
  dispose(scene)
  expect(count).toBe(1)
})

it('keeps the River reveal clear of the trailing scout and releases the water textures',()=>{
  const run=new Run(river,4)
  const {scene,update}=world(run,0)
  const scout=scene.getObjectByName('companion')!
  const prefs={reducedMotion:false,reducedEffects:false}
  const distance=()=>Math.abs(scout.getWorldPosition(new T.Vector3()).x-river.flower.x)
  update(false,prefs)
  const before=distance()
  expect(before).toBeLessThan(1)
  run.revealed=true
  update(false,prefs)
  expect(distance()).toBeCloseTo(before)
  run.time=.6
  update(false,prefs)
  expect(distance()).toBeGreaterThan(1.1)
  expect(run.player.x).toBe(river.stones[4])
  expect(run.flower).toBe(false)
  run.flower=true
  update(false,prefs)
  run.time+=1
  update(false,prefs)
  expect(distance()).toBeCloseTo(before)
  const released:string[]=[]
  scene.traverse(obj=>{
    if(!(obj instanceof T.Mesh) || !(obj.material instanceof T.ShaderMaterial))return
    const {bed,eddies}=obj.material.uniforms
    if(!bed || !eddies)return
    bed.value.addEventListener('dispose',()=>released.push('bed'))
    eddies.value.addEventListener('dispose',()=>released.push('ripples'))
  })
  dispose(scene)
  expect(released.sort()).toEqual(['bed','ripples'])
})
