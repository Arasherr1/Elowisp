import { expect, it } from 'vitest'
import { Hints } from '../src/game/guide'
it('escalates optional guidance after delays or mistakes and resets at a new stone',()=>{
  const hints=new Hints()
  expect(hints.update(0,1)).toBe(0)
  hints.missed()
  hints.missed()
  expect(hints.update(0,1)).toBe(1)
  expect(hints.update(52,1)).toBe(2)
  expect(hints.update(26,1)).toBe(3)
  expect(hints.update(.01,2)).toBe(0)
})
