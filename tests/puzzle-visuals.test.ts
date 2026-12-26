import { expect,it } from 'vitest'
import type { Mesh,ShaderMaterial } from 'three'
import { Run } from '../src/game/run'
import { tuning as t } from '../src/game/tuning'
import { danger } from '../src/game/guide'
import { river } from '../src/levels/meadow-1'
import { forest } from '../src/levels/meadow-4'
import { cave } from '../src/levels/meadow-5'
import { puzzles } from '../src/render/puzzles'
import { lily,magic } from '../src/render/magic'

it.each([false,true])('marks only solid paths and counts down without resizing the deck (reduced %s)',reduced=>{
  const run=new Run(forest,1), puzzle=run.puzzle!, view=puzzles(run)
  const relay=puzzle.relays[0]
  const bridge=view.root.getObjectByName('crossing') as Mesh
  const {geometry}=bridge
  run.light.mode='ground'
  run.light.pos={...relay.spec.socket}
  puzzle.update(.15)
  view.update(reduced)
  const bare=geometry.drawRange.count
  expect(bare).toBeGreaterThan(0)
  puzzle.update(t.grow)
  view.update(reduced)
  expect(geometry.drawRange.count).toBe(geometry.attributes.position.count)
  puzzle.update(relay.remaining-t.warning/2)
  view.update(reduced)
  expect(bridge.scale.x).toBe(1)
  expect(geometry.drawRange.count).toBeLessThan(geometry.attributes.position.count)
  expect(geometry.drawRange.count).toBeGreaterThan(bare)
  puzzle.update(t.warning/2+.01)
  view.update(reduced)
  expect(geometry.drawRange.count).toBe(bare)
  expect(bridge.geometry).toBe(geometry)
})

it('opens the receiver silhouette on a solved beam with motion disabled',()=>{
  const run=new Run(cave), puzzle=run.puzzle!, view=puzzles(run)
  const receiver=view.root.getObjectByName('receiver')!
  view.update(true)
  const width=receiver.scale.x
  puzzle.relays[0].mirrors[0].direction=3
  run.light.pos={...puzzle.relays[0].spec.socket}
  puzzle.update(.05)
  view.update(true)
  expect(receiver.scale.x).toBeGreaterThan(width)
})

it('folds lily petals while the landing is still solid in reduced mode',()=>{
  const run=new Run(river,1), bud=run.buds[0], pad=lily()
  const {uniforms}=(pad.root.children[0] as Mesh).material as ShaderMaterial
  run.light.mode='ground'
  run.light.pos={x:bud.x,y:0,z:0}
  bud.update(t.open,run.light)
  run.light.take(run.player)
  bud.update(t.close-t.blink/2,run.light)
  pad.update(bud,0,true)
  expect(uniforms.warning.value).toBe(1)
  expect(uniforms.openness.value).toBe(1)
  expect(danger(run)).toMatch(/lily/)
  bud.update(t.blink,run.light)
  pad.update(bud,0,true)
  expect(uniforms.warning.value).toBe(0)
  expect(danger(run)).toBe('')
})

it('casts an airborne shadow only over real floor at the correct elevation',()=>{
  const run=new Run(forest,1), p=run.player
  const spell=magic(), shade=spell.root.getObjectByName('landing-shadow')!
  spell.update(run.light,p,run.floor(p))
  const height=shade.position.y,width=shade.scale.x
  p.jump()
  p.y+=1
  spell.update(run.light,p,run.floor(p))
  expect(shade.visible).toBe(true)
  expect(shade.position.y).toBe(height)
  expect(shade.scale.x).toBeLessThan(width)
  p.x=15
  spell.update(run.light,p,run.floor(p))
  expect(shade.visible).toBe(false)
})
