import { expect,it } from 'vitest'
import { Vector3 } from 'three'
import { View } from '../src/game/camera'
import { tuning } from '../src/game/tuning'

it.each([[360,640],[390,705],[390,844],[412,915],[430,932]])('keeps both ends of the crossing in view at %i × %i',(width,height)=>{
  const view=new View()
  view.resize(width,height)
  const project=(x:number,y=0,z=0)=>new Vector3(x,y,z).project(view)
  view.track(4.65,0,0,0,true)
  view.updateMatrixWorld()
  const player=project(4.65)
  expect(player.x).toBeGreaterThan(-.8)
  expect(project(10.2+.8).x).toBeLessThan(.96)
  expect(player.y).toBeLessThan(-.14)
  expect(player.y).toBeGreaterThan(-.30)
  const body=(project(4.65,.52*tuning.meadowScale).y-player.y)*height/2
  // Previous projected height was ~14 px at 390 CSS pixels wide.
  expect(body/width).toBeGreaterThan(.066)
  expect(body/width).toBeLessThan(.08)
  view.track(4.2,0,0,0,true,0,false,1.4,7.5)
  view.updateMatrixWorld()
  expect(project(.35,0,.95).x).toBeGreaterThan(-.96)
  expect(project(7.6).x).toBeLessThan(.94)
  view.track(33,0,0,0,true,0,true,33,42)
  view.updateMatrixWorld()
  expect(project(33).x).toBeGreaterThan(-.85)
  expect(project(42).x).toBeLessThan(.9)
})

it.each([[568,320],[844,390],[1366,768]])('frames the spring and landing in landscape at %i × %i',(w,h)=>{
  const view=new View()
  view.resize(w,h)
  view.track(4.8,0,0,0,true)
  view.updateMatrixWorld()
  const project=(x:number,y:number)=>new Vector3(x,y,0).project(view)
  expect(project(4.8,.75).y-project(4.8,0).y).toBeGreaterThan(.13)
  expect(project(11.8,2.4).x).toBeLessThan(.9)
  for(let i=0;i<=36;i++){
    const y=tuning.capHeight*(1-(1-i/36)**2)
    view.track(4.8+i*.05,Math.max(0,y-1.5),0,1/60,false,1)
    view.updateMatrixWorld()
    expect(project(4.8+i*.05,y+.75).y).toBeLessThan(.88)
    expect(project(8.5,2.4).y).toBeGreaterThan(-.72)
  }
})
