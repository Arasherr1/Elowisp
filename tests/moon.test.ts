import { expect,it } from 'vitest'
import { Moon } from '../src/game/moon'
import { pos } from '../src/levels/types'
import { balcony,projections } from '../src/levels/meadow-14'
import { walk } from './journey'

function visit(stone=0){
  const w=walk(14,stone)
  const stage=w.run.journey as Moon
  const cross=(i:number)=>{
    const shadow=stage.shadows[i]
    expect(shadow.live).toBe(true)
    for(const q of projections[i].path)w.go(q.x,q.z)
    // Step clear of the threshold before the spirit comes back.
    if(i===balcony)w.go(20.45,-5.45)
    else if(i<4){
      const q=w.run.checkpoints[i+1]
      w.go(q.x,q.z)
    }else if(i===4)w.go(50)
    else w.go(62)
    w.until(()=>!w.friend.away)
  }
  const turn=()=>w.ticks(1,{release:true})
  return {...w,stage,cross,turn}
}

it('restores the lantern through Stay, turning, walking and a second light on the seal',()=>{
  const {stage,run,order,go,cross,turn,ticks}=visit()
  const saves:number[]=[]
  run.checkpoint=()=>saves.push(run.stone)
  order()
  cross(0)
  order()
  cross(1)
  go(25)
  turn()
  order()
  cross(2)
  turn()
  turn()
  order()
  cross(3)
  order()
  cross(4)
  go(51.4,-.4)
  order()
  turn()
  turn()
  go(52.16,1.23)
  ticks(160)
  expect(stage.finished).toBe(true)
  expect(stage.ascent).toBeGreaterThan(0)
  go(53.3)
  cross(5)
  expect(run.complete).toBe(true)
  expect(run.flower).toBe(false)
  expect(saves).toEqual([1,2,3,4,5])
})

it('keeps the optional projection and return open after revealing the Crescent Bloom',()=>{
  const {stage,go,cross,order,run}=visit(1)
  go(13,-1)
  expect(run.revealed).toBe(false)
  order()
  expect(run.revealed).toBe(true)
  expect(stage.shadows[1].live).toBe(false)
  cross(balcony)
  expect(run.flower).toBe(true)
  expect(stage.shadows[balcony].locked).toBe(true)
  expect(run.stone).toBe(1)
  go(18,-3.8)
  go(15.6,-1.45)
  go(13.5,1)
  order()
  cross(1)
  run.restart()
  expect(run.stone).toBe(2)
  expect(run.flower).toBe(true)
})

it('warns on recall, holds an occupied shadow indefinitely and fades it after retreat',()=>{
  const {stage,order,go,ticks,run,p}=visit()
  const events:string[]=[]
  run.sound=id=>events.push(id)
  order()
  go(7)
  order()
  ticks(440)
  expect(events).toContain('dissolve')
  expect(stage.warning).toMatch(/fading/)
  expect(p.grounded && p.x>6).toBe(true)
  go(3)
  ticks(120)
  expect(stage.floor(pos(7))).toBe(-Infinity)
  expect(stage.warning).toBe('')
  expect(run.light.mode).toBe('held')
  order()
  go(6)
  ticks(75,{z:1})
  expect(run.stone).toBe(0)
  expect(stage.shadows[0].live).toBe(false)
  expect(stage.friend.away).toBe(false)
  expect(run.light.mode).toBe('held')
})

it('rejects wrong orientations and mismatched wings, with one floor across the entire rising strip',()=>{
  const {stage,order,go,turn,run,ticks}=visit(2)
  go(25.3,-.4)
  order()
  expect(stage.shadows[2].live).toBe(false)
  order()
  turn()
  go(25.3,1)
  order()
  expect(stage.friend.post).toBe(stage.posts[7])
  expect(stage.shadows[2].live).toBe(false)
  order()
  go(25.3)
  order()
  expect(stage.floor(pos(29.9,-1.95))).toBeCloseTo(.4)
  expect(stage.floor(pos(29.9,-.65))).toBe(-Infinity)
  expect(stage.canCheckpoint(3)).toBe(false)
  turn()
  ticks(95)
  expect(stage.floor(pos(29.9,-1.95))).toBe(-Infinity)
  run.restart()
  expect(stage.dials[0].angle).toBe(0)
  expect(stage.floor(pos(29.9,-1.95))).toBe(-Infinity)
})

it.each([0,1,2,3,4,5])('reconstructs stone %i with dry ground, a held star and only the solved paths',stone=>{
  const {stage,run,p}=visit(stone)
  expect(run.floor(p)).toBeCloseTo(p.y)
  expect(run.light.mode).toBe('held')
  expect(stage.shadows.filter(s=>s.locked)).toHaveLength(stone===5?6:stone)
  expect(stage.finished).toBe(stone===5)
  expect(stage.shadows[balcony].live).toBe(false)
})

it('settles a recalled projection when the last step is a long jump',()=>{
  const {go,ticks,order,run,stage}=visit()
  order()
  go(7)
  order()
  ticks(180)
  go(8.85)
  ticks(1,{jump:true,x:1})
  ticks(38,{x:1})
  ticks(12)
  expect(stage.shadows[0].locked).toBe(true)
  expect(run.stone).toBe(1)
})
