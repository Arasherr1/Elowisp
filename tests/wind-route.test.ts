import { expect, it } from 'vitest'
import { Run, type Controls } from '../src/game/run'
import { wind } from '../src/levels/meadow-2'
import { tuning as t } from '../src/game/tuning'

it('uses tailwind and lulls, finds the hidden flower and recaptures the stolen light',()=>{
  const run=new Run(wind)
  const p=run.player
  const dt=1/t.fps
  const idle={x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
  const stones:number[]=[]
  run.checkpoint=()=>stones.push(run.stone)
  run.sound=id=>{
    if(id==='hurt')throw Error(`fell at ${p.x},${p.z}`)
  }
  function frames(n:number,input:Partial<Controls>={}){
    for(let i=0;i<n;i++)run.update(dt,{...idle,...input})
  }
  function go(target:number,axis:'x'|'z'='x',jump=false){
    const delta=target-p[axis]
    const n=Math.round(Math.abs(delta)/(dt*t.speed))
    const move={[axis]:Math.sign(delta)}
    if(n)frames(1,{...move,jump})
    frames(n-1,move)
    frames(4)
  }
  function tap(){frames(1,{release:true})}
  function toss(range:number, destination:number, gust:boolean){
    const charge=Math.round((t.hold+t.charge*(range-t.rangeMin)/(t.rangeMax-t.rangeMin))/dt)
    // Schedule release at the peak of a gust or in the middle of a lull.
    const desired=gust?t.gustDuration/2:(t.gustDuration+t.windPeriod)/2
    const wait=(desired-run.time%t.windPeriod-(charge+1)*dt+t.windPeriod)%t.windPeriod
    frames(Math.round(wait/dt))
    frames(charge,{light:true,aimX:1})
    frames(1,{release:true,aimX:1})
    expect(run.wind).toBe(gust?t.drift:0)
    frames(Math.ceil(t.flight/dt)+Math.ceil(t.open/dt))
    expect(run.light.mode).toBe('ground')
    expect(run.light.pos.x).toBe(destination)
  }

  tap()
  go(5.95)
  toss(6,14,true)
  go(8.6,'x',true)
  go(14,'x',true)
  tap()
  toss(7,21,false)
  go(16.3,'x',true)
  go(21,'x',true)
  tap()
  expect(run.eclipse.warning).toBe(true)
  frames(13*t.fps)
  expect(run.eclipse.active).toBeUndefined()
  toss(5.7,26.7,false)
  go(21.5)
  go(26.7,'x',true)
  tap()
  go(33)
  go(-1.45,'z')
  toss(7,42,true)
  expect(run.revealed).toBe(true)
  go(42)
  expect(run.flower).toBe(true)
  tap()
  go(0,'z')
  go(44.5)
  frames(2*t.fps)
  expect(run.light.mode).toBe('stolen')
  const thief=run.thief!
  for(let i=0;i<8*t.fps && thief.state!=='gone';i++){
    const x=thief.x-p.x,z=thief.z-p.z
    const length=Math.max(1,Math.hypot(x,z))
    frames(1,{x:x/length,z:z/length})
  }
  expect(thief.state).toBe('gone')
  expect(run.light.mode).toBe('held')
  go(0,'z')
  go(wind.exit)
  expect(run.complete).toBe(true)
  expect(stones).toEqual([1,2,3,4,5,6,7])
})
