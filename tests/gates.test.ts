import { expect,it } from 'vitest'
import { catalog,levels } from '../src/levels/catalog'
import { entry,forestRadius,GateLatch,inFrontOf } from '../src/game/gates'
import { homePlayer,homeSurface,interaction } from '../src/game/home'
import { distance } from '../src/game/player'
import { Run,type Controls } from '../src/game/run'
import { fresh,isSave,rememberFlower } from '../src/game/save'
import { tuning } from '../src/game/tuning'

const idle:Controls={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
function step(run:Run,n=1,input:Partial<Controls>={}){
  for(let i=0;i<n;i++)run.update(1/tuning.fps,{...idle,...input})
}

it.each(levels)('walks back through the opening of $id without completing it',level=>{
  const run=new Run(level)
  const writes:number[]=[]
  run.checkpoint=()=>writes.push(run.stone)
  step(run,60)
  expect(run.returning).toBe(false)
  step(run,20,{x:-1,z:-1})
  expect(run.returning).toBe(true)
  expect(distance(run.player,{x:-1,z:-1})).toBeLessThan(.8)
  expect(run.complete).toBe(false)
  expect(writes).toEqual([])
  run.restart()
  step(run,60)
  expect(run.returning).toBe(false)
})

it('disarms on restart inside the arch and requires leaving the circle first',()=>{
  const run=new Run(levels[0])
  step(run)
  run.checkpoints=[{...entry}]
  run.restart()
  step(run,90)
  expect(run.returning).toBe(false)
  step(run,14,{x:1})
  expect(distance(run.player,entry)).toBeGreaterThan(.8)
  expect(run.returning).toBe(false)
  step(run,1,{x:-1})
  expect(run.returning).toBe(true)
})

it('ignores airborne passes and only fires on the ground',()=>{
  const run=new Run(levels[0])
  step(run)
  step(run,1,{jump:true})
  step(run,24,{x:-1,z:-1})
  expect(distance(run.player,entry)).toBeLessThan(.8)
  expect(run.player.grounded).toBe(false)
  expect(run.returning).toBe(false)
  step(run,20)
  expect(run.returning).toBe(true)
  expect(run.player.grounded).toBe(true)
})

it.each(catalog)('lands on solid ground in front of $name and cannot re-enter while parked',({gate,level})=>{
  const p=homePlayer(), latch=new GateLatch()
  const data={...fresh(),unlockedLevel:level.number}
  const check=()=>interaction(p,data,latch).gate
  p.reset(inFrontOf(gate))
  expect(homeSurface(p,data)).toBe(0)
  expect(distance(p,gate)).toBeGreaterThan(forestRadius)
  expect(p.z).toBeGreaterThan(gate.z)
  expect(check()).toBe(-1)
  p.reset(gate)
  expect(check()).toBe(level.number-1)
  expect(check()).toBe(-1)
  latch.reset()
  expect(check()).toBe(-1)
  p.jump()
  expect(check()).toBe(-1)
  p.reset(gate)
  expect(check()).toBe(-1)
  p.reset(inFrontOf(gate))
  expect(check()).toBe(-1)
  p.reset(gate)
  expect(check()).toBe(level.number-1)
})

it('banks a pickup once with no effect on the checkpoint or unlocks',()=>{
  const save={...fresh(),unlockedLevel:3,checkpoint:{level:'meadow-3',stone:1}}
  const before=structuredClone(save)
  expect(rememberFlower(save,'meadow-3',false)).toBe(false)
  expect(rememberFlower(save,'meadow-3',true)).toBe(true)
  expect(rememberFlower(save,'meadow-3',true)).toBe(false)
  expect(save).toEqual({...before,flowers:['meadow-3']})
  expect(isSave(save)).toBe(true)
})
