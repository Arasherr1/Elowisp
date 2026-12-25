import { expect,it } from 'vitest'
import { gust,landingAllowed } from '../src/game/wind'
import { wind } from '../src/levels/meadow-2'

const pt=(x:number,z=0)=>({x,y:0,z})
it('alternates two seconds of directional wind with two calm seconds',()=>{
  const zone=wind.weather!
  expect(gust(1,5,zone)).toBe(2)
  expect(gust(5,14,zone)).toBe(-2)
  expect(gust(6,14,zone)).toBe(0)
  expect(gust(7.99,14,zone)).toBe(0)
})
it('requires wind, calm and a full throw on the three special targets',()=>{
  expect(landingAllowed(wind,pt(6),pt(14),0,1)).toBe(false)
  expect(landingAllowed(wind,pt(6),pt(14),2,1)).toBe(true)
  expect(landingAllowed(wind,pt(14),pt(21),-1,1)).toBe(false)
  expect(landingAllowed(wind,pt(14),pt(21),0,1)).toBe(true)
  expect(landingAllowed(wind,pt(33),wind.secret,2,.96)).toBe(false)
  expect(landingAllowed(wind,pt(33),wind.secret,2,1)).toBe(true)
  expect(landingAllowed(wind,pt(33),wind.secret,1.7,1)).toBe(false)
})
