import { expect, it } from 'vitest'
import { Hints,crossing,danger,help } from '../src/game/guide'
import { Run } from '../src/game/run'
import { river } from '../src/levels/meadow-1'
import { forest } from '../src/levels/meadow-4'
import { frozen } from '../src/levels/meadow-6'
import { tree } from '../src/levels/meadow-7'
import { tuning as t } from '../src/game/tuning'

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


it('retires repeat suggestions until the context or checkpoint changes',()=>{
  const hints=new Hints()
  hints.update(0,1)
  expect(hints.suggest('Aim',4.8)).toBe('Aim')
  expect(hints.opacity).toBeGreaterThan(0)
  expect(hints.opacity).toBeLessThan(1)
  expect(hints.suggest('Aim',.3)).toBe('')
  expect(hints.suggest('Aim',3)).toBe('')
  expect(hints.suggest('Cross',.1)).toBe('Cross')
  expect(hints.opacity).toBe(1)
  hints.update(0,2)
  expect(hints.suggest('Cross',.1)).toBe('Cross')
})

it('distinguishes growing, safe and expired vines and limits warnings to the nearby bank',()=>{
  const run=new Run(forest,1), puzzle=run.puzzle!
  run.light.mode='ground'
  run.light.pos={...puzzle.relays[0].spec.socket}
  puzzle.update(.1)
  expect(help(run)).toMatch(/form/)
  puzzle.update(t.grow)
  expect(help(run)).toMatch(/Cross/)
  puzzle.update(t.vineTime-t.grow-t.warning)
  expect(danger(run)).toBe('')
  run.player.x=11.8
  expect(danger(run)).toMatch(/fading/)
  puzzle.update(t.warning)
  expect(danger(run)).toBe('')
  expect(help(run)).toMatch(/relight/)
})

it('keeps the crossing lit instead of prompting premature recall',()=>{
  const run=new Run(river,1)
  run.light.mode='ground'
  run.light.pos={x:10.2,y:0,z:0}
  expect(run.canRecall).toBe(true)
  expect(crossing(run)).toMatch(/lilies/)
  expect(help(run)).not.toMatch(/back/)
  const ice=new Run(frozen)
  ice.light.pos={...ice.puzzle!.relays[0].spec.socket}
  ice.puzzle!.update(.2)
  expect(crossing(ice)).toMatch(/melt/)
})

it('guides the Tree passage through both charging and opening before asking to cross',()=>{
  const run=new Run(tree,2), puzzle=run.puzzle!
  expect(help(run)).toMatch(/ring.*roots/)
  run.light.mode='ground'
  run.light.pos={...puzzle.relays[2].spec.socket}
  puzzle.update(.2)
  expect(crossing(run)).toMatch(/light.*roots/)
  for(let i=0;i<t.fps;i++)puzzle.update(1/t.fps)
  expect(crossing(run)).toMatch(/roots to part/)
  expect(help(run)).toBe(crossing(run))
  for(let i=0;i<t.fps;i++)puzzle.update(1/t.fps)
  expect(crossing(run)).toMatch(/Cross/)
  expect(puzzle.hint).toBe(crossing(run))
})
