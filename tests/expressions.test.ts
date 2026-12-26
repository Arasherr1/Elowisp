import { expect,it } from 'vitest'
import type { Mesh } from 'three'
import { homePlayer } from '../src/game/home'
import { Run } from '../src/game/run'
import { tuning } from '../src/game/tuning'
import { tree } from '../src/levels/meadow-7'
import { animate,routeReactions } from '../src/render/actor'
import { wisp } from '../src/render/models/wisp'

const dt=1/tuning.fps

it('compresses at takeoff without delaying the jump, then stretches, falls and lands',()=>{
  const actor=wisp(),p=homePlayer(),body=actor.children[1]
  animate(actor,p,0,false)
  function advance(i:number){
    p.update(dt,{x:0,z:0,jump:i===1},()=>0)
    const {x,y,z,vy,grounded}=p
    animate(actor,p,i*dt,false)
    expect(p).toMatchObject({x,y,z,vy,grounded})
    expect(actor.position.toArray()).toEqual([x,y,z])
  }
  advance(1)
  expect(p.y).toBeGreaterThan(0)
  expect(body.scale.y).toBeLessThan(.95)
  for(let i=2;i<=8;i++)advance(i)
  expect(body.scale.y).toBeGreaterThan(1.08)
  for(let i=9;i<=34;i++)advance(i)
  expect(body.rotation.z).toBeLessThan(0)
  for(let i=35;i<=43;i++)advance(i)
  expect(p.grounded).toBe(true)
  expect(body.scale.y).toBeLessThan(.95)
  for(let i=44;i<=60;i++)advance(i)
  expect(body.scale.y).toBeGreaterThan(.97)
})

it('catches a short fall back to the same stone and lets the companion settle',()=>{
  const actor=wisp(),p=homePlayer(),[companion,body]=actor.children
  p.grounded=false
  p.y=-.52
  p.vy=-5
  animate(actor,p,0,false)
  p.reset(tuning.homeSpawn)
  animate(actor,p,dt,false)
  animate(actor,p,dt+.21,false)
  expect(body.scale.y).toBeLessThan(.94)
  expect(companion.position.y).toBeLessThan(.62)
  animate(actor,p,dt+.5,false)
  expect(companion.position.y).toBeGreaterThan(.64)
})

it('responds once to new passages, flowers and restoration, never to a loaded route',()=>{
  const run=new Run(tree,2),reaction=routeReactions(run)
  expect(reaction()).toBeUndefined()
  const roots=run.puzzle!.relays[2]
  run.light.mode='ground'
  run.light.pos={...roots.spec.socket}
  for(let i=0;i<2*tuning.fps;i++)roots.update(dt,run)
  expect(reaction()).toBe('solve')
  expect(reaction()).toBeUndefined()
  expect(routeReactions(run)()).toBeUndefined()
  run.restart()
  expect(reaction()).toBeUndefined()
  run.flower=true
  expect(reaction()).toBe('solve')
  run.complete=true
  expect(reaction()).toBe('restore')
  expect(reaction()).toBeUndefined()
})

it('shares a larger lift with the companion at restoration, then returns to idle',()=>{
  const p=homePlayer()
  const poses=([undefined,'solve','restore'] as const).map(cue=>{
    const actor=wisp()
    animate(actor,p,0,false,undefined,false,cue)
    return (time:number)=>{
      animate(actor,p,time,false)
      return actor.children.map(mesh=>mesh.position.y)
    }
  })
  const [idle,solve,restore]=poses.map(pose=>pose(.21))
  for(const i of [0,1]){
    expect(solve[i]).toBeGreaterThan(idle[i])
    expect(restore[i]).toBeGreaterThan(solve[i])
  }
  poses.forEach(pose=>pose(.6))
  const settled=poses.map(pose=>pose(1))
  expect(settled[1]).toEqual(settled[0])
  expect(settled[2]).toEqual(settled[0])
})

it.each(['home','route'])('keeps the face and companion still with reduced motion in %s',place=>{
  const actor=wisp(),run=new Run(tree,2),p=run.player
  const light=place==='route'?run.light:undefined
  const [companion,body]=actor.children as Mesh[]
  animate(actor,p,2.2,false,light,true,'restore')
  const resting=companion.position.clone()
  p.jump()
  animate(actor,p,2.5,false,light,true)
  expect(body.morphTargetInfluences![0]).toBe(0)
  expect(body.scale.y).toBe(1)
  expect(body.position.y).toBeCloseTo(0)
  expect(body.rotation.z).toBeCloseTo(0)
  expect(companion.position).toEqual(resting)
})

it('lets the scout blink after the player, and holds both eyes open in still mode',()=>{
  const actor=wisp(),p=homePlayer()
  const eyes=()=>actor.children.map(c=>(c as Mesh).morphTargetInfluences![0])
  animate(actor,p,2.5,false)
  expect(eyes()).toEqual([0,1])
  animate(actor,p,3.09,false)
  expect(eyes()).toEqual([1,0])
  animate(actor,p,3.09,false,undefined,true)
  expect(eyes()).toEqual([0,0])
})
