import { expect,it } from 'vitest'
import { Mesh,Scene } from 'three'
import { walk } from './journey'
import { Memory } from '../src/game/memory'
import { Moon } from '../src/game/moon'
import { memoryView } from '../src/render/memory'
import { dispose } from '../src/render/art'
import { blooms,blossom } from '../src/render/models/blossom'

it.each([12,13,14,15])('keeps bloom %i hidden until its puzzle reveals it',level=>{
  const {run}=walk(level)
  const view=blossom(run)
  expect(view.root.name).toBe(blooms[level-12].name)
  expect(view.root.position).toMatchObject(run.level.flower)
  for(const reduced of [false,true]){
    run.revealed=false
    view.update(reduced)
    expect(view.root.visible).toBe(false)
    run.revealed=true
    view.update(reduced)
    run.time+=2
    view.update(reduced)
    expect(view.root.visible).toBe(true)
  }
  dispose(view.root)
})

it('keeps the camera with the player when returning from the dials',()=>{
  const {run,go}=walk(14,3)
  const moon=run.journey as Moon
  expect(moon.cameraTarget).toBeDefined()
  go(31.72,-1.1)
  go(29.9,-1.95)
  go(27.8,-.6)
  go(24)
  expect(moon.cameraTarget).toBeUndefined()
  expect(run.stone).toBe(3)
})

it.each([0,1,2] as const)('shows a fresh echo on a daytime return at quality %i',quality=>{
  const {run,go,ticks,until}=walk(15,6)
  const sea=run.journey as Memory
  const scene=new Scene()
  const render=memoryView(sea,scene,quality)
  const echo=scene.getObjectByName('Memory echo')!
  const actor=echo.getObjectByName('player') as Mesh
  go(47)
  go(29)
  go(12.3)
  ticks(1,{release:true})
  go(14.64,1.53)
  go(17.42,1.81)
  ticks(1,{release:true})
  until(()=>sea.balcony)
  expect(sea.hint).toMatch(/flower/)
  for(const reduced of [false,true]){
    render(reduced)
    expect(echo.visible).toBe(true)
    expect(actor.material).toMatchObject({opacity:.69})
  }
  run.restart()
  render(false)
  expect(echo.visible).toBe(false)
  expect(sea.finished).toBe(true)
  dispose(scene)
})
