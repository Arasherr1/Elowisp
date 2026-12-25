import { expect, it } from 'vitest'
import { Run, type Controls } from '../src/game/run'
import { river } from '../src/levels/meadow-1'
import { tuning as t } from '../src/game/tuning'

const idle = {x:0,z:0,jump:false,light:false,release:false,aimX:0,aimZ:0}
const dt = 1/t.fps

it('crosses both channels, collects the flower and follows the ferry to the gate',()=>{
  const run = new Run(river)
  const p=run.player
  const stones:number[]=[]
  run.checkpoint=()=>stones.push(run.stone)
  run.sound=id=> {
    if (id==='hurt') throw Error(`fell at ${p.x}, ${p.z}, ferry ${run.ferry?.x}`)
  }
  function frames(count:number, input:Partial<Controls> = {}) {
    for(let i=0;i<count;i++)run.update(dt,{...idle,...input})
  }
  function go(target:number, axis:'x'|'z'='x', jump=false) {
    const distance=target-p[axis]
    const move={[axis]:Math.sign(distance)}
    const steps=Math.round(Math.abs(distance)/(dt*t.speed))
    if(steps)frames(1,{...move,jump})
    frames(steps-1,move)
    frames(4)
  }
  function tap() { frames(1,{release:true}) }
  function toss(range:number, aimX=1, aimZ=0) {
    frames(Math.round((t.hold+t.charge*(range-t.rangeMin)/(t.rangeMax-t.rangeMin))/dt),
      {light:true,aimX,aimZ})
    frames(1,{release:true,aimX,aimZ})
    frames(Math.ceil(t.flight/dt) + Math.ceil(t.open/dt))
    expect(run.light.mode).toBe('ground')
  }

  tap()
  go(4.7)
  tap()
  frames(20)
  expect(run.buds[0].active).toBe(true)
  tap()
  toss(5.5)
  go(5.3)
  go(10.2,'x',true)
  tap()
  toss(5.8)
  go(10.7)
  go(16,'x',true)
  tap()

  go(20)
  toss(4,0,-1)
  go(-1.8,'z')
  expect(run.flower).toBe(true)
  go(-4,'z',true)
  tap()
  go(0,'z',true)
  go(23.1)
  toss(2.6)
  go(25.5,'x',true)
  go(28.1,'x',true)
  frames(24)
  go(30.8,'x',true)
  go(32.7,'x',true)
  go(-.8,'z')
  frames(100)
  tap()
  expect(run.light.mode).toBe('held')
  go(0,'z')
  go(47)
  expect(run.complete).toBe(true)
  expect(stones).toEqual([1,2,3,4,5,6])
})

it('warns before spawning crawlers and respects the held shield and hit cooldown',()=>{
  const run = new Run(river,5)
  for(let i=0;i<30;i++)run.update(dt,{...idle,x:1})
  expect(run.eclipse.warning).toBe(true)
  expect(run.eclipse.crawlers).toHaveLength(0)
  for(let i=0;i<300;i++)run.update(dt,idle)
  expect(run.eclipse.crawlers).toHaveLength(2)
  expect(run.light.mode).toBe('held')
  run.hit()
  expect(run.light.mode).toBe('ground')
  run.hit()
  expect(run.light.mode).toBe('ground')
  for(let i=0;i<65;i++)run.update(dt,idle)
  run.hit()
  expect(run.player.x).toBe(river.stones[5])
  expect(run.light.mode).toBe('held')
})

it('stuns a crawler on impact before sunlight clears the channel',()=>{
  const run = new Run(river,5)
  const frames=(n:number,input:Partial<Controls>={})=>{
    for(let i=0;i<n;i++)run.update(dt,{...idle,...input})
  }
  frames(23,{x:1})
  frames(120)
  frames(16,{light:true})
  frames(1,{release:true})
  frames(39)
  expect(run.eclipse.crawlers[0].stun).toBeCloseTo(t.stun-dt)
  frames(181)
  expect(run.eclipse.crawlers[0].stun).toBeLessThanOrEqual(0)
  frames(360)
  expect(run.eclipse.active).toBeUndefined()
  expect(run.eclipse.crawlers).toHaveLength(0)
})
