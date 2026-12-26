import { expect, it } from 'vitest'
import { Run, type Controls } from '../src/game/run'
import { tuning as t } from '../src/game/tuning'
import { summit } from '../src/levels/meadow-3'

function lure(){
  const run=new Run(summit)
  const {ram}=run.summit!
  const p=run.player
  let hits=0
  run.sound=id=>{if(id==='hurt')hits++}
  const idle={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
  function frames(n:number,keys:Partial<Controls>={}){
    for(let i=0;i<n;i++)run.update(1/t.fps,{...idle,...keys})
  }
  frames(1,{release:true})
  frames(Math.round(4.2*t.fps/t.speed),{x:1})
  frames(6,{z:1})
  frames(24,{light:true,aimX:1})
  frames(1,{release:true,aimX:1})
  frames(Math.ceil(t.flight*t.fps))
  expect(run.light.pos).toEqual({x:6.85,y:0,z:0})
  expect(ram.phase).toBe('windup')
  return {run,ram,p,frames,hits:()=>hits}
}

it('survives a direct charge and breaks the wall without resetting the lure',()=>{
  const {run,ram,p,frames,hits}=lure()
  const before=p.x
  frames(t.ramDelay*t.fps-1)
  expect(ram.phase).toBe('windup')
  for(let i=0;i<t.fps && !hits();i++)frames(1)
  expect(hits()).toBe(1)
  expect(ram.phase).toBe('charge')
  expect(p.shieldTime).toBe(1)
  frames(t.fps-1)
  expect(hits()).toBe(1)
  expect(p.shieldTime).toBeGreaterThan(0)
  expect(p.x).toBeLessThan(before)
  expect(p.x).toBeGreaterThan(before-1)
  expect(p.grounded).toBe(true)
  expect(run.summit!.ram).toBe(ram)
  expect(ram.broken).toBe(true)
  expect(run.light.mode).toBe('ground')
  expect(run.light.pos.x).toBe(6.85)
  frames(1)
  expect(p.shieldTime).toBeCloseTo(0)
  frames(2*t.fps,{x:1})
  expect(p.x).toBeGreaterThan(7.5)
})

it('keeps a recalled light and finishes the locked charge through contact',()=>{
  const {run,ram,p,frames,hits}=lure()
  frames(Math.ceil(t.fps*t.recallHold),{light:true})
  expect(run.light.mode).toBe('held')
  frames(2*t.fps)
  expect(hits()).toBe(1)
  expect(ram.broken).toBe(true)
  expect(run.light.mode).toBe('held')
  expect(p.grounded).toBe(true)
})

it('clears pending recoil when manually restarting after a bump',()=>{
  const {run,p,frames,hits}=lure()
  for(let i=0;i<2*t.fps && !hits();i++)frames(1)
  expect(hits()).toBe(1)
  run.restart()
  frames(2*t.fps)
  expect(p.x).toBe(0)
  expect(p.z).toBe(0)
  expect(run.summit!.ram.phase).toBe('idle')
  expect(run.summit!.ram.broken).toBe(false)
})

it.each([-1.95,1.95])('deflects back onto the bank along the edge at z=%s',z=>{
  const run=new Run(summit)
  const {ram}=run.summit!
  const p=run.player
  p.reset({x:7,z})
  run.light.pos={x:6.85,y:0,z}
  const idle={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
  for(let i=0;i<2.5*t.fps;i++){
    run.update(1/t.fps,idle)
    expect(p.grounded).toBe(true)
    expect(Math.abs(p.z)).toBeLessThan(2)
  }
  expect(ram.broken).toBe(true)
  expect(Math.abs(p.z)).toBeLessThan(Math.abs(z))
  expect(Math.hypot(7-p.x,z-p.z)).toBeLessThan(.8)
})
