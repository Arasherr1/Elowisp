import { it,expect } from 'vitest'
import * as T from 'three'
import { levels } from '../src/levels/catalog'
import { pos } from '../src/levels/types'
import { Run } from '../src/game/run'
import type { Echo } from '../src/game/echo'
import type { Dawn } from '../src/game/dawn'
import { tuning } from '../src/game/tuning'
import { Crawler } from '../src/game/enemies'
import { dispose } from '../src/render/art'
import { magic } from '../src/render/magic'
import { stone } from '../src/render/models/stone'
import { wisp } from '../src/render/models/wisp'
import { traces } from '../src/render/traces'
import { dawnView } from '../src/render/dawn'
import { echoView } from '../src/render/echo'
import { crossing } from '../src/render/obstacles/crossing'
import { beamPool } from '../src/render/obstacles/rays'
import { crawler,eclipseFront } from '../src/render/obstacles/fauna'
import { spring,mirror,receiver,iceWall } from '../src/render/obstacles/relics'
import { vessel } from '../src/render/obstacles/vessel'
import { timbers,windbreak,streamer } from '../src/render/obstacles/timber'
import { carriage,portcullis,fork } from '../src/render/obstacles/quarry'
import { Shape } from '../src/render/obstacles/carving'
import { iceSheet } from '../src/render/obstacles/frost'

const tiers=[0,1,2] as const
it.each(tiers)('makes finite, reproducible moving parts with bounded vertex colours at detail %i',detail=>{
  const parts=()=>[
    ...([1,3,8,11] as const).map(n=>vessel(n,detail)),
    ...[4,6,7,9].map(n=>spring(n,detail)),mirror(10,true,detail),
    ...[5,7,10,11].flatMap(n=>[mirror(n,false,detail),receiver(n)]),
    iceWall(4,501,detail),crawler(detail).mesh,eclipseFront(),fork(),
    ...Object.values(timbers(detail)),...Object.values(portcullis(6.58,4,detail)),
    ...Object.values(carriage()),windbreak(1,-1),windbreak(2,1,true),streamer()
  ]
  const models=parts(),repeat=parts()
  for(const [i,model] of models.entries()){
    const {position,color}=model.geometry.attributes
    expect(position.count%3).toBe(0)
    expect(position.count).toBeGreaterThan(20)
    expect(color.count).toBe(position.count)
    expect(position.array.every(Number.isFinite)).toBe(true)
    expect(color.array.every(x=>x>=0 && x<=1)).toBe(true)
    for(const key of ['position','color']){
      const a=model.geometry.attributes[key].array,b=repeat[i].geometry.attributes[key].array
      expect(a.length===b.length && a.every((v,k)=>v===b[k])).toBe(true)
    }
    dispose(model)
    dispose(repeat[i])
  }
})

it.each(tiers)('fits both ends of every relay to the slope and floor width at detail %i',detail=>{
  let total=0
  for(const level of levels)for(const {bridge} of level.puzzle?.steps??[]){
    if(!bridge)continue
    total++
    const {from,to}=bridge
    const {mesh,mark}=crossing(bridge,level.number,detail)
    const geo=mesh.geometry,v=geo.attributes.position
    mark(false,1)
    const start=geo.drawRange.count
    mark(true,0)
    const end=geo.drawRange.count
    expect(start).toBeGreaterThan(0)
    expect(end).toBeGreaterThan(start)
    for(const p of [from,to])for(const side of [-1,1]){
      const corner=new T.Vector3(p.x-from.x,p.y-from.y,p.z-from.z+side*tuning.bridgeWidth/2)
      const sample=new T.Vector3()
      let found=false
      for(let j=start;j<end && !found;j++)
        found=sample.fromBufferAttribute(v,j).distanceTo(corner)<1e-5
      expect(found).toBe(true)
    }
    mark(true,1)
    expect(geo.drawRange.count).toBe(v.count)
    dispose(mesh)
  }
  expect(total).toBe(12)
})

