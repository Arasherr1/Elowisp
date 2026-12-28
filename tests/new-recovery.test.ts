import {expect,it} from 'vitest'
import {walk} from './journey'
import {levels} from '../src/levels/catalog'
import {Rain} from '../src/game/rain'
import {Memory} from '../src/game/memory'
import {projections} from '../src/levels/meadow-14'

// A missed bloom must still be reachable from the last saved stone. Walk
// the actual return route and keep that stone after collecting and resting.
function revisit(level:number){
  const index=levels[level-1].stones.length-1
  const tour=walk(level,index)
  const {run,friend,p,ticks}=tour
  const events:string[]=[]
  run.sound=id=>events.push(id)
  const hand=()=>ticks(1,{release:true})
  function rest(){
    expect(events).not.toContain('hurt')
    expect(run.flower).toBe(true)
    expect(run.complete).toBe(false)
    run.restart()
    ticks(30)
    expect(run.flower).toBe(true)
    expect(run.stone).toBe(index)
    expect(p).toMatchObject({...run.checkpoints[index],grounded:true})
    expect(run.light.mode).toBe('held')
    expect(friend.away).toBe(false)
  }
  return {...tour,hand,rest}
}

it('routes water to the nursery after returning down all three restored terraces',()=>{
  const {run,go,until,hand,rest}=revisit(12)
  const garden=run.journey as Rain
  go(25)
  go(11.8)
  go(11.8,-1)
  hand()
  until(()=>garden.growth[3]===1)
  go(11.8,-2.28)
  go(11.8,-6,true)
  rest()
  expect(garden.terraces).toBe(3)
})

it('crosses the raised gear in reverse and regrows the balcony vine',()=>{
  const {go,until,hand,rest,p,ticks}=revisit(13)
  const jump=(x:number,z=0)=>{
    go(x,z,true)
    until(()=>p.grounded)
  }
  go(37.3)
  go(24.4)
  jump(23.12)
  jump(21.4)
  go(14.1,-.56)
  hand()
  ticks(30)
  hand()
  ticks(30)
  jump(14.68,-.56)
  jump(14.68,-2.5)
  go(14.68,-3.22)
  rest()
})

it('walks the locked shadows backwards and calls a fresh projection to the balcony',()=>{
  const {go,order,rest}=revisit(14)
  for(let i=4;i>=1;i--){
    for(const q of [...projections[i].path].reverse())go(q.x,q.z)
  }
  go(13,-1)
  order()
  for(const q of projections[6].path)go(q.x,q.z)
  go(20.45,-5.45)
  rest()
})

it('re-records the fork after dawn without losing the way home',()=>{
  const {run,go,until,hand,rest}=revisit(15)
  const sea=run.journey as Memory
  go(46.5)
  go(29)
  go(12.3)
  hand()
  go(14.64,1.53)
  go(17.42,1.81)
  hand()
  until(()=>sea.balcony)
  go(17.42,7.8)
  rest()
  expect(sea.finished).toBe(true)
  expect(sea.bridges.every(Boolean)).toBe(true)
  expect(sea.active).toBeUndefined()
})
