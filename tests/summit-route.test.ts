import { expect, it } from 'vitest'
import { Run, type Controls } from '../src/game/run'
import { summit } from '../src/levels/meadow-3'
import { tuning as t } from '../src/game/tuning'

it('breaks both walls, raises the leaf, clears all rounds and rides to the exit',()=>{
  const run=new Run(summit)
  const p=run.player
  const {ram,ramp,boss}=run.summit!
  const dt=1/t.fps
  const idle={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
  const stones:number[]=[]
  run.checkpoint=()=>stones.push(run.stone)
  run.sound=id=>{
    if(id==='hurt')throw Error(`hurt at ${p.x},${p.y},${p.z} during ${ram.phase}, ${boss.phase}`)
  }
  function frames(n:number,input:Partial<Controls>={}){
    for(let i=0;i<n;i++)run.update(dt,{...idle,...input})
  }
  function waitFor(condition:()=>boolean) {
    for(let i=0;i<5*t.fps && !condition();i++)frames(1)
    expect(condition()).toBe(true)
  }
  function go(target:number,axis:'x'|'z'='x',jump=false){
    const delta=target-p[axis]
    const n=Math.round(Math.abs(delta)/(dt*t.speed))
    const move={[axis]:Math.sign(delta)}
    if(n)frames(1,{...move,jump})
    frames(n-1,move)
    frames(2)
  }
  function take(){
    frames(1,{release:true})
    expect(run.light.mode).toBe('held')
  }
  function toss(range:number){
    frames(Math.round((t.hold+t.charge*(range-t.rangeMin)/(t.rangeMax-t.rangeMin))/dt),
      {light:true,aimX:1})
    frames(1,{release:true,aimX:1})
    waitFor(()=>run.light.mode==='ground')
  }

  take()
  go(-1.4,'z')
  toss(4.7)
  waitFor(()=>ram.secret)
  go(4.1)
  take()
  go(5.85)
  expect(run.flower).toBe(true)
  go(4.5)
  go(0,'z')
  toss(2.4)
  go(-1.4,'z')
  waitFor(()=>ram.broken)
  go(6.9)
  go(0,'z')
  take()

  go(10)
  toss(6)
  waitFor(()=>ramp.lift===1)
  go(15.9)
  take()
  go(19,'x',true)
  expect(p.y).toBe(t.arena)
  go(23.05)
  for(let round=0;round<3;round++){
    waitFor(()=>boss.phase==='warning')
    expect(boss.round).toBe(round)
    const x=boss.target.x
    go(x+1.45)
    waitFor(()=>boss.phase==='stuck')
    go(x,'x',true)
    expect(run.light.mode).toBe('held')
  }
  waitFor(()=>run.complete)
  expect(stones).toEqual([1,2,3,4,5])
  expect(p.x).toBe(summit.exit)
})

it('restores a boss round after a failed dodge, retaining opened access',()=>{
  const run=new Run(summit,4)
  const idle={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
  for(let i=0;i<92;i++)run.update(1/t.fps,idle)
  expect(run.summit!.boss.round).toBe(1)
  expect(run.summit!.ram.broken).toBe(true)
  expect(run.summit!.boss.phase).toBe('warning')
  expect(run.player.y).toBe(t.arena)
})