it('keeps ice texture and seams inside all authored slippery strips',()=>{
  const strips=levels.flatMap(l=>l.puzzle?.ice??[])
  expect(strips).toHaveLength(3)
  for(const l of strips){
    const s=new Shape()
    iceSheet(s,l)
    for(let i=0;i<s.vertices.length;i+=3){
      expect(Math.abs(s.vertices[i]-l.x)).toBeLessThanOrEqual(l.w/2+1e-6)
      expect(Math.abs(s.vertices[i+2]-l.z)).toBeLessThanOrEqual(l.d/2+1e-6)
    }
  }
})

it('ends the beam exactly at the water reflection and releases its instance buffer',()=>{
  const pool=beamPool(1),matrix=new T.Matrix4()
  pool.start(2)
  pool.add(pos(2,-1,3),pos(6,.1,-.5),.79)
  pool.finish()
  pool.mesh.getMatrixAt(0,matrix)
  expect(new T.Vector3().applyMatrix4(matrix).distanceTo(new T.Vector3(2,3.79,-1))).toBeLessThan(1e-5)
  expect(new T.Vector3(0,1,0).applyMatrix4(matrix).distanceTo(new T.Vector3(6,-.445,.1))).toBeLessThan(1e-5)
  pool.start(0)
  expect(pool.mesh.count).toBe(0)
  expect(pool.mesh.material.uniforms.age.value).toBe(0)
  let released=0
  const count=()=>released++
  pool.mesh.addEventListener('dispose',count)
  pool.mesh.material.addEventListener('dispose',count)
  pool.mesh.geometry.addEventListener('dispose',count)
  dispose(pool.mesh)
  expect(released).toBe(3)
})

it.each([false,true])('decouples the return deck from a recalled Echo source, then resets (reduced %s)',quiet=>{
  const run=new Run(levels[9],1),e=run.journey as Echo,scene=new T.Scene()
  const draw=echoView(e,scene,1)
  const doors=scene.getObjectsByProperty('name','echo-shutter')
  const deck=scene.getObjectByName('crossing')!
  const beams=scene.getObjectByName('optical-path') as T.InstancedMesh
  draw(quiet)
  expect(doors.map(d=>d.visible)).toEqual([false,true,true])
  expect(deck.visible).toBe(false)
  Object.assign(e.friend,{state:'stay',carries:true,post:e.posts[2]})
  e.mirrors[1].direction=0
  draw(quiet)
  expect(deck.visible).toBe(true)
  expect(beams.count).toBe(5)
  expect(doors[1].visible).toBe(true)
  e.mirrors[2].direction=1
  draw(quiet)
  expect(doors[1].visible).toBe(false)
  run.player.reset(pos(20.4),0)
  e.update(.016)
  e.friend.carries=false
  draw(quiet)
  expect(beams.count).toBe(0)
  expect(doors[1].visible).toBe(true)
  expect(deck.visible).toBe(true)
  run.restart()
  draw(quiet)
  expect(deck.visible).toBe(false)
  expect(doors.map(d=>d.visible)).toEqual([false,true,true])
  dispose(scene)
})

it('clips the summit sheet to the growing floor and closes the wall again on expiry',()=>{
  const run=new Run(levels[10],1),d=run.journey as Dawn,scene=new T.Scene(),actor=wisp()
  const draw=dawnView(d,scene,actor,2)
  const ice=scene.getObjectByName('dawn-ice') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  const wall=scene.getObjectsByProperty('name','ice-barrier')[1]
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'}
  ice.material.onBeforeCompile(shader as T.WebGLProgramParametersWithUniforms,{} as T.WebGLRenderer)
  const {front}=shader.uniforms as {front:T.IUniform<number>}
  expect(shader.vertexShader).toContain('min(position.x,front)')
  for(const time of [0,4.9,4.55,3,.2,0]){
    d.ice=time
    draw(true)
    expect(front.value).toBe(d.iceEdge)
    expect(ice.visible).toBe(time>0)
    expect(wall.visible).toBe(!time)
    if(time>0){
      expect(d.floor(pos(front.value))).toBe(0)
      expect(d.floor(pos(front.value+.01))).toBe(-Infinity)
    }
  }
  dispose(scene)
  dispose(actor)
})

