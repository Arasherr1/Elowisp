import { expect,it } from 'vitest'
import { Player } from '../src/game/player'
const dt=1/60, right={x:1,z:0,jump:false}
const player=()=>new Player({x:0,z:0})
it('jumps 1.2 high and 2.2 across at full speed',()=>{
  const p=player()
  let top=0
  for(let i=0;i<60;i++){
    p.update(dt,{...right,jump:i===0},()=>0)
    top=Math.max(top,p.y)
    if(p.grounded) break
  }
  expect(p.x).toBeCloseTo(2.2,1)
  expect(top).toBeCloseTo(1.2,2)
})
it('allows a late jump at an edge but never a midair second jump',()=>{
  const p=player()
  for(let i=0;i<4;i++)p.update(dt,right,()=>-Infinity)
  expect(p.update(dt,{...right,jump:true},()=>-Infinity)).toBe(true)
  expect(p.update(dt,{...right,jump:true},()=>-Infinity)).toBe(false)
})
it('buffers input just before landing',()=>{
  const p=player()
  p.jump()
  for(let i=0;i<38;i++)p.update(dt,{...right,jump:i===36},()=>0)
  expect(p.update(dt,right,()=>0)).toBe(true)
})