it('keeps stun stars readable with a frozen clock and hides the retired crawler',()=>{
  const view=crawler(0),bug=new Crawler(4,.2)
  view.update(bug,1,0)
  const normal=view.mesh.geometry.drawRange.count
  bug.stun=.18
  view.update(bug,1,0)
  expect(view.mesh.geometry.drawRange.count).toBeGreaterThan(normal)
  expect(view.mesh.scale.y).toBeLessThan(1)
  view.update(undefined,1,0)
  expect(view.mesh.visible).toBe(false)
  dispose(view.mesh)
})

it.each(tiers)('reuses the effect pool and suppresses replay across resets, rebuilds and motion changes at detail %i',detail=>{
  const run=new Run(levels[2]),ram=run.summit!.ram,fx=traces(run,detail)
  const motes=fx.root.children[0] as T.Points
  const pos=motes.geometry.attributes.position
  expect(pos.count).toBe([36,64,96][detail])
  fx.update(false)
  expect(motes.visible).toBe(false)
  ram.broken=true
  fx.update(false)
  expect(motes.visible).toBe(true)
  const rebuilt=traces(run,detail)
  rebuilt.update(false)
  expect(rebuilt.root.children[0].visible).toBe(false)
  run.restart()
  fx.update(false)
  expect(motes.visible).toBe(false)
  for(let i=0;i<200;i++){
    run.light.mode=i%2?'held':'ground'
    run.time+=1/60
    fx.update(false)
  }
  expect(motes.geometry.attributes.position).toBe(pos)
  fx.update(true)
  fx.update(false)
  expect(motes.visible).toBe(false)
  expect(fx.root.children).toHaveLength(4)
  dispose(fx.root)
  dispose(rebuilt.root)
})

it('shows pilfered light above the thief without moving its pickup position or retaining the offset',()=>{
  const run=new Run(levels[1]),spell=magic()
  const {player,light}=run,thief=run.thief!
  const core=spell.root.getObjectByName('carried-light')!
  player.reset(pos(thief.x-.1),0)
  light.take(player)
  for(let i=0;i<6;i++)thief.update(1/60,player,light)
  expect(light.mode).toBe('stolen')
  const contact={...light.pos}
  for(const quiet of [true,false]){
    spell.update(light,player,0,quiet)
    expect(core.visible).toBe(true)
    expect(core.position.y).toBeGreaterThan(1.42)
    expect(core.position.x).toBe(thief.x)
    expect(core.position.z).toBe(thief.z)
    expect(light.pos).toEqual(contact)
  }
  light.take(player)
  spell.update(light,player,0,false)
  expect(core.position.toArray()).toEqual([light.pos.x,light.pos.y,light.pos.z])
  dispose(spell.root)
})

it('closes the broken arcs on save and reopens them on replay, on one mesh per distinct landing',()=>{
  for(const level of levels){
    const {checkpoints}=new Run(level)
    for(const pt of checkpoints){
      const {ring,update}=stone(pt,level.number)
      const geo=ring.geometry
      update(false)
      const unlit=geo.drawRange.count
      update(true)
      expect(geo.drawRange.count).toBeGreaterThan(unlit)
      expect(geo.drawRange.count).toBe(geo.attributes.position.count)
      update(false)
      expect(ring.geometry).toBe(geo)
      expect(geo.drawRange.count).toBe(unlit)
      expect(ring.position.toArray()).toEqual([pt.x,pt.y+.049,pt.z])
      dispose(ring)
    }
  }
})
